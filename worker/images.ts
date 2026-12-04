/**
 * 글에 올리는 그림 — 썸네일(admin.ts)과 본문 그림(2026-12-04)이 같이 씀
 *
 * 본문 그림: 글쓰기 페이지(/write/)·네코 발행 API가 글과 함께 보냄
 *   images: [{ "path": "/news-images/img-<해시16>-<가로>x<세로>.webp", "data": "<base64>" }, …]
 *   - 이름의 해시 = 그림 파일 내용(바이트)의 SHA-256 앞 16자 → 여기서 다시 계산해 맞는지 확인
 *     (같은 그림은 같은 이름이라 덮어쓰기가 없고, 브라우저 캐시도 그대로 써도 됨)
 *   - 형식은 파일 머리로 확인(확장자와 같아야), 가로×세로는 파일 머리의 크기와 같아야 함, 한 장 1.5MB 이하, 글 하나에 12장까지
 *   - 이름이 틀리면 맞는 이름을 오류 메시지에 알려 줌 (네코는 dry-run으로 먼저 확인할 수 있음)
 *   - 본문에 쓴 그림은 저장소에 이미 있거나 이번에 같이 와야 함. 본문에 안 쓴 그림은 받지 않음
 *   - 글을 고치며 본문에서 빠진 그림은 지우지 않음 (같은 그림을 다른 글이 쓸 수 있어서. 몇 장 남아도 사이트엔 영향 없음)
 */
import { bodyImageRefs, LIMITS } from '../src/news/schema';
import { fail, type ApiResult, type Env } from './env';
import { fileExists, type FileChange } from './github';
import { sha256Hex } from './idempotency';

export const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

export type ImageExt = 'webp' | 'png' | 'jpg';
type Decoded = { ok: true; bytes: Uint8Array; base64: string; ext: ImageExt } | { ok: false; why: string };

/** base64(data: 주소도 됨) → 바이트 + 파일 머리로 본 형식 */
export function decodeImage(data: unknown, what = '그림'): Decoded {
  if (typeof data !== 'string' || !data) return { ok: false, why: `${what} 데이터가 없습니다` };
  const base64 = data.replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return { ok: false, why: `${what}이(가) base64가 아닙니다` };
  }
  if (bytes.length > MAX_IMAGE_BYTES) return { ok: false, why: `${what}이(가) 너무 큽니다 (1.5MB 이하)` };
  const head = (n: number, from = 0) => String.fromCharCode(...bytes.subarray(from, from + n));
  const ext: ImageExt | null =
    head(4) === 'RIFF' && head(4, 8) === 'WEBP' ? 'webp' : bytes[0] === 0x89 && head(3, 1) === 'PNG' ? 'png' : bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpg' : null;
  if (!ext) return { ok: false, why: `${what}은(는) WebP·PNG·JPEG만 올릴 수 있습니다` };
  return { ok: true, bytes, base64, ext };
}

/** 파일 머리에서 가로·세로 (못 읽으면 null) — PNG IHDR, WebP VP8/VP8L/VP8X, JPEG SOF */
export function imageSize(b: Uint8Array, ext: ImageExt): { w: number; h: number } | null {
  const u16be = (i: number) => (b[i]! << 8) | b[i + 1]!;
  const u24le = (i: number) => b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16);
  if (ext === 'png') return b.length >= 24 ? { w: (u16be(16) << 16) | u16be(18), h: (u16be(20) << 16) | u16be(22) } : null;
  if (ext === 'webp') {
    const chunk = String.fromCharCode(...b.subarray(12, 16));
    if (chunk === 'VP8X' && b.length >= 30) return { w: 1 + u24le(24), h: 1 + u24le(27) };
    if (chunk === 'VP8L' && b.length >= 25) {
      const [b0, b1, b2, b3] = [b[21]!, b[22]!, b[23]!, b[24]!];
      return { w: 1 + (((b1 & 0x3f) << 8) | b0), h: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)) };
    }
    if (chunk === 'VP8 ' && b.length >= 30) return { w: (b[26]! | (b[27]! << 8)) & 0x3fff, h: (b[28]! | (b[29]! << 8)) & 0x3fff };
    return null;
  }
  // JPEG: 표식(FF xx)을 따라가다 SOF0~15(C4·C8·CC 빼고)에서 크기를 읽음
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1]!;
    if (m === 0xff) {
      i++;
      continue;
    }
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
      i += 2;
      continue;
    }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: u16be(i + 7), h: u16be(i + 5) };
    i += 2 + u16be(i + 2);
  }
  return null;
}

export async function sha256Bytes(bytes: Uint8Array): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** 그림 내용으로 정해지는 본문 그림 주소 (글쓰기 페이지 src/write/image.ts와 같은 규칙) */
export async function bodyImagePath(bytes: Uint8Array, ext: ImageExt): Promise<string> {
  const size = imageSize(bytes, ext);
  return `/news-images/img-${(await sha256Bytes(bytes)).slice(0, 16)}${size ? `-${size.w}x${size.h}` : ''}.${ext}`;
}

