// 사이트 공통 값 — 주소·연락처·글쓴이 이름

export const SITE_URL = 'https://beartanh.dev';
export const GITHUB_URL = 'https://github.com/beartang2';

/** 공개 연락 메일. 비워 두면 메일 링크를 숨기고 GitHub만 보여 줍니다 */
export const CONTACT_EMAIL = '';

export { AI_AUTHOR } from '../news/schema';

/** public/ 아래 파일 주소. 미리보기(아티팩트 한 묶음)에서는 상대 주소로 바뀝니다 */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
