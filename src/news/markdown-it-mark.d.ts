// markdown-it-mark 4.0.0은 타입 파일이 없음 → ==형광펜== 플러그인 하나만 선언
declare module 'markdown-it-mark' {
  import type { PluginSimple } from 'markdown-it';
  const mark: PluginSimple;
  export default mark;
}
