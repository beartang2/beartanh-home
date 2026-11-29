/**
 * 글쓰기 페이지(/write/)용 관리 API — Cloudflare Access로 로그인한 다희만 (worker/access.ts)
 *
 * GET    /api/admin/me            로그인한 메일
 * GET    /api/admin/posts         글 목록 (저장소 파일 기준 + 지금 사이트에 보이는지)
 * GET    /api/admin/posts/<id>    글 하나 (고치기용: 앞머리 값 + 마크다운 본문 + sha)
 * POST   /api/admin/posts         새 글 (글쓴이 다희) + 썸네일
 * PUT    /api/admin/posts/<id>    고치기 (sha가 다르면 409: 그사이 다른 곳에서 바뀜)
 * DELETE /api/admin/posts/<id>    내리기 (썸네일도 같이 지움)
 *
 * 글과 썸네일은 커밋 하나로 올리고 지움 (Git Data API) → 배포도 한 번
 * 썸네일: 화면에서 1200×630으로 줄여 보냄(WebP, 안 되면 JPEG) → 여기서 파일 머리로 형식 확인, 1.5MB 이하
 *   저장 위치 public/news-images/<글 id>-<내용 해시 8자>.<확장자> → 주소 /news-images/… (바뀌면 이름도 바뀌어 캐시 걱정 없음)
 */
import { AI_AUTHOR, kstDate, LIMITS, newsId, OWNER_AUTHOR, toNewsFile, validateNews, type NewsInput } from '../src/news/schema';
import { fail, SITE, type ApiResult, type Env } from './env';
import { commitFiles, fileExists, listNewsFiles, NEWS_DIR, readNewsFile, type FileChange } from './github';
import { parseNewsFile } from './frontmatter';
import { sha256Hex } from './idempotency';

const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;
const ID_RE = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/;

const ok = (body: Record<string, unknown>, status = 200): ApiResult => ({ status, body: { ok: true, ...body } });

async function readBody(req: Request): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; res: ApiResult }> {
  const tooBig = fail(413, 'too_large', '요청이 너무 큽니다 (4MB 이하)');
  if (Number(req.headers.get('content-length') ?? '0') > MAX_REQUEST_BYTES) return { ok: false, res: tooBig };
  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_REQUEST_BYTES) return { ok: false, res: tooBig };
  try {
    const v: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(buf));
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error();
    return { ok: true, value: v as Record<string, unknown> };
  } catch {
    return { ok: false, res: fail(400, 'bad_json', 'JSON 객체가 아닙니다') };
  }
}

/** 썸네일 그림: base64 → 형식 확인(파일 머리) → 저장소 경로와 주소 */
async function imageFrom(data: unknown, id: string): Promise<{ ok: true; path: string; url: string; base64: string } | { ok: false; res: ApiResult }> {
  const bad = (why: string) => ({ ok: false as const, res: fail(422, 'bad_image', why) });
  if (typeof data !== 'string' || !data) return bad('썸네일 데이터가 없습니다');
  const base64 = data.replace(/^data:[^,]*,/, '');
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return bad('썸네일이 base64가 아닙니다');
  }
  if (bytes.length > MAX_IMAGE_BYTES) return bad('썸네일이 너무 큽니다 (1.5MB 이하)');
  const head = (n: number, from = 0) => String.fromCharCode(...bytes.subarray(from, from + n));
  const ext =
    head(4) === 'RIFF' && head(4, 8) === 'WEBP' ? 'webp' : bytes[0] === 0x89 && head(3, 1) === 'PNG' ? 'png' : bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpg' : null;
  if (!ext) return bad('WebP·PNG·JPEG 그림만 올릴 수 있습니다');
  const hash = (await sha256Hex(base64)).slice(0, 8);
  const url = `/news-images/${id}-${hash}.${ext}`;
  return { ok: true, path: `public${url}`, url, base64 };
}

const postFile = (id: string) => `${NEWS_DIR}/${id}.md`;
const imageFile = (url: string) => (LIMITS.thumbnail.test(url) ? `public${url}` : null);

