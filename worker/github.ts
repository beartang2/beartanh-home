/**
 * GitHub contents API — 글 파일(content/news/<id>.md) 목록·읽기·만들기·지우기
 * 토큰(GITHUB_TOKEN)은 이 Worker 안에만 있음. 네코는 모름
 */
import type { Env } from './env';

export const NEWS_DIR = 'content/news';

function gh(env: Env, path: string, init: RequestInit = {}) {
  const base = env.GITHUB_API ?? 'https://api.github.com';
  return fetch(`${base}/repos/${env.GITHUB_REPO}/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'beartanh-news-worker',
      ...(init.body ? { 'content-type': 'application/json' } : {})
    }
  });
}

/** UTF-8 문자열 → base64 */
function b64encode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** base64(GitHub은 60자마다 줄바꿈을 넣어 줌) → UTF-8 문자열 */
function b64decode(s: string): string {
  const bin = atob(s.replace(/\s+/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

const fileApi = (id: string) => `contents/${NEWS_DIR}/${encodeURIComponent(id)}.md`;
const ref = (env: Env) => `ref=${encodeURIComponent(env.GITHUB_BRANCH)}`;

export async function listNewsFiles(env: Env): Promise<{ name: string; sha: string }[]> {
  const res = await gh(env, `contents/${NEWS_DIR}?${ref(env)}`);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`GitHub 목록 읽기 실패 (${res.status})`);
  const items = (await res.json()) as { name: string; sha: string; type: string }[];
  return items.filter((x) => x.type === 'file' && x.name.endsWith('.md'));
}

/** 글 파일 하나 (없으면 null) */
export async function readNewsFile(env: Env, id: string): Promise<{ sha: string; text: string } | null> {
  const res = await gh(env, `${fileApi(id)}?${ref(env)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub 글 읽기 실패 (${res.status})`);
  const f = (await res.json()) as { type: string; sha: string; content?: string; encoding?: string };
  if (f.type !== 'file' || f.encoding !== 'base64' || typeof f.content !== 'string') throw new Error('GitHub 글 형식이 예상과 달라요');
  return { sha: f.sha, text: b64decode(f.content) };
}

const committer = (author: string) => ({ name: `${author} (AI)`, email: 'neko@beartanh.dev' });

/**
 * 새 글 파일 만들기. sha 없이 PUT하면 GitHub은 이미 있는 파일을 덮어쓰지 않고 422를 줌 → 'exists'
 */
export async function createNewsFile(env: Env, id: string, text: string, title: string, author: string): Promise<'created' | 'exists' | number> {
  const res = await gh(env, fileApi(id), {
    method: 'PUT',
    body: JSON.stringify({ message: `news: ${title} (${author})`, content: b64encode(text), branch: env.GITHUB_BRANCH, committer: committer(author) })
  });
  if (res.ok) return 'created';
  if (res.status === 422 || res.status === 409) return 'exists';
  return res.status;
}

export async function deleteNewsFile(env: Env, id: string, sha: string, author: string): Promise<true | number> {
  const res = await gh(env, fileApi(id), {
    method: 'DELETE',
    body: JSON.stringify({ message: `news: 내림 ${id}`, sha, branch: env.GITHUB_BRANCH, committer: committer(author) })
  });
  return res.ok ? true : res.status;
}

/** 글 파일 앞머리의 author 값 (없으면 null). 발행 API는 JSON 문자열로 쓰고(toNewsFile), 사람이 쓴 글은 YAML 따옴표일 수도 있음 */
export function authorOf(text: string): string | null {
  const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  const line = head && /^author:[ \t]*(.+?)[ \t]*$/m.exec(head)?.[1];
  if (!line) return null;
  if (line.startsWith('"')) {
    try {
      const v: unknown = JSON.parse(line);
      return typeof v === 'string' ? v : null;
    } catch {
      return null;
    }
  }
  return line.replace(/^'(.*)'$/, '$1');
}
