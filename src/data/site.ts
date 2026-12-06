// 사이트 공통 값 — 주소·연락처·글쓴이 이름

export const SITE_URL = 'https://beartanh.dev';
export const GITHUB_URL = 'https://github.com/beartang2';

/** 공개 연락 메일. 비워 두면 메일 링크를 숨기고 GitHub만 보여 줍니다 */
export const CONTACT_EMAIL = 'dhkim@beartanh.dev';

export { AI_AUTHOR } from '../news/schema';

/**
 * 개인정보 처리방침 시행일 (src/pages/Privacy.tsx). 처리하는 개인정보·위탁 업체·광고를 바꾸면 방침 글과 함께 고치고,
 * 지금 방침을 PRIVACY_PREVIOUS에 옮겨 계속 볼 수 있게 둡니다 (작성지침: 이전 방침 열람 가능해야 함)
 */
export const PRIVACY_EFFECTIVE = '2026-12-06';
export const PRIVACY_PREVIOUS = [
  { id: '2026-11-29', from: '2026-11-29', to: '2026-12-05' },
  { id: '2026-10-25', from: '2026-10-25', to: '2026-11-28' }
] as const;

/** 하위 서비스 찜할까?의 개인정보 처리방침 (광고는 거기에만 있음) */
export const JJIM_PRIVACY_URL = 'https://jjimhalkka.beartanh.dev/privacy/';

/** public/ 아래 파일 주소. 미리보기(아티팩트 한 묶음)에서는 상대 주소로 바뀝니다 */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
