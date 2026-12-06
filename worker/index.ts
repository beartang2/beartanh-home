/**
 * beartanh.dev Worker — 정적 파일(dist/)은 그대로 내보내고, /api/*만 여기서 처리 (wrangler.jsonc run_worker_first)
 *
 * POST /api/news          네코(AI 비서)가 글을 올림 → 검사 → 저장소 content/news/<날짜>-<slug>.md로 커밋
 *                         Idempotency-Key 필수 (재시도해도 글이 두 편 생기지 않게, worker/gate.ts)
 *                         → main에 커밋되면 Workers Builds가 다시 빌드·배포 (보통 1~2분 뒤 /news/<id>/에 보임)
 * POST /api/news?dry=1    검사·주소 확인까지만 (올리지 않음, 키는 있으면 형식만 확인)
 * DELETE /api/news/<id>   네코가 올린 글 내리기. 다희가 쓴 글은 403
 * /api/admin/*            글쓰기 페이지(/write/)용 — Cloudflare Access로 로그인한 다희만 (worker/access.ts, worker/admin.ts)
 * /api/stats/<id>/view·like  글 조회수·좋아요 — 누구나 (로그인 없음, 같은 사람 중복은 worker/stats.ts가 막음)
 *
 * 보안
 *  - 네코는 NEKO_TOKEN(발행 전용 비밀값)만 가짐. GitHub 토큰은 이 Worker 안에만 (GITHUB_TOKEN, 저장소 쓰기 권한)
 *    → 네코 쪽 값이 새도 할 수 있는 건 '형식에 맞는 글 올리기 / 네코 글 내리기'뿐, 코드·다희 글은 못 건드림
 *  - 글쓴이(author)는 요청에서 받지 않고 서버가 넣음 (NEWS_AUTHOR)
 *  - 글 형식·길이·출처(https)·HTML 태그 금지 검사(src/news/schema.ts), 같은 주소 덮어쓰기 금지 (하루 글 수 제한 없음, 2026-12-06)
 *  - 화면에 그릴 때도 마크다운의 HTML을 끄고 그림 (src/news/load.ts)
 * 비밀값: npx wrangler secret put NEKO_TOKEN / GITHUB_TOKEN (또는 Cloudflare 대시보드 → Workers → beartanh-home → 설정 → 변수 및 비밀)
 */
import { AI_AUTHOR, kstDate, LIMITS, newsId, toNewsFile, validateNews } from '../src/news/schema';
import { fail, SITE, type ApiResult, type Env } from './env';
import { authorOf, commitFiles, committer, deleteNewsFile, fileExists, GitHubError, listNewsFiles, NEWS_DIR, readNewsFile } from './github';
import { parseNewsFile } from './frontmatter';
import { fingerprint, parseIdempotencyKey, sha256Hex } from './idempotency';
import { verifyAccess } from './access';
import { bodyImageChanges, nekoThumbnail, thumbPath } from './images';
import { admin } from './admin';
import { stats } from './stats';

export { NewsGate } from './gate';
export { NewsStats } from './stats';

/** 글만이면 64KB면 충분하지만, 본문 그림(12장 × 1.5MB, base64)을 같이 받으려고 32MB (2026-12-04) */
const MAX_BODY_BYTES = 32 * 1024 * 1024;

/** 예외 → 응답. GitHub 401·403은 토큰 설정 문제라 따로 알려 줌 */
const failure = (e: unknown): ApiResult =>
  e instanceof GitHubError && (e.status === 401 || e.status === 403)
    ? fail(502, 'github_auth', 'GitHub 토큰(GITHUB_TOKEN)이 없거나 이 저장소에 쓸 권한이 없습니다. Cloudflare → beartanh-home → 설정 → 변수 및 비밀을 확인해 주십시오')
    : fail(e instanceof GitHubError ? 502 : 500, e instanceof GitHubError ? 'github' : 'server_error', e instanceof Error ? e.message : '알 수 없는 오류');

