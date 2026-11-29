// 홈의 '쓰는 기술' — 분야별 탭과 로고 바가 여기서 나옵니다.
// 로고는 ./icons.ts. 새 기술은 해당 분야 items에 { name, icon } 한 줄을 더하면 됩니다.
// 넣는 기준: 누가 물어보면 설명할 수 있는 것만 (직접 써 본 적 없는 Rust, 기초만 하다 멈춘 Swift는 넣지 않음)
//  - 배웠지만 지금은 안 쓰는 것(학교 수업 등)은 basic: true → 분야 안에서 맨 뒤, 홈 로고 바에는 안 나옴
//    (탭에서는 똑같이 보임. '기초' 표시·흐린 로고는 써 봤다가 뺌, 2026-11-30)
import type { GlyphKey } from './icons';

export interface StackItem {
  name: string;
  icon: GlyphKey;
  /** 배웠지만 지금은 안 쓰는 것 (학교 수업 등) — 분야 안에서 맨 뒤에 둠 */
  basic?: true;
}

export interface StackGroup {
  key: 'game' | 'langs' | 'front' | 'back' | 'db' | 'ai' | 'tools';
  title: string;
  items: StackItem[];
}

export const stackGroups: StackGroup[] = [
  {
    key: 'game',
    title: 'Game',
    items: [
      { name: 'Unity', icon: 'unity' },
      { name: 'Blender', icon: 'blender' },
      { name: 'Procreate', icon: 'brush' },
      { name: 'Nomad Sculpt', icon: 'box' }
    ]
  },
  {
    key: 'langs',
    title: 'Languages',
    items: [
      { name: 'C#', icon: 'csharp' },
      { name: 'TypeScript', icon: 'typescript' },
      { name: 'JavaScript', icon: 'javascript' },
      { name: 'Python', icon: 'python' },
      { name: 'Java', icon: 'java', basic: true },
      { name: 'C', icon: 'c', basic: true }
    ]
  },
  {
    key: 'front',
    title: 'Frontend',
    items: [
      { name: 'React', icon: 'react' },
      { name: 'Vite', icon: 'vite' },
      { name: 'Flutter', icon: 'flutter' }
    ]
  },
  {
    key: 'back',
    title: 'Backend',
    items: [
      { name: 'Node.js', icon: 'node' },
      { name: 'Cloudflare Workers', icon: 'workers' },
      { name: 'Docker', icon: 'docker' },
      { name: 'Linux', icon: 'linux' }
    ]
  },
  {
    key: 'db',
    title: 'DB',
    items: [
      { name: 'SQL Server', icon: 'sqlserver' },
      { name: 'Supabase', icon: 'supabase' },
      { name: 'MySQL', icon: 'mysql', basic: true },
      { name: 'SQLite', icon: 'sqlite', basic: true }
    ]
  },
  {
    key: 'ai',
    title: 'AI',
    items: [
      { name: 'Claude API', icon: 'claude' },
      { name: 'Ollama', icon: 'ollama' },
      { name: 'llama.cpp', icon: 'cpu' },
      { name: 'vLLM', icon: 'vllm' }
    ]
  },
  {
    key: 'tools',
    title: 'Tools',
    items: [
      { name: 'VS Code', icon: 'vscode' },
      { name: 'Visual Studio', icon: 'visualstudio' },
      { name: 'Claude Code', icon: 'claude' },
      { name: 'Git', icon: 'git' },
      { name: 'GitHub', icon: 'github' },
      { name: 'GitHub Actions', icon: 'githubactions' },
      { name: 'Postman', icon: 'postman' },
      { name: 'DBeaver', icon: 'dbeaver' },
      { name: 'Eclipse', icon: 'eclipse', basic: true }
    ]
  }
];

/** 홈 로고 바 — 지금 쓰는 것만 */
export const stackAll: StackItem[] = stackGroups.flatMap((g) => g.items.filter((it) => !it.basic));
