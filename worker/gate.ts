/**
 * NewsGate — 글 올리기를 맡는 Durable Object (SQLite 저장소, 인스턴스는 하나)
 *
 * 왜 필요한가: 네코 앱은 응답이 늦거나(15초) 5xx가 오면 같은 Idempotency-Key로 한 번 더 보냄.
 *   서버는 이미 글을 만들었는데 응답만 늦은 경우 → 키가 없으면 같은 글이 두 편 생김
 *   → 키와 '그 키로 처음 처리한 응답'을 여기 저장해 두고, 같은 키가 다시 오면 글을 또 만들지 않고 그 응답을 돌려줌
 *
 * 규칙 (IETF draft-ietf-httpapi-idempotency-key-header-07)
 *   같은 키 + 같은 글   → 저장한 첫 응답 그대로 (201, 같은 id·url) + Idempotent-Replayed: true
 *   같은 키 + 다른 글   → 422 key_reused
 *   같은 키를 아직 처리 중 → 409 in_progress
 *   5xx·429로 끝난 요청 → 저장하지 않음 (재시도가 실제로 다시 처리되게)
 *   보관 24시간 (KEEP_MS)
 *
 * Durable Object는 한 번에 한 요청씩 코드를 돌리지만, GitHub에 묻는 동안(await fetch)에는 다음 요청이 끼어들 수 있음
 *   → 키 확인과 '처리 중' 기록은 await 없이 한 번에(SQL은 동기), 실제 올리기는 queue로 한 줄로 세움(하루 한도·주소 겹침을 정확히 세려고)
 */
import { DurableObject } from 'cloudflare:workers';
import { AI_AUTHOR, LIMITS, newsId, kstDate, toNewsFile, type NewsInput } from '../src/news/schema';
import { fail, SITE, type ApiResult, type Env } from './env';
import { commitFiles, committer, createNewsFile, listNewsFiles, NEWS_DIR, readNewsFile, type FileChange } from './github';
import { thumbPath, type NekoThumb } from './images';

const KEEP_MS = 24 * 3_600_000;
/** '처리 중'으로 남은 채 이만큼 지나면 Worker가 중간에 끊긴 것으로 보고 같은 id·시각으로 이어서 처리 */
const STALE_MS = 5 * 60_000;

type Row = {
  key: string;
  fp: string;
  state: 'processing' | 'done';
  news_id: string;
  published_at: string;
  status: number | null;
  body: string | null;
  created: number;
};

/** Durable Object → Worker로 넘기는 값 (RPC라 본문은 JSON 글자로) */
export type PublishResult = { status: number; json: string; replayed: boolean };
const out = (r: ApiResult): PublishResult => ({ status: r.status, json: JSON.stringify(r.body), replayed: false });

const created = (id: string): ApiResult => ({ status: 201, body: { ok: true, id, url: `${SITE}/news/${id}/`, note: '배포까지 보통 1~2분 걸려요' } });

