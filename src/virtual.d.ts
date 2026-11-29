declare module 'virtual:news-index' {
  import type { NewsMeta } from './news/types';
  /** content/news/*.md의 글 목록 (최신순, 본문 빼고) — vite.config.ts newsIndex 플러그인 */
  const list: NewsMeta[];
  export default list;
}

declare module 'virtual:news-full' {
  import type { NewsArticle } from './news/types';
  /** 미리보기 빌드(--mode preview)에서만 본문까지 든 글 전부. 다른 빌드에서는 빈 배열 */
  const list: NewsArticle[];
  export default list;
}
