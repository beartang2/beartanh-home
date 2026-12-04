/**
 * GitHub API — 글 파일(content/news/<id>.md) 목록·읽기·만들기·지우기
 *  - contents API: 파일 하나씩 (발행 API)
 *  - Git Data API(commitFiles): 여러 파일을 커밋 하나로 (글쓰기 페이지: 글 + 썸네일을 함께 올리고 지움 → 배포도 한 번)
 * 토큰(GITHUB_TOKEN)은 이 Worker 안에만 있음. 네코 앱은 모름
 */
import type { Env } from './env';
import { parseNewsFile } from './frontmatter';

export const NEWS_DIR = 'content/news';

/** GitHub이 실패로 답함 (status: GitHub의 상태 코드 — 401·403이면 토큰 문제) */
export class GitHubError extends Error {
  readonly status: number;
  constructor(msg: string, status: number) {
    super(msg);
    this.status = status;
  }
}


export function gh(env: Env, path: string, init: RequestInit = {}) {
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
  if (!res.ok) throw new GitHubError(`GitHub 목록 읽기 실패 (${res.status})`, res.status);
  const items = (await res.json()) as { name: string; sha: string; type: string }[];
  return items.filter((x) => x.type === 'file' && x.name.endsWith('.md'));
}

/** 글 파일 하나 (없으면 null) */
export async function readNewsFile(env: Env, id: string): Promise<{ sha: string; text: string } | null> {
  const res = await gh(env, `${fileApi(id)}?${ref(env)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new GitHubError(`GitHub 글 읽기 실패 (${res.status})`, res.status);
  const f = (await res.json()) as { type: string; sha: string; content?: string; encoding?: string };
  if (f.type !== 'file' || f.encoding !== 'base64' || typeof f.content !== 'string') throw new Error('GitHub 글 형식이 예상과 달라요');
  return { sha: f.sha, text: b64decode(f.content) };
}

export const committer = (author: string) => ({ name: `${author} (AI)`, email: 'neko@beartanh.dev' });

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

/** 글 파일 앞머리의 author 값 (없으면 null) */
export const authorOf = (text: string): string | null => {
  const a = parseNewsFile(text)?.head.author;
  return typeof a === 'string' ? a : null;
};

/** 저장소의 아무 파일이 있는지 (썸네일 지우기 전 확인) */
export async function fileExists(env: Env, path: string): Promise<boolean> {
  const res = await gh(env, `contents/${path.split('/').map(encodeURIComponent).join('/')}?${ref(env)}`);
  if (res.status === 404) return false;
  if (!res.ok) throw new GitHubError(`GitHub 파일 확인 실패 (${res.status})`, res.status);
  return true;
}

export type FileChange = { path: string; text: string } | { path: string; base64: string } | { path: string; delete: true };

async function ghJson<T>(env: Env, path: string, init?: RequestInit): Promise<T> {
  const res = await gh(env, path, init);
  if (!res.ok) throw new GitHubError(`GitHub ${init?.method ?? 'GET'} ${path.split('?')[0]} 실패 (${res.status})`, res.status);
  return (await res.json()) as T;
}

/**
 * 여러 파일을 커밋 하나로: 브랜치 끝 → 트리(바뀐 파일만) → 커밋 → 브랜치 옮기기
 * 그사이 다른 커밋(유르미 글 등)이 먼저 들어가 브랜치를 못 옮기면(422) 처음부터 다시 (3번까지)
 */
export async function commitFiles(env: Env, message: string, changes: FileChange[], who: { name: string; email: string }): Promise<string> {
  const branch = encodeURIComponent(env.GITHUB_BRANCH);
  for (let attempt = 0; ; attempt++) {
    const head = await ghJson<{ object: { sha: string } }>(env, `git/ref/heads/${branch}`);
    const parent = await ghJson<{ tree: { sha: string } }>(env, `git/commits/${head.object.sha}`);
    const tree = [];
    for (const c of changes) {
      if ('delete' in c) tree.push({ path: c.path, mode: '100644', type: 'blob', sha: null });
      else if ('text' in c) tree.push({ path: c.path, mode: '100644', type: 'blob', content: c.text });
      else {
        const blob = await ghJson<{ sha: string }>(env, 'git/blobs', { method: 'POST', body: JSON.stringify({ content: c.base64, encoding: 'base64' }) });
        tree.push({ path: c.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
    }
    const newTree = await ghJson<{ sha: string }>(env, 'git/trees', { method: 'POST', body: JSON.stringify({ base_tree: parent.tree.sha, tree }) });
    const person = { ...who, date: new Date().toISOString() };
    const commit = await ghJson<{ sha: string }>(env, 'git/commits', {
      method: 'POST',
      body: JSON.stringify({ message, tree: newTree.sha, parents: [head.object.sha], author: person, committer: person })
    });
    const move = await gh(env, `git/refs/heads/${branch}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) });
    if (move.ok) return commit.sha;
    if (move.status !== 422 || attempt >= 2) throw new GitHubError(`GitHub 브랜치 옮기기 실패 (${move.status})`, move.status);
  }
}