/**
 * 본문 그림 → 저장소에 올릴 파일들. 본문에 쓴 그림이 모두 있는지(저장소 또는 이번 요청), 보낸 그림이 이름과 맞는지 확인
 * images는 요청의 images 칸 그대로 (없으면 undefined)
 */
export async function bodyImageChanges(env: Env, body: string, images: unknown): Promise<{ ok: true; changes: FileChange[] } | { ok: false; res: ApiResult }> {
  const bad = (...why: string[]) => ({ ok: false as const, res: fail(422, 'bad_image', ...why) });
  const refs = [...new Set(bodyImageRefs(body))].filter((src) => LIMITS.bodyImage.test(src));
  if (images !== undefined && images !== null && !Array.isArray(images)) return bad('images: [{ path, data }] 배열이어야 합니다');
  const list = (Array.isArray(images) ? images : []) as unknown[];
  if (list.length > LIMITS.bodyImages) return bad(`images: ${LIMITS.bodyImages}장까지 보낼 수 있습니다`);

  const sent = new Map<string, string>(); // 주소 → base64
  const errors: string[] = [];
  for (const [n, it] of list.entries()) {
    const o = (it && typeof it === 'object' ? it : {}) as { path?: unknown; data?: unknown };
    const path = typeof o.path === 'string' ? o.path : '';
    if (!LIMITS.bodyImage.test(path)) {
      errors.push(`images[${n}].path: /news-images/img-<해시16>-<가로>x<세로>.<webp|png|jpg> 형식이어야 합니다`);
      continue;
    }
    if (!refs.includes(path)) continue; // 본문에 안 쓴 그림은 올리지 않음
    const img = decodeImage(o.data, `images[${n}]`);
    if (!img.ok) {
      errors.push(img.why);
      continue;
    }
    const want = await bodyImagePath(img.bytes, img.ext);
    // 가로×세로를 안 붙인 이름도 받음 (해시·형식만 맞으면)
    const short = want.replace(/-\d+x\d+(?=\.\w+$)/, '');
    if (path !== want && path !== short) {
      errors.push(`images[${n}]: 이름이 그림 내용과 다릅니다. 이 그림의 이름은 ${want} 입니다 (본문의 주소도 같이 바꿔 주십시오)`);
      continue;
    }
    sent.set(path, img.base64);
  }
  if (errors.length) return bad(...errors);

  const changes: FileChange[] = [];
  for (const src of refs) {
    const repoPath = `public${src}`;
    const exists = await fileExists(env, repoPath);
    const data = sent.get(src);
    if (data && !exists) changes.push({ path: repoPath, base64: data });
    else if (!data && !exists) errors.push(`본문의 그림 ${src} 이(가) 없습니다. images로 같이 보내 주십시오`);
  }
  return errors.length ? bad(...errors) : { ok: true, changes };
}

/** 네코가 보낸 썸네일 (2026-12-04) — 저장 이름은 글 id가 정해진 뒤 thumbPath로 */
export interface NekoThumb {
  base64: string;
  ext: ImageExt;
  /** base64 글자의 SHA-256 앞 8자 (관리 API 썸네일과 같은 규칙) */
  hash: string;
}
export const thumbPath = (id: string, t: NekoThumb) => `/news-images/${id}-${t.hash}.${t.ext}`;

/**
 * 썸네일: 목록·글 맨 위·공유 미리보기에 1200×630(1.91:1)으로 잘라 보임 → 비율이 크게 다르면 받지 않음
 * (Worker에는 그림을 줄이거나 자를 도구가 없어서 보내는 쪽이 맞춰 보냄. 글쓰기 페이지는 브라우저가 맞춰 줌)
 */
export async function nekoThumbnail(input: unknown): Promise<{ ok: true; thumb: NekoThumb | null } | { ok: false; res: ApiResult }> {
  const bad = (why: string) => ({ ok: false as const, res: fail(422, 'bad_image', why) });
  if (input === undefined || input === null) return { ok: true, thumb: null };
  if (typeof input !== 'object' || Array.isArray(input)) return bad('thumbnail: { "data": "<base64>" } 모양으로 보내 주십시오');
  const img = decodeImage((input as { data?: unknown }).data, '썸네일');
  if (!img.ok) return bad(img.why);
  const size = imageSize(img.bytes, img.ext);
  if (!size) return bad('썸네일의 가로·세로를 읽지 못했습니다');
  const ratio = size.w / size.h;
  if (size.w < 600 || size.h < 315) return bad(`썸네일이 너무 작습니다 (${size.w}×${size.h}). 1200×630을 권합니다`);
  if (ratio < 1.6 || ratio > 2.2) return bad(`썸네일 비율이 맞지 않습니다 (${size.w}×${size.h}, ${ratio.toFixed(2)}:1). 1200×630(1.91:1)에 맞춰 주십시오`);
  return { ok: true, thumb: { base64: img.base64, ext: img.ext, hash: (await sha256Hex(img.base64)).slice(0, 8) } };
}
