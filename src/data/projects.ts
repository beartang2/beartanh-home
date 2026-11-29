// 프로젝트 목록 — 프로젝트 페이지(/projects/)와 상세 페이지(/projects/<slug>/), 홈의 '프로젝트'가 모두 여기서 나옵니다.
// 개발한 순서대로 번호(P-000…)를 매기고, 새 프로젝트는 배열 끝에 더하면 됩니다. 화면에는 최신 것부터 보입니다.
// 글(why·how)은 '~니다' 말투로 짧게. 대표 이미지는 public/projects/<slug>.png (없으면 tint 바탕 + mark)

export type ProjectStatus = 'live' | 'wip' | 'archived';
/** 분야 — 프로젝트 목록의 필터 */
export type ProjectKind = 'game' | 'web';

export interface Project {
  /** 아카이브 번호. P-000부터 순서대로 */
  id: string;
  /** 주소 /projects/<slug>/ — 한 번 정하면 바꾸지 않음 (검색에 쌓인 주소가 끊김) */
  slug: string;
  title: string;
  /** 시작 또는 공개 시점. "2026" 또는 "2026.10" */
  date: string;
  status: ProjectStatus;
  kind: ProjectKind;
  /** 목록에 한 줄 */
  tagline: string;
  /** 상세 첫 문단 · 검색 설명 */
  summary: string;
  stack: string[];
  /** 공개 주소 */
  url?: string;
  /** 대표 이미지 (public 아래 경로) */
  image?: string;
  /** 이미지가 없을 때 바탕색(밝은 색)과 가운데 그림 */
  tint: string;
  mark?: 'bear' | 'gamepad';
  why: string[];
  how: string[];
}

export const projects: Project[] = [
  {
    id: 'P-000',
    slug: 'beartanh-dev',
    kind: 'web',
    title: 'beartanh.dev',
    date: '2026.10',
    status: 'live',
    tagline: '만든 것들을 모아 두는 곳',
    summary: '지금 보고 계신 이 사이트입니다. 직접 만든 프로젝트를 모아 두고, 개발 이야기와 AI 비서 네코 유르미가 고른 소식을 올립니다.',
    stack: ['React', 'Vite', 'Cloudflare Workers'],
    url: 'https://beartanh.dev/',
    tint: '#D6E4F0',
    mark: 'bear',
    why: ['만든 것들이 여기저기 흩어져 있어서, 한 주소에서 보고 소개할 수 있는 곳이 필요했습니다.'],
    how: [
      'React와 Vite로 만들고, 빌드할 때 페이지마다 화면을 미리 그려 HTML에 넣습니다. 그래서 자바스크립트를 실행하지 않는 검색로봇도 내용을 읽을 수 있습니다.',
      '글은 저장소의 마크다운 파일입니다. 유르미가 쓴 글은 발행 API로 들어오고, Cloudflare Worker가 형식을 검사한 뒤 저장소에 올리면 사이트가 다시 배포됩니다.'
    ]
  },
  {
    id: 'P-001',
    slug: 'ganghwa-rpg',
    kind: 'game',
    title: '강화 RPG',
    date: '2026.08',
    status: 'live',
    tagline: '깨지면 처음부터, 확률 강화 웹게임',
    summary:
      '친구들 단톡방 봇으로 시작한 확률 강화 웹게임입니다. 무기를 강화하다 깨지면 처음부터 다시 하고, 파티 레이드·채굴·랭킹으로 같이 즐깁니다.',
    stack: ['Node.js', 'Supabase', 'Vercel'],
    url: 'https://ganghwa.beartanh.dev/',
    image: '/projects/ganghwa-rpg.png',
    tint: '#211B17',
    why: ['친구들 단톡방에서 돌리던 강화 봇이 생각보다 오래 사랑받아서, 웹에서도 같이 즐길 수 있게 게임으로 키웠습니다.'],
    how: [
      '무기를 강화할수록 성공 확률은 내려가고, 깨지면 처음부터 다시 시작합니다. 버튼 한 번이 주는 긴장감이 핵심입니다.',
      '혼자 하는 강화에 더해 파티 레이드, 채굴, 랭킹으로 친구들과 같이 즐길 거리를 넣었습니다. 서버는 Node.js, 데이터는 Supabase에 두고 Vercel에서 운영합니다.'
    ]
  },
  {
    id: 'P-002',
    slug: 'jjimhalkka',
    kind: 'web',
    title: '찜할까?',
    date: '2026.10',
    status: 'live',
    tagline: '해외 스팀 리뷰가 한눈에, 한국에.',
    summary:
      '스팀 인기 게임의 한국어·영어·중국어·일본어·러시아어 리뷰를 언어권별로 모아 한국어로 요약하고, 지금 살 만한지 판정합니다.',
    stack: ['Cloudflare Workers', 'Claude API', 'React', 'GitHub Actions'],
    url: 'https://jjimhalkka.beartanh.dev/',
    image: '/projects/jjimhalkka.png',
    tint: '#F5F5F7',
    why: [
      '스팀에서는 한국어 리뷰만 골라 보거나, 다른 언어 리뷰를 원문으로 읽어야 합니다. 같은 게임도 언어권마다 반응이 크게 다른데, 그걸 한눈에 보기 어려웠습니다.'
    ],
    how: [
      '매주 월요일 스팀 인기 게임 100개와 무료 게임 20개를 골라, 언어마다 최근 도움이 된 리뷰를 모읍니다. Claude가 언어권별로 좋았던 점과 아쉬운 점을 한국어로 정리하고, 문장마다 근거 리뷰 링크를 답니다.',
      '긍정률·가격·판정 같은 숫자는 AI가 아니라 스팀 수치로 코드가 계산합니다. 가격은 매일 다시 확인해 기록하고, "구매 각"부터 "이건 패스"까지 판정을 매깁니다.',
      '서버 없이 GitHub Actions가 수집과 요약을 돌리고, 결과를 정적 페이지로 만들어 Cloudflare Workers에 배포합니다.'
    ]
  }
];

/** 최신 것부터 (번호 역순) */
export const projectsNewest = [...projects].reverse();

export const findProject = (slug: string) => projects.find((p) => p.slug === slug) ?? null;

export const projectPath = (p: Pick<Project, 'slug'>) => `/projects/${p.slug}/`;

export const kindLabel: Record<ProjectKind, string> = {
  game: '게임',
  web: '웹 서비스'
};

export const statusLabel: Record<ProjectStatus, string> = {
  live: '운영 중',
  wip: '만드는 중',
  archived: '보관'
};
