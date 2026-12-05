import type { NewsSource } from './schema';

/** 목록·홈에 쓰는 글 정보 (본문 빼고). 화면 번들에 들어감 (virtual:news-index) */
export interface NewsMeta {
  /** 주소 /news/<id>/ = 파일 이름 */
  id: string;
  title: string;
  /** 발행 시각 ISO */
  date: string;
  summary: string;
  tags: string[];
  sources: NewsSource[];
  author: string;
  /** 썸네일 (/news-images/…), 다희 글만 */
  thumbnail?: string;
  /** 고친 시각 ISO (글쓰기 페이지에서 고쳤을 때) */
  updated?: string;
}

/** 글 페이지용: 본문 HTML 포함 (빌드 때 마크다운 → HTML, 페이지 HTML에만 넣음) */
export interface NewsArticle extends NewsMeta {
  html: string;
}

export const newsPath = (n: Pick<NewsMeta, 'id'>) => `/news/${n.id}/`;

/** ISO → 한국 시간으로 옮긴 "2026-11-24T10:00:00.000Z" 모양. 브라우저 시간대를 쓰지 않아 서버·브라우저가 같은 값 */
const kst = (iso: string) => new Date(Date.parse(iso) + 9 * 3_600_000).toISOString();

/** "2026-11-24T10:00:00+09:00" → "2026년 11월 24일" (한국 시간) */
export function newsDateLabel(iso: string): string {
  const d = kst(iso);
  return `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`;
}

/** "2026-12-05T13:19:12.328Z" → "2026년 12월 5일 22:19" (한국 시간, 24시간제). 시각 없이 날짜만 적힌 값("2026-11-24")은 날짜만 */
export function newsDateTimeLabel(iso: string): string {
  if (!iso.includes('T')) return newsDateLabel(iso);
  return `${newsDateLabel(iso)} ${kst(iso).slice(11, 16)}`;
}