/** 실제로 올리기. id·publishedAt이 같으면 파일 내용도 같아서, 이어서 처리할 때 '내가 만든 파일인지' 내용으로 확인할 수 있음 */
async function publishNow(env: Env, input: NewsInput, id: string, publishedAt: string, images: FileChange[], thumb: NekoThumb | null): Promise<ApiResult> {
  const author = env.NEWS_AUTHOR ?? AI_AUTHOR;
  // 썸네일 이름은 글 id가 들어가서 여기서 정함 (관리 API 썸네일과 같은 /news-images/<id>-<해시8>.<확장자>)
  const v: NewsInput = thumb ? { ...input, thumbnail: thumbPath(id, thumb) } : input;
  const uploads: FileChange[] = [...images, ...(thumb ? [{ path: `public${thumbPath(id, thumb)}`, base64: thumb.base64 }] : [])];
  const text = toNewsFile(v, publishedAt, author);
  const mine = async () => (await readNewsFile(env, id))?.text === text;
  const exists = async (): Promise<ApiResult> => ((await mine()) ? created(id) : fail(409, 'duplicate', `이미 있는 주소예요: ${id}`));

  const files = await listNewsFiles(env);
  if (files.some((f) => f.name === `${id}.md`)) return exists();
  const date = id.slice(0, 10);
  const today = files.filter((f) => f.name.startsWith(`${date}-`)).length;
  if (today >= LIMITS.perDay) return fail(429, 'daily_limit', `오늘은 이미 ${today}개를 올렸어요 (하루 ${LIMITS.perDay}개까지)`);

  // 본문 그림·썸네일이 있으면 그림과 글을 커밋 하나로 (Git Data API). 위에서 같은 주소가 없는 걸 봤고 올리기는 줄 세워 하나씩이라 겹치지 않음
  if (uploads.length) {
    await commitFiles(env, `news: ${v.title} (${author})`, [...uploads, { path: `${NEWS_DIR}/${id}.md`, text }], committer(author));
    return created(id);
  }
  const put = await createNewsFile(env, id, text, v.title, author);
  if (put === 'created') return created(id);
  if (put === 'exists') return exists();
  return fail(502, 'github', `GitHub에 올리지 못했어요 (${put})`);
}

export class NewsGate extends DurableObject<Env> {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS idem (
      key TEXT PRIMARY KEY,
      fp TEXT NOT NULL,
      state TEXT NOT NULL,
      news_id TEXT NOT NULL,
      published_at TEXT NOT NULL,
      status INTEGER,
      body TEXT,
      created INTEGER NOT NULL
    )`);
  }

  /**
   * key: 토큰별로 나눈 멱등 키, fp: 글 지문, autoSlug: slug가 없을 때 쓸 주소 꼬리(키에서 만든 값이라 재시도해도 같음)
   * 이 함수 안에서 SELECT → INSERT 사이에는 await가 없음 (끼어들기 방지)
   */
  async publish(key: string, fp: string, v: NewsInput, autoSlug: string, images: FileChange[] = [], thumb: NekoThumb | null = null): Promise<PublishResult> {
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    sql.exec('DELETE FROM idem WHERE created < ?', now - KEEP_MS);
    const row = sql.exec<Row>('SELECT * FROM idem WHERE key = ?', key).toArray()[0];

    let id: string;
    let publishedAt: string;
    if (row) {
      if (row.fp !== fp) return out(fail(422, 'key_reused', '이 Idempotency-Key는 다른 글에 이미 썼어요. 새 글이면 새 키로 보내 주세요'));
      if (row.state === 'done' && row.status !== null && row.body !== null) return { status: row.status, json: row.body, replayed: true };
      if (now - row.created < STALE_MS) return out(fail(409, 'in_progress', '같은 Idempotency-Key의 앞 요청을 아직 처리하고 있어요. 잠시 뒤 같은 키로 다시 보내 주세요'));
      id = row.news_id;
      publishedAt = row.published_at;
      sql.exec('UPDATE idem SET created = ? WHERE key = ?', now, key);
    } else {
      id = newsId(kstDate(now), v.slug ?? autoSlug);
      publishedAt = new Date(now).toISOString();
      sql.exec(
        "INSERT INTO idem (key, fp, state, news_id, published_at, status, body, created) VALUES (?, ?, 'processing', ?, ?, NULL, NULL, ?)",
        key,
        fp,
        id,
        publishedAt,
        now
      );
    }

    const run = this.queue.then(() => publishNow(this.env, v, id, publishedAt, images, thumb));
    this.queue = run.catch(() => undefined);
    let res: ApiResult;
    try {
      res = await run;
    } catch (e) {
      res = fail(500, 'server_error', e instanceof Error ? e.message : '알 수 없는 오류');
    }
    if (res.status >= 500 || res.status === 429) sql.exec('DELETE FROM idem WHERE key = ?', key);
    else sql.exec("UPDATE idem SET state = 'done', status = ?, body = ? WHERE key = ?", res.status, JSON.stringify(res.body), key);
    return out(res);
  }
}
