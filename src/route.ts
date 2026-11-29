/**
 * 페이지 구분 (라우터 라이브러리 없이 주소로): 홈 / 프로젝트 / 프로젝트 상세 / 글 / 글 하나 / 소개
 * 페이지마다 빌드 때 따로 미리 그린 HTML 파일이 있어서(scripts/prerender.mjs), 링크는 진짜 페이지 이동입니다
 * 글은 화면 이름만 '글'이고 주소는 /news/ 그대로 둡니다 (네코 발행 API·목록 JSON 주소와 맞춤)
 */
export type Route =
  | { kind: 'home' }
  | { kind: 'projects' }
  | { kind: 'project'; slug: string }
  | { kind: 'news' }
  | { kind: 'article'; id: string }
  | { kind: 'about' };

export function parseRoute(path: string): Route {
  const p = path.replace(/\/index\.html$/, '/');
  if (/^\/projects\/?$/.test(p)) return { kind: 'projects' };
  const pr = /^\/projects\/([a-z0-9-]+)\/?$/.exec(p);
  if (pr) return { kind: 'project', slug: pr[1]! };
  if (/^\/news\/?$/.test(p)) return { kind: 'news' };
  const nw = /^\/news\/([a-z0-9-]+)\/?$/.exec(p);
  if (nw) return { kind: 'article', id: nw[1]! };
  if (/^\/about\/?$/.test(p)) return { kind: 'about' };
  return { kind: 'home' };
}

export type NavKey = 'home' | 'projects' | 'news' | 'about';

/** 메뉴에서 어느 칸이 켜질지 */
export const navOf = (r: Route): NavKey =>
  r.kind === 'project' || r.kind === 'projects' ? 'projects' : r.kind === 'news' || r.kind === 'article' ? 'news' : r.kind === 'about' ? 'about' : 'home';

export { SITE_URL } from './data/site';