const respond = ({ status, body }: ApiResult, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra }
  });

async function authorized(req: Request, env: Env): Promise<boolean> {
  const want = env.NEKO_TOKEN ?? '';
  const got = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (want.length < 32 || got.length !== want.length) return false;
  const enc = new TextEncoder();
  return crypto.subtle.timingSafeEqual(enc.encode(got), enc.encode(want));
}

/** 본문 읽기: 크기는 글자 수가 아니라 바이트로 (한글은 한 글자 3바이트) */
async function readJson(req: Request): Promise<{ ok: true; value: unknown } | { ok: false; res: ApiResult }> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  const tooBig = fail(413, 'too_large', `요청이 너무 커요 (${MAX_BODY_BYTES / 1024 / 1024}MB 이하)`);
  if (declared > MAX_BODY_BYTES) return { ok: false, res: tooBig };
  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_BODY_BYTES) return { ok: false, res: tooBig };
  try {
    return { ok: true, value: JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(buf)) };
  } catch {
    return { ok: false, res: fail(400, 'bad_json', 'UTF-8 JSON이 아니에요') };
  }
}

async function publish(req: Request, env: Env, dry: boolean): Promise<Response> {
  // 1) 멱등 키: 실제 올리기에는 꼭 필요, 시험(dry)에는 있으면 형식만 확인 (시험은 글을 만들지 않아 저장하지 않음)
  const k = parseIdempotencyKey(req.headers.get('idempotency-key'));
  if (!k.ok && (k.reason === 'invalid' || !dry))
    return respond(
      k.reason === 'missing'
        ? fail(400, 'key_missing', 'Idempotency-Key 헤더가 필요해요 (예: Idempotency-Key: "<UUID v4>")')
        : fail(400, 'key_invalid', 'Idempotency-Key는 따옴표로 감싼 글자여야 해요 (Structured Field String, 255자 이하)')
    );

  // 2) 본문 검사 — 검사에서 걸린 요청은 키를 저장하지 않음 → 고친 글을 같은 키로 다시 보내도 됨
  const body = await readJson(req);
  if (!body.ok) return respond(body.res);
  // 썸네일은 그림 데이터({ data })로 받으므로 글 검사(주소만 받는 칸)에서는 뺌
  const { thumbnail: thumbIn, images: imagesIn, ...fields } = (body.value && typeof body.value === 'object' ? body.value : {}) as Record<string, unknown>;
  const check = validateNews(fields);
  if (!check.ok) return respond(fail(422, 'invalid', ...check.errors));
  const v = check.value;
  // 본문 그림·썸네일 (worker/images.ts): 이름·형식·크기 확인 → 시험(dry)에서도 같이 확인해 틀린 이름이면 맞는 이름을 알려 줌
  const pics = await bodyImageChanges(env, v.body, imagesIn);
  if (!pics.ok) return respond(pics.res);
  const thumb = await nekoThumbnail(thumbIn);
  if (!thumb.ok) return respond(thumb.res);

  // 주소 꼬리가 없으면 키에서 만듦 → 같은 키로 재시도하면 같은 주소 (키가 없는 시험은 시각으로)
  const autoSlug = k.ok ? `n${(await sha256Hex(k.key)).slice(0, 10)}` : `n${Date.now().toString(36)}`;

  if (dry) {
    const now = Date.now();
    const date = kstDate(now);
    const id = newsId(date, v.slug ?? autoSlug);
    const files = await listNewsFiles(env);
    if (files.some((f) => f.name === `${id}.md`)) return respond(fail(409, 'duplicate', `이미 있는 주소예요: ${id}`));
    const thumbnail = thumb.thumb ? thumbPath(id, thumb.thumb) : undefined;
    const file = toNewsFile({ ...v, ...(thumbnail ? { thumbnail } : {}) }, new Date(now).toISOString(), env.NEWS_AUTHOR ?? AI_AUTHOR);
    return respond({
      status: 200,
      body: { ok: true, dry: true, id, url: `${SITE}/news/${id}/`, file, images: pics.changes.map((c) => c.path.replace(/^public/, '')), thumbnail: thumbnail ?? null }
    });
  }

  // 3) 키는 토큰별로 나눠 보관 (토큰을 바꾸면 예전 키와 섞이지 않게)
  const scope = (await sha256Hex(env.NEKO_TOKEN)).slice(0, 16);
  const gate = env.NEWS_GATE.getByName('neko');
  // 같은 글인지(지문)에 썸네일도 넣음 — 썸네일이 없으면 예전 지문 그대로
  const fp = thumb.thumb ? await sha256Hex(`${await fingerprint(v)}:${thumb.thumb.hash}`) : await fingerprint(v);
  const res = await gate.publish(`${scope}:${k.ok ? k.key : ''}`, fp, v, autoSlug, pics.changes, thumb.thumb);
  return new Response(res.json, {
    status: res.status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(res.replayed ? { 'idempotent-replayed': 'true' } : {}) }
  });
}

