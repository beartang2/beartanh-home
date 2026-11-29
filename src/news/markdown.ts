/**
 * 글 본문 마크다운 → HTML. 빌드(src/news/load.ts)와 글쓰기 페이지 미리보기(src/pages/Write.tsx)가 같은 규칙을 씀
 *  - HTML 태그를 끈 채로(html: false) 바꿈 → 글에 스크립트가 섞여도 글자로만 보임
 *  - 링크는 https만, 새 탭 + nofollow, 이미지는 넣지 않음(글자로), 제목은 한 단계 낮춤(#은 h2)
 * 브라우저·Node 둘 다에서 돌도록 Node 모듈을 쓰지 않음
 */
import MarkdownIt from 'markdown-it';
import { isHttpsUrl } from './schema';

const md = new MarkdownIt({ html: false, linkify: true, typographer: false });
md.validateLink = (url: string) => isHttpsUrl(url);
md.renderer.rules.image = (tokens, idx) => md.utils.escapeHtml(tokens[idx]!.content);
md.renderer.rules.heading_open = (tokens, idx) => {
  const level = Math.min(6, Number(tokens[idx]!.tag.slice(1)) + 1);
  tokens[idx]!.tag = `h${level}`;
  const close = tokens.slice(idx).find((t) => t.type === 'heading_close');
  if (close) close.tag = `h${level}`;
  return `<h${level}>`;
};
const defaultLink = md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx]!.attrSet('target', '_blank');
  tokens[idx]!.attrSet('rel', 'nofollow noopener noreferrer');
  return defaultLink(tokens, idx, options, env, self);
};

export const renderMarkdown = (body: string) => md.render(body);
