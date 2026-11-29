// 홈의 '쓰는 기술' — 분야별 탭과 로고 바가 여기서 나옵니다.
// 로고는 ./icons.ts. 새 기술은 해당 분야 items에 { name, icon } 한 줄을 더하면 됩니다.
import type { GlyphKey } from './icons';

export interface StackItem {
  name: string;
  icon: GlyphKey;
}

export interface StackGroup {
  key: 'game' | 'front' | 'back' | 'db' | 'ai' | 'tools';
  title: string;
  items: StackItem[];
}

export const stackGroups: StackGroup[] = [
  {
    key: 'game',
    title: 'Game',
    items: [
      { name: 'Unity', icon: 'unity' },
      { name: 'C#', icon: 'csharp' }
    ]
  },
  {
    key: 'front',
    title: 'Frontend',
    items: [
      { name: 'TypeScript', icon: 'typescript' },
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
      { name: 'Supabase', icon: 'supabase' },
      { name: 'SQL Server', icon: 'sqlserver' }
    ]
  },
  {
    key: 'ai',
    title: 'AI',
    items: [
      { name: 'Claude API', icon: 'claude' },
      { name: 'Python', icon: 'python' },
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
      { name: 'Eclipse', icon: 'eclipse' },
      { name: 'Claude Code', icon: 'claude' },
      { name: 'Git', icon: 'git' },
      { name: 'GitHub', icon: 'github' },
      { name: 'GitHub Desktop', icon: 'github' },
      { name: 'GitHub Actions', icon: 'githubactions' },
      { name: 'Postman', icon: 'postman' },
      { name: 'DBeaver', icon: 'dbeaver' },
      { name: 'Attu', icon: 'database' },
      { name: 'Termius', icon: 'termius' },
      { name: 'Blender', icon: 'blender' },
      { name: 'Procreate', icon: 'brush' },
      { name: 'Nomad Sculpt', icon: 'box' }
    ]
  }
];

export const stackAll: StackItem[] = stackGroups.flatMap((g) => g.items);
