/**
 * 페이지 구분 (라우터 라이브러리 없이 주소로): 홈 / 프로젝트 / 프로젝트 상세 / 글 / 글 하나 / 소개 / 개인정보 처리방침(지금·이전) / 글쓰기(다희 전용) / 없는 페이지
 * 페이지마다 빌드 때 따로 미리 그린 HTML 파일이 있어서(scripts/prerender.mjs), 링크는 진짜 페이지 이동입니다
 * 글은 화면 이름만 '글'이고 주소는 /news/ 그대로 둡니다 (네코 발행 API·목록 JSON 주소와 맞춤)
 */
export type Route =
  | { kind: 'home' }
  | { kind: 'projects' }
  | { kind: 'project'; slug: string }
  | { kind: 'news' }
  | { kind: 'article'; id: string }
  | { kind: 'about' }
  | { kind: 'privacy' }
  | { kind: 'privacy-old'; id: string }
  | { kind: 'write' }
  | { kind: 'den' } // 곰돌이 굴: 글쓰기 로그인 입구 (곰돌이 로고 2초 길게 누르기, src/pages/Den.tsx)
  | { kind: 'notfound' };

export function parseRoute(path: string): Route {
  const p = path.replace(/[?#].*$/, '').replace(/\/index\.html$/, '/'); // ?edit=… 같은 덧붙임은 페이지 구분에 안 씀
  if (/^\/projects\/?$/.test(p)) return { kind: 'projects' };
  const pr = /^\/projects\/([a-z0-9-]+)\/?$/.exec(p);
  if (pr) return { kind: 'project', slug: pr[1]! };
  if (/^\/news\/?$/.test(p)) return { kind: 'news' };
  const nw = /^\/news\/([a-z0-9-]+)\/?$/.exec(p);
  if (nw) return { kind: 'article', id: nw[1]! };
  if (/^\/about\/?$/.test(p)) return { kind: 'about' };
  if (/^\/privacy\/?$/.test(p)) return { kind: 'privacy' };
  const pv = /^\/privacy\/(\d{4}-\d{2}-\d{2})\/?$/.exec(p);
  if (pv) return { kind: 'privacy-old', id: pv[1]! };
  if (/^\/write\/?$/.test(p)) return { kind: 'write' };
  if (/^\/den\/?$/.test(p)) return { kind: 'den' };
  if (p === '/' || p === '') return { kind: 'home' };
  // 그 밖의 주소는 없는 페이지 (배포본에선 Cloudflare가 404.html을 줌, 404.html의 #root에 data-route="notfound")
  return { kind: 'notfound' };
}

export type NavKey = 'home' | 'projects' | 'news' | 'about';

/** 메뉴에서 어느 칸이 켜질지 (개인정보 처리방침·없는 페이지는 없음) */
export const navOf = (r: Route): NavKey | null =>
  r.kind === 'project' || r.kind === 'projects'
    ? 'projects'
    : r.kind === 'news' || r.kind === 'article'
      ? 'news'
      : r.kind === 'about'
        ? 'about'
        : r.kind === 'home'
          ? 'home'
          : null;

export { SITE_URL } from './data/site';
