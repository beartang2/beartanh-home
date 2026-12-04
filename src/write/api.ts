/**
 * 글쓰기 페이지 → 관리 API (/api/admin/*, worker/admin.ts)
 * 로그인은 Cloudflare Access가 맡음: 같은 주소라 브라우저가 Access 쿠키를 같이 보내고, Access가 토큰 헤더를 붙여 Worker로 넘김
 * 미리보기 빌드(아티팩트)에는 서버가 없어서 메모리 속 가짜 API(./fake)를 씀
 */
import type { NewsSource } from '../news/schema';

export interface PostSummary {
  id: string;
  sha: string;
  live: boolean;
  title?: string;
  date?: string;
  summary?: string;
  author?: string;
  thumbnail?: string | null;
}

export interface Post {
  id: string;
  sha: string;
  title: string;
  summary: string;
  tags: string[];
  sources: NewsSource[];
  author: string;
  date: string | null;
  updated: string | null;
  thumbnail: string | null;
  body: string;
}

/** 썸네일: 지금 것 그대로(주소) · 새 그림(base64) · 없음 */
export type ThumbPayload = string | { data: string } | null;

export interface PostPayload {
  title: string;
  summary: string;
  body: string;
  tags: string[];
  sources: NewsSource[];
  slug?: string;
  thumbnail: ThumbPayload;
  /** 이번에 새로 넣은 본문 그림 (본문에 쓴 것만) — 규칙은 worker/images.ts */
  images?: { path: string; data: string }[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors: string[];
  constructor(status: number, code: string, errors: string[]) {
    super(errors[0] ?? code);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export interface WriteApi {
  me(): Promise<string>;
  list(): Promise<PostSummary[]>;
  get(id: string): Promise<Post>;
  create(p: PostPayload): Promise<{ id: string; url: string }>;
  update(id: string, sha: string, p: PostPayload): Promise<{ id: string; url: string }>;
  remove(id: string): Promise<void>;
  /** 미리보기용 가짜 API만: 올린 그림 주소 → data: 주소 (진짜 API는 배포된 그림을 사이트 주소로 봄) */
  uploadedImages?(): Record<string, string>;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'manual'
    });
  } catch {
    throw new ApiError(0, 'network', ['서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주십시오']);
  }
  // Access 로그인이 풀리면 로그인 페이지로 돌려보냄(리다이렉트) → 다시 로그인 필요
  if (res.type === 'opaqueredirect' || res.status === 0 || (res.status >= 300 && res.status < 400)) throw new ApiError(401, 'unauthorized', ['로그인이 필요합니다']);
  let data: { ok?: boolean; code?: string; errors?: string[] } & Record<string, unknown>;
  try {
    data = await res.json();
  } catch {
    throw new ApiError(res.status, 'bad_response', [`서버 응답을 읽지 못했습니다 (${res.status})`]);
  }
  if (!res.ok || !data.ok) throw new ApiError(res.status, data.code ?? 'error', data.errors ?? [`요청이 실패했습니다 (${res.status})`]);
  return data as T;
}

export const realApi: WriteApi = {
  me: async () => (await call<{ email: string }>('GET', '/api/admin/me')).email,
  list: async () => (await call<{ posts: PostSummary[] }>('GET', '/api/admin/posts')).posts,
  get: async (id) => (await call<{ post: Post }>('GET', `/api/admin/posts/${encodeURIComponent(id)}`)).post,
  create: (p) => call('POST', '/api/admin/posts', p),
  update: (id, sha, p) => call('PUT', `/api/admin/posts/${encodeURIComponent(id)}`, { ...p, sha }),
  remove: async (id) => {
    await call('DELETE', `/api/admin/posts/${encodeURIComponent(id)}`);
  }
};