async function unpublish(id: string, env: Env): Promise<Response> {
  if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(id)) return respond(fail(400, 'bad_id', '주소 형식이 아니에요'));
  const file = await readNewsFile(env, id);
  if (!file) return respond(fail(404, 'not_found', '없는 글이에요'));
  // 네코 토큰으로는 네코가 쓴 글만 (다희 글은 앱의 확인 창을 잘못 눌러도 서버가 막음)
  const ai = env.NEWS_AUTHOR ?? AI_AUTHOR;
  if (authorOf(file.text) !== ai) return respond(fail(403, 'forbidden', `${ai}가 쓴 글만 내릴 수 있어요`));
  // 썸네일이 있으면 글과 함께 커밋 하나로 지움 (본문 그림은 다른 글이 같이 쓸 수 있어 남김)
  const thumb = parseNewsFile(file.text)?.head.thumbnail;
  const thumbFile = typeof thumb === 'string' && LIMITS.thumbnail.test(thumb) ? `public${thumb}` : null;
  if (thumbFile && (await fileExists(env, thumbFile))) {
    await commitFiles(env, `news: 내림 ${id}`, [{ path: `${NEWS_DIR}/${id}.md`, delete: true }, { path: thumbFile, delete: true }], committer(ai));
    return respond({ status: 200, body: { ok: true, id } });
  }
  const del = await deleteNewsFile(env, id, file.sha, ai);
  if (del !== true) return respond(fail(502, 'github', `GitHub에서 지우지 못했어요 (${del})`));
  return respond({ status: 200, body: { ok: true, id } });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (url.pathname.startsWith('/api/admin/')) {
      const who = await verifyAccess(req, env);
      if (!who.ok) return respond(who.res);
      try {
        return respond(await admin(req, env, url.pathname, who.email));
      } catch (e) {
        return respond(failure(e));
      }
    }
    if (url.pathname.startsWith('/api/stats/')) {
      try {
        return await stats(req, env, url);
      } catch (e) {
        return respond(failure(e));
      }
    }
    if (url.pathname === '/api/news' || url.pathname.startsWith('/api/news/')) {
      if (!(await authorized(req, env))) return respond(fail(401, 'unauthorized', '인증 실패'));
      try {
        if (req.method === 'POST' && url.pathname === '/api/news') return await publish(req, env, url.searchParams.get('dry') === '1');
        const del = /^\/api\/news\/([^/]+)$/.exec(url.pathname);
        if (req.method === 'DELETE' && del) return await unpublish(decodeURIComponent(del[1]!), env);
        return respond(fail(405, 'method', '지원하지 않는 요청이에요'));
      } catch (e) {
        return respond(failure(e));
      }
    }
    return respond(fail(404, 'not_found', '없는 API예요'));
  }
} satisfies ExportedHandler<Env>;