async function listPosts(req: Request, env: Env): Promise<ApiResult> {
  const files = await listNewsFiles(env);
  // 지금 사이트에 보이는 글 (마지막 배포의 목록). 저장소엔 있는데 여기 없으면 '배포 중'
  let live: { id: string; title: string; date: string; summary: string; author: string; thumbnail?: string; updated?: string }[] = [];
  try {
    const res = await env.ASSETS.fetch(new Request(new URL('/news/index.json', req.url)));
    if (res.ok) live = await res.json();
  } catch {
    /* 목록이 없으면 전부 배포 중으로 */
  }
  const byId = new Map(live.map((n) => [n.id, n]));
  const posts = await Promise.all(
    files
      .filter((f) => !f.name.startsWith('_'))
      .sort((a, b) => b.name.localeCompare(a.name))
      .map(async (f, i) => {
        const id = f.name.replace(/\.md$/, '');
        const n = byId.get(id);
        if (n) return { id, sha: f.sha, live: true, title: n.title, date: n.date, summary: n.summary, author: n.author, thumbnail: n.thumbnail ?? null };
        // 아직 배포 전인 글(보통 한두 개)은 파일에서 제목을 읽음. 너무 많으면 앞의 10개만
        const h = i < 10 ? parseNewsFile((await readNewsFile(env, id))?.text ?? '')?.head : undefined;
        const str = (x: unknown) => (typeof x === 'string' ? x : undefined);
        return { id, sha: f.sha, live: false, title: str(h?.title), date: str(h?.date), summary: str(h?.summary), author: str(h?.author) ?? (h ? OWNER_AUTHOR : undefined), thumbnail: str(h?.thumbnail) ?? null };
      })
  );
  return ok({ posts });
}

async function readPost(id: string, env: Env): Promise<ApiResult> {
  const file = await readNewsFile(env, id);
  if (!file) return fail(404, 'not_found', '없는 글입니다');
  const p = parseNewsFile(file.text);
  if (!p || p.unsupported) return fail(422, 'unsupported_format', '글쓰기 페이지로 열 수 없는 앞머리 형식입니다. 저장소에서 직접 고쳐 주십시오');
  const h = p.head;
  return ok({
    post: {
      id,
      sha: file.sha,
      title: h.title ?? '',
      summary: h.summary ?? '',
      tags: Array.isArray(h.tags) ? h.tags : [],
      sources: Array.isArray(h.sources) ? h.sources : [],
      author: typeof h.author === 'string' ? h.author : OWNER_AUTHOR,
      date: h.date ?? null,
      updated: h.updated ?? null,
      thumbnail: typeof h.thumbnail === 'string' ? h.thumbnail : null,
      body: p.body
    }
  });
}

/** 썸네일 칸: 문자열(지금 것 그대로) · {data}(새 그림) · null(없음) */
type ThumbIn = string | { data?: unknown } | null | undefined;

async function createPost(req: Request, env: Env, who: string): Promise<ApiResult> {
  const b = await readBody(req);
  if (!b.ok) return b.res;
  const { thumbnail, ...fields } = b.value;
  const check = validateNews(fields, { requireSources: false });
  if (!check.ok) return fail(422, 'invalid', ...check.errors);
  const now = Date.now();
  const id = newsId(kstDate(now), check.value.slug ?? `p${now.toString(36)}`);
  if (await readNewsFile(env, id)) return fail(409, 'duplicate', `이미 있는 주소입니다: ${id}`);

  const changes: FileChange[] = [];
  const v: NewsInput = { ...check.value };
  if (thumbnail && typeof thumbnail === 'object') {
    const img = await imageFrom((thumbnail as { data?: unknown }).data, id);
    if (!img.ok) return img.res;
    changes.push({ path: img.path, base64: img.base64 });
    v.thumbnail = img.url;
  } else if (thumbnail) return fail(422, 'bad_image', '새 글의 썸네일은 그림 데이터로 보내 주십시오');
  changes.push({ path: postFile(id), text: toNewsFile(v, new Date(now).toISOString(), OWNER_AUTHOR) });
  await commitFiles(env, `news: ${v.title} (${OWNER_AUTHOR})`, changes, { name: OWNER_AUTHOR, email: who });
  return ok({ id, url: `${SITE}/news/${id}/`, note: '배포까지 보통 1~2분 걸립니다' }, 201);
}

