/**
 * 빌드 때만 (Node): content/news/*.md → 글 목록 + 본문 HTML
 *  - vite.config.ts가 목록(본문 빼고)을 virtual:news-index로 화면에 넣고, scripts/prerender.mjs가 글 페이지마다 본문 HTML을 넣음
 *  - 마크다운 → HTML 규칙은 src/news/markdown.ts (글쓰기 페이지 미리보기와 같음)
 *  - 이름이 _로 시작하는 파일은 미리보기 견본 (NEWS_SAMPLES=1일 때만)
 *  - author가 없으면 다희 글로 봄 (발행 API는 늘 author: "유르미"를 넣음). 다희 글은 출처 없이도 됨, 썸네일(thumbnail)·고친 날(updated)도 읽음
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import matter from 'gray-matter';
import { renderMarkdown } from './markdown.ts';
import { AI_AUTHOR, OWNER_AUTHOR, validateNews } from './schema.ts';
import type { NewsArticle, NewsMeta } from './types.ts';

export function loadNews(root: string, { samples = process.env.NEWS_SAMPLES === '1' } = {}): NewsArticle[] {
  const dir = resolve(root, 'content/news');
  if (!existsSync(dir)) return [];
  const out: NewsArticle[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const sample = file.startsWith('_');
    if (sample && !samples) continue;
    const id = file.replace(/\.md$/, '').replace(/^_/, '');
    const { data, content } = matter(readFileSync(resolve(dir, file), 'utf8'));
    const author = typeof data.author === 'string' && data.author.trim() ? data.author.trim() : OWNER_AUTHOR;
    const check = validateNews({ ...data, body: content }, { requireSources: author === AI_AUTHOR, allowThumbnail: true });
    if (!check.ok) throw new Error(`content/news/${file}: ${check.errors.join(' / ')}`);
    const v = check.value;
    const iso = (x: unknown) => (typeof x === 'string' ? x : x instanceof Date ? x.toISOString() : undefined);
    const date = iso(data.date) ?? new Date(data.date).toISOString();
    const updated = iso(data.updated);
    out.push({
      id,
      title: v.title,
      date,
      summary: v.summary,
      tags: v.tags,
      sources: v.sources,
      author,
      ...(v.thumbnail ? { thumbnail: v.thumbnail } : {}),
      ...(updated ? { updated } : {}),
      html: renderMarkdown(v.body)
    });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export const toMeta = ({ html: _html, ...meta }: NewsArticle): NewsMeta => meta;
