import type { NewsGate } from './gate';
import type { NewsStats } from './stats';

export interface Env {
  ASSETS: Fetcher;
  /** 올리기를 한 줄로 세우고, 멱등 키(Idempotency-Key)와 첫 응답을 하루 동안 보관하는 Durable Object (SQLite) */
  NEWS_GATE: DurableObjectNamespace<NewsGate>;
  /** 글 조회수·좋아요 (worker/stats.ts) */
  NEWS_STATS: DurableObjectNamespace<NewsStats>;
  NEKO_TOKEN: string;
  GITHUB_TOKEN: string;
  GITHUB_REPO: string; // "beartang2/beartanh-home"
  GITHUB_BRANCH: string; // "main"
  GITHUB_API?: string; // 시험용으로만 바꿈 (기본 https://api.github.com)
  NEWS_AUTHOR?: string; // 기본 "유르미" (AI 네코의 이름)
  /** 글쓰기 페이지 로그인 (Cloudflare Access) — worker/access.ts */
  ACCESS_TEAM_DOMAIN?: string; // "https://<팀 이름>.cloudflareaccess.com"
  ACCESS_AUD?: string; // Access 앱의 Application Audience (AUD) Tag
  OWNER_EMAIL?: string; // 글을 쓸 수 있는 메일 (쉼표로 여러 개)
}

export const SITE = 'https://beartanh.dev';

/** API 응답 본문: 성공은 ok: true, 실패는 code(기계가 읽는 이유) + errors(사람·모델이 읽는 설명) */
export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

export const fail = (status: number, code: string, ...errors: string[]): ApiResult => ({ status, body: { ok: false, code, errors } });