async function updatePost(id: string, req: Request, env: Env, who: string): Promise<ApiResult> {
  const b = await readBody(req);
  if (!b.ok) return b.res;
  const { thumbnail, sha, ...fields } = b.value as Record<string, unknown> & { thumbnail?: ThumbIn };
  const file = await readNewsFile(env, id);
  if (!file) return fail(404, 'not_found', '없는 글입니다');
  if (sha !== file.sha) return fail(409, 'changed', '그사이 다른 곳에서 이 글이 바뀌었습니다. 목록에서 다시 열어 주십시오');
  const cur = parseNewsFile(file.text);
  if (!cur || cur.unsupported) return fail(422, 'unsupported_format', '글쓰기 페이지로 고칠 수 없는 앞머리 형식입니다');
  const author = typeof cur.head.author === 'string' ? cur.head.author : OWNER_AUTHOR;
  const date = typeof cur.head.date === 'string' ? cur.head.date : new Date().toISOString();
  const oldThumb = typeof cur.head.thumbnail === 'string' ? cur.head.thumbnail : null;

  // 주소(slug)는 바꾸지 않음 — 이미 알려진 주소가 끊기지 않게
  const check = validateNews({ ...fields, slug: undefined }, { requireSources: author === AI_AUTHOR });
  if (!check.ok) return fail(422, 'invalid', ...check.errors);
  const v: NewsInput = { ...check.value };
  delete v.slug;

  const changes: FileChange[] = [];
  const dropOld = async () => {
    const path = oldThumb && imageFile(oldThumb);
    if (path && (await fileExists(env, path))) changes.push({ path, delete: true });
  };
  if (typeof thumbnail === 'string') {
    if (thumbnail !== oldThumb) return fail(422, 'bad_image', '썸네일 주소가 지금 글과 다릅니다');
    v.thumbnail = oldThumb;
  } else if (thumbnail && typeof thumbnail === 'object') {
    const img = await imageFrom(thumbnail.data, id);
    if (!img.ok) return img.res;
    if (img.url !== oldThumb) {
      await dropOld();
      changes.push({ path: img.path, base64: img.base64 });
    }
    v.thumbnail = img.url;
  } else await dropOld();

  changes.push({ path: postFile(id), text: toNewsFile(v, date, author, { updated: new Date().toISOString() }) });
  await commitFiles(env, `news: 고침 ${v.title} (${OWNER_AUTHOR})`, changes, { name: OWNER_AUTHOR, email: who });
  return ok({ id, url: `${SITE}/news/${id}/`, note: '배포까지 보통 1~2분 걸립니다' });
}

async function deletePost(id: string, env: Env, who: string): Promise<ApiResult> {
  const file = await readNewsFile(env, id);
  if (!file) return fail(404, 'not_found', '없는 글입니다');
  const thumb = parseNewsFile(file.text)?.head.thumbnail;
  const changes: FileChange[] = [{ path: postFile(id), delete: true }];
  const img = typeof thumb === 'string' ? imageFile(thumb) : null;
  if (img && (await fileExists(env, img))) changes.push({ path: img, delete: true });
  await commitFiles(env, `news: 내림 ${id} (${OWNER_AUTHOR})`, changes, { name: OWNER_AUTHOR, email: who });
  return ok({ id });
}

export async function admin(req: Request, env: Env, path: string, who: string): Promise<ApiResult> {
  if (path === '/api/admin/me' && req.method === 'GET') return ok({ email: who });
  if (path === '/api/admin/posts') {
    if (req.method === 'GET') return listPosts(req, env);
    if (req.method === 'POST') return createPost(req, env, who);
  }
  const m = /^\/api\/admin\/posts\/([^/]+)$/.exec(path);
  if (m) {
    const id = decodeURIComponent(m[1]!);
    if (!ID_RE.test(id)) return fail(400, 'bad_id', '주소 형식이 아닙니다');
    if (req.method === 'GET') return readPost(id, env);
    if (req.method === 'PUT') return updatePost(id, req, env, who);
    if (req.method === 'DELETE') return deletePost(id, env, who);
  }
  return fail(405, 'method', '지원하지 않는 요청입니다');
}
