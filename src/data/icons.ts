// 기술 로고 모음 — 홈의 로고 바와 '쓰는 기술' 탭이 여기서 그림을 가져갑니다.
//  - 대부분 simple-icons (CC0, 각 회사 상표 — 기술 이름을 보여 주는 용도로만)
//  - simple-icons에 없는 C#·Java·SQL Server·VS Code·Visual Studio와 파란 육각형 C는 Devicon (./devicons.ts, MIT)
//  - 공식 로고가 없는 도구(llama.cpp·Procreate·Nomad Sculpt)는 Lucide 선 아이콘 (ISC)
import {
  siBlender,
  siClaude,
  siCloudflareworkers,
  siDbeaver,
  siDocker,
  siEclipseide,
  siFlutter,
  siGit,
  siGithub,
  siGithubactions,
  siJavascript,
  siLinux,
  siMysql,
  siNodedotjs,
  siOllama,
  siPostman,
  siPython,
  siReact,
  siSqlite,
  siSupabase,
  siTypescript,
  siUnity,
  siVite,
  siVllm,
  type SimpleIcon
} from 'simple-icons';
import { devicons } from './devicons';

export interface Glyph {
  viewBox: string;
  paths: readonly string[];
  /** fill: 면으로 채움(로고) · stroke: 선 아이콘(Lucide) */
  kind: 'fill' | 'stroke';
  evenOdd?: boolean;
  /** 밝은 바탕에서 쓰는 로고 색 */
  color: string;
}

/** 밝은 바탕에서 안 보이는 흰색 로고나 너무 옅은 색은 바꿔 씀 */
const TUNE: Record<string, string> = {
  FFFFFF: '#222222',
  '000000': '#1F2A36',
  '61DAFB': '#149ECA',
  FCC624: '#C99A00',
  '3FCF8E': '#2FB67C',
  F7DF1E: '#D9BC00'
};

const si = (icon: SimpleIcon): Glyph => ({
  viewBox: '0 0 24 24',
  paths: [icon.path],
  kind: 'fill',
  color: TUNE[icon.hex.toUpperCase()] ?? `#${icon.hex}`
});

const lucide = (paths: string[]): Glyph => ({ viewBox: '0 0 24 24', paths, kind: 'stroke', color: '#3B4754' });

export const glyphs = {
  unity: si(siUnity),
  csharp: { ...devicons.csharp, kind: 'fill' },
  c: { ...devicons.c, kind: 'fill' },
  java: { ...devicons.java, kind: 'fill' },
  javascript: si(siJavascript),
  typescript: si(siTypescript),
  react: si(siReact),
  vite: si(siVite),
  flutter: si(siFlutter),
  node: si(siNodedotjs),
  workers: si(siCloudflareworkers),
  docker: si(siDocker),
  linux: si(siLinux),
  supabase: si(siSupabase),
  sqlserver: { ...devicons.sqlserver, kind: 'fill' },
  mysql: si(siMysql),
  sqlite: si(siSqlite),
  claude: si(siClaude),
  python: si(siPython),
  ollama: si(siOllama),
  vllm: si(siVllm),
  vscode: { ...devicons.vscode, kind: 'fill' },
  visualstudio: { ...devicons.visualstudio, kind: 'fill' },
  eclipse: si(siEclipseide),
  git: si(siGit),
  github: si(siGithub),
  githubactions: si(siGithubactions),
  postman: si(siPostman),
  dbeaver: si(siDbeaver),
  blender: si(siBlender),
  // Lucide: cpu (llama.cpp — C/C++로 CPU·GPU에서 모델을 돌림)
  cpu: lucide([
    'M12 20v2M12 2v2M17 20v2M17 2v2M2 12h2M2 17h2M2 7h2M20 12h2M20 17h2M20 7h2M7 20v2M7 2v2',
    'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    'M9 8h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z'
  ]),
  // Lucide: brush (Procreate)
  brush: lucide([
    'm11 10 3 3',
    'M6.5 21A3.5 3.5 0 1 0 3 17.5a2.62 2.62 0 0 1-.708 1.792A1 1 0 0 0 3 21z',
    'M9.969 17.031 21.378 5.624a1 1 0 0 0-3.002-3.002L6.967 14.031'
  ]),
  // Lucide: box (Nomad Sculpt — 3D 조형)
  box: lucide([
    'M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z',
    'm3.3 7 8.7 5 8.7-5',
    'M12 22V12'
  ])
} satisfies Record<string, Glyph>;

export type GlyphKey = keyof typeof glyphs;
