/**
 * 글 본문 마크다운 → HTML. 빌드(src/news/load.ts)와 글쓰기 페이지 미리보기(src/pages/Write.tsx)가 같은 규칙을 씀
 *  - HTML 태그를 끈 채로(html: false) 바꿈 → 글에 스크립트가 섞여도 글자로만 보임
 *  - 링크는 https만(+ 직접 올린 본문 그림 주소), 새 탭 + nofollow, 제목은 한 단계 낮춤(#은 h2)
 *  - GFM 표(| a | b |)는 markdown-it 기본 설정으로 <table>이 됨. 네코 앱 표 모양에 맞춰(2026-11-30)
 *    표는 <div class="table-wrap">로 감싸고(좁은 화면에선 표만 옆으로 밂), 칸 내용은 <div class="cell">로 감쌈
 *    (표 칸에 직접 건 max-width는 브라우저마다 잘 안 먹어서, 칸 폭 8~20자는 안쪽 div에 검) — 모양은 styles.css .prose 표
 *
 * 글 꾸미기 (2026-12-04) — 쓰는 법은 docs/write.md
 *  - 코드 블록 ```언어 → 색 입힘(highlight.js) + 머리 줄(언어 이름·복사 버튼). 복사는 src/news/prose.ts가 받음
 *  - 알림 상자 > [!NOTE] / [!TIP] / [!IMPORTANT] / [!WARNING] / [!CAUTION] (GitHub 문법). 같은 줄 뒤 글은 제목
 *  - 그림 ![설명](/news-images/img-….webp) — 직접 올린 그림만 (주소 규칙은 schema.ts LIMITS.bodyImage)
 *    문단에 그림만 있으면 <figure> + 설명을 캡션으로, ("…" 제목을 주면 제목이 캡션). 파일 이름의 -가로x세로로 자리를 미리 잡음
 *  - 각주 [^1] … [^1]: 설명 (markdown-it-footnote), 형광펜 ==강조== (markdown-it-mark), 키 [[Ctrl]] [[Ctrl+C]] → <kbd>
 *  - 구분선 --- 은 가운데 점 세 개 (CSS)
 *  - 글자색·크기 (2026-12-04): {핵심}…{/} {긍정}…{/} {경고}…{/} · {작게}…{/} {크게}…{/} {아주크게}…{/} — 정해 둔 것만(STYLES),
 *    다크 모드 색도 정해 둠. 겹쳐 쓸 수 있음 {크게}{핵심}…{/}{/}. 안쪽의 **굵게** 같은 꾸미기도 됨
 *  - 위·아래 첨자 (2026-12-04): x^2^ · H~2~O — 띄어쓰기 없이 20자까지. 아래 첨자는 한글이 없고 '1~2'처럼 숫자 범위가 아닐 때만
 *    (한국어의 물결표 '1~2분', '좋아요~'와 헷갈리지 않게)
 * 브라우저·Node 둘 다에서 돌도록 Node 모듈을 쓰지 않음
 */
import MarkdownIt, { type Token, type StateCore, type StateInline } from 'markdown-it';
import footnote from 'markdown-it-footnote';
import mark from 'markdown-it-mark';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import css from 'highlight.js/lib/languages/css';
import diff from 'highlight.js/lib/languages/diff';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import go from 'highlight.js/lib/languages/go';
import ini from 'highlight.js/lib/languages/ini';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import kotlin from 'highlight.js/lib/languages/kotlin';
import markdown from 'highlight.js/lib/languages/markdown';
import nginx from 'highlight.js/lib/languages/nginx';
import php from 'highlight.js/lib/languages/php';
import plaintext from 'highlight.js/lib/languages/plaintext';
import powershell from 'highlight.js/lib/languages/powershell';
import python from 'highlight.js/lib/languages/python';
import rust from 'highlight.js/lib/languages/rust';
import shell from 'highlight.js/lib/languages/shell';
import sql from 'highlight.js/lib/languages/sql';
import swift from 'highlight.js/lib/languages/swift';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';
import { svgIcon, type IconKey } from './icons.ts';
import { isHttpsUrl, LIMITS } from './schema.ts';

// ── 코드 색 ─────────────────────────────────────────────
// 전부 넣으면 무거워서(글쓰기 페이지가 내려받음) 글에 나올 만한 언어만. 별칭(js·ts·cs·sh·html·yml…)은 각 언어가 함께 등록함
const LANGS = { bash, c, cpp, csharp, css, diff, dockerfile, go, ini, java, javascript, json, kotlin, markdown, nginx, php, plaintext, powershell, python, rust, shell, sql, swift, typescript, xml, yaml };
for (const [name, def] of Object.entries(LANGS)) hljs.registerLanguage(name, def);

/** 머리 줄에 보일 이름 (highlight.js 이름은 'HTML, XML'처럼 길거나 낯선 게 있어서) */
const LABELS: Record<string, string> = {
  js: 'JavaScript', javascript: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', jsx: 'JSX',
  ts: 'TypeScript', typescript: 'TypeScript', tsx: 'TSX', mts: 'TypeScript',
  cs: 'C#', csharp: 'C#', 'c#': 'C#', c: 'C', h: 'C', cpp: 'C++', 'c++': 'C++', cc: 'C++', hpp: 'C++',
  java: 'Java', kotlin: 'Kotlin', kt: 'Kotlin', swift: 'Swift', go: 'Go', golang: 'Go', rust: 'Rust', rs: 'Rust', php: 'PHP',
  py: 'Python', python: 'Python', sql: 'SQL',
  sh: 'Shell', bash: 'Bash', zsh: 'Shell', shell: 'Shell', console: 'Shell', powershell: 'PowerShell', ps1: 'PowerShell', ps: 'PowerShell',
  html: 'HTML', xml: 'XML', svg: 'SVG', css: 'CSS', json: 'JSON', yaml: 'YAML', yml: 'YAML', toml: 'TOML', ini: 'INI',
  md: 'Markdown', markdown: 'Markdown', diff: 'Diff', patch: 'Diff', dockerfile: 'Dockerfile', docker: 'Dockerfile', nginx: 'Nginx',
  text: 'Text', txt: 'Text', plaintext: 'Text'
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function codeBlock(code: string, info: string) {
  const lang = (info.trim().split(/\s+/)[0] ?? '').toLowerCase().slice(0, 24);
  const def = lang ? hljs.getLanguage(lang) : undefined;
  let body = esc(code);
  if (def && lang !== 'text' && lang !== 'txt' && lang !== 'plaintext') {
    try {
      body = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value; // 글자는 highlight.js가 이스케이프함
    } catch {
      /* 색 없이 */
    }
  }
  const label = LABELS[lang] ?? def?.name ?? (lang || 'Code');
  const cls = def ? ` language-${lang.replace(/[^a-z0-9+#-]/g, '')}` : '';
  return (
    `<div class="code"><div class="code-head"><span class="code-lang">${esc(label)}</span>` +
    `<button type="button" class="code-copy" aria-label="코드 복사">${svgIcon('copy', 'ico ico-copy')}${svgIcon('check', 'ico ico-done')}<span class="code-copy-text">복사</span></button></div>` +
    `<pre tabindex="0"><code class="hljs${cls}">${body.replace(/\n$/, '')}</code></pre></div>\n`
  );
}

// ── 알림 상자 ───────────────────────────────────────────
const CALLOUTS: Record<string, { label: string; icon: IconKey }> = {
  note: { label: '참고', icon: 'info' },
  tip: { label: '팁', icon: 'lightbulb' },
  important: { label: '중요', icon: 'messageWarning' },
  warning: { label: '주의', icon: 'triangleAlert' },
  caution: { label: '위험', icon: 'octagonAlert' }
};

/**
 * > [!NOTE] 로 시작하는 인용 → 알림 상자. 인라인 해석이 끝난 뒤(text_join 다음) 토큰을 고침:
 * 인용 여닫는 토큰 이름을 callout_open/close로 바꾸고, 첫 문단 맨 앞의 [!NOTE]를 지움 (같은 줄에 남은 글은 제목으로)
 */
function callouts(state: StateCore) {
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    const open = tokens[i]!;
    if (open.type !== 'blockquote_open') continue;
    const para = tokens[i + 1];
    const inline = tokens[i + 2];
    const first = inline?.children?.[0];
    if (para?.type !== 'paragraph_open' || inline?.type !== 'inline' || first?.type !== 'text') continue;
    const m = /^\[!(note|tip|important|warning|caution)\][ \t]*/i.exec(first.content);
    if (!m) continue;
    const close = tokens.slice(i + 1).find((t) => t.type === 'blockquote_close' && t.level === open.level);
    if (!close) continue;
    open.type = 'callout_open';
    close.type = 'callout_close';
    const meta: { kind: string; title: Token[] | null } = { kind: m[1]!.toLowerCase(), title: null };
    open.meta = meta;
    // 첫 줄(첫 줄바꿈 전까지)에 남은 글 = 제목
    const children = inline.children!;
    first.content = first.content.slice(m[0].length);
    const br = children.findIndex((t) => t.type === 'softbreak' || t.type === 'hardbreak');
    const titleTokens = (br < 0 ? children : children.slice(0, br)).filter((t) => !(t.type === 'text' && !t.content));
    meta.title = titleTokens.length ? titleTokens : null;
    inline.children = br < 0 ? [] : children.slice(br + 1);
    if (!inline.children.length) {
      // 첫 문단이 표시뿐이면 문단째 숨김
      para.hidden = true;
      const pclose = tokens[i + 3];
      if (pclose?.type === 'paragraph_close') pclose.hidden = true;
    }
  }
}

// ── 그림 ────────────────────────────────────────────────
/** 그림만 있는 문단 → 문단을 숨기고 그림마다 <figure>로 (그림 사이 줄바꿈도 뺌) */
function figures(state: StateCore) {
  const tokens = state.tokens;
  for (let i = 0; i + 2 < tokens.length; i++) {
    const [open, inline, close] = [tokens[i]!, tokens[i + 1]!, tokens[i + 2]!];
    if (open.type !== 'paragraph_open' || inline.type !== 'inline' || close.type !== 'paragraph_close') continue;
    const kids = inline.children ?? [];
    const only = kids.every(
      (t) => (t.type === 'image' && LIMITS.bodyImage.test(String(t.attrGet('src') ?? ''))) || t.type === 'softbreak' || (t.type === 'text' && !t.content.trim())
    );
    if (!only || !kids.some((t) => t.type === 'image')) continue;
    open.hidden = close.hidden = true;
    inline.children = kids.filter((t) => t.type === 'image');
    for (const img of inline.children) img.meta = { ...(img.meta ?? {}), figure: true };
  }
}

// ── 키 [[Ctrl]] ─────────────────────────────────────────
/** [[키]] → <kbd>. [[Ctrl+C]]처럼 +로 이으면 키마다 따로 (링크 규칙보다 먼저) */
function kbd(state: StateInline, silent: boolean) {
  const { src, pos } = state;
  if (src.charCodeAt(pos) !== 0x5b || src.charCodeAt(pos + 1) !== 0x5b) return false;
  const end = src.indexOf(']]', pos + 2);
  if (end < 0) return false;
  const inner = src.slice(pos + 2, end);
  if (!inner.trim() || inner.length > 40 || /[[\]\n]/.test(inner)) return false;
  if (!silent) state.push('kbd', 'kbd', 0).content = inner.trim();
  state.pos = end + 2;
  return true;
}

// ── 글자색·크기 {핵심}…{/} ──────────────────────────────
/** 쓸 수 있는 이름 → class (영어 이름도 받음). 색은 styles.css의 --tc-*, 크기는 .ts--* */
const STYLES: Record<string, string> = {
  핵심: 'tc tc--key', key: 'tc tc--key',
  긍정: 'tc tc--good', good: 'tc tc--good',
  경고: 'tc tc--bad', bad: 'tc tc--bad',
  작게: 'ts ts--sm', small: 'ts ts--sm',
  크게: 'ts ts--lg', large: 'ts ts--lg',
  아주크게: 'ts ts--xl', xlarge: 'ts ts--xl'
};
const STYLE_OPEN = new RegExp(`^\\{(${Object.keys(STYLES).join('|')})\\}`);
const STYLE_CLOSE = '{/}';

/** {이름} 다음부터 짝이 맞는 {/}의 위치 (안에 또 {이름}이 있으면 그만큼 건너뜀), 없으면 -1 */
function styleEnd(src: string, from: number, max: number) {
  let depth = 0;
  for (let i = from; i < max; i++) {
    if (src.charCodeAt(i) !== 0x7b) continue;
    if (src.startsWith(STYLE_CLOSE, i)) {
      if (depth === 0) return i;
      depth--;
      i += 2;
    } else {
      const m = STYLE_OPEN.exec(src.slice(i, i + 8));
      if (m) {
        depth++;
        i += m[0].length - 1;
      }
    }
  }
  return -1;
}

function styleSpan(state: StateInline, silent: boolean) {
  const { src, pos, posMax } = state;
  if (src.charCodeAt(pos) !== 0x7b) return false;
  const m = STYLE_OPEN.exec(src.slice(pos, pos + 8));
  if (!m) return false;
  const start = pos + m[0].length;
  const end = styleEnd(src, start, posMax);
  if (end <= start) return false;
  if (!silent) {
    // 링크 글자처럼 안쪽을 다시 인라인으로 해석 (push가 꾸미기 짝 맞춤 범위를 나눠 줌)
    state.push('style_open', 'span', 1).attrSet('class', STYLES[m[1]!]!);
    state.pos = start;
    state.posMax = end;
    state.md.inline.tokenize(state);
    state.posMax = posMax;
    state.push('style_close', 'span', -1);
  }
  state.pos = end + STYLE_CLOSE.length;
  return true;
}

// ── 위·아래 첨자 x^2^ H~2~O ─────────────────────────────
function script(marker: '^' | '~', tag: 'sup' | 'sub') {
  const code = marker.charCodeAt(0);
  return (state: StateInline, silent: boolean) => {
    const { src, pos, posMax } = state;
    if (src.charCodeAt(pos) !== code) return false;
    if (marker === '~' && (src.charCodeAt(pos + 1) === code || src.charCodeAt(pos - 1) === code)) return false; // ~~취소선~~
    const end = src.indexOf(marker, pos + 1);
    if (end < 0 || end > posMax || end === pos + 1 || end - pos - 1 > 20) return false;
    const inner = src.slice(pos + 1, end);
    if (/\s/.test(inner)) return false;
    if (marker === '~') {
      if (src.charCodeAt(end + 1) === code) return false; // 다음이 ~~면 취소선 쪽
      if (/[\u3131-\u318e\uac00-\ud7a3]/.test(inner)) return false; // 한글이 있으면 물결표로 봄 ('1~2분', '좋아요~')
      if (/\d/.test(src[pos - 1] ?? '') && /^\d/.test(inner)) return false; // 숫자 범위 '10~20'
    }
    if (!silent) state.push(tag, tag, 0).content = inner;
    state.pos = end + 1;
    return true;
  };
}

// ── 조립 ────────────────────────────────────────────────
const md = new MarkdownIt({ html: false, linkify: true, typographer: false });
md.use(footnote).use(mark);
md.validateLink = (url: string) => isHttpsUrl(url) || LIMITS.bodyImage.test(url);
md.core.ruler.push('callouts', callouts);
md.core.ruler.push('figures', figures);
md.inline.ruler.before('link', 'kbd', kbd);
md.inline.ruler.before('emphasis', 'style_span', styleSpan);
md.inline.ruler.before('strikethrough', 'sub', script('~', 'sub'));
md.inline.ruler.before('emphasis', 'sup', script('^', 'sup'));

const rules = md.renderer.rules;

rules.heading_open = (tokens, idx) => {
  const level = Math.min(6, Number(tokens[idx]!.tag.slice(1)) + 1);
  tokens[idx]!.tag = `h${level}`;
  const close = tokens.slice(idx).find((t) => t.type === 'heading_close');
  if (close) close.tag = `h${level}`;
  return `<h${level}>`;
};
const defaultLink = rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx]!.attrSet('target', '_blank');
  tokens[idx]!.attrSet('rel', 'nofollow noopener noreferrer');
  return defaultLink(tokens, idx, options, env, self);
};

rules.table_open = () => '<div class="table-wrap"><table>\n';
rules.table_close = () => '</table></div>\n';
for (const cell of ['th', 'td'] as const) {
  rules[`${cell}_open`] = (tokens, idx, options, _env, self) => `${self.renderToken(tokens, idx, options)}<div class="cell">`;
  rules[`${cell}_close`] = () => `</div></${cell}>\n`;
}

rules.fence = (tokens, idx) => codeBlock(tokens[idx]!.content, tokens[idx]!.info);
rules.code_block = (tokens, idx) => codeBlock(tokens[idx]!.content, '');

rules.callout_open = (tokens, idx, options, env, self) => {
  const meta = tokens[idx]!.meta as { kind: string; title: Token[] | null };
  const kind = CALLOUTS[meta.kind]!;
  const title = meta.title ? self.renderInline(meta.title, options, env) : kind.label;
  return `<aside class="callout callout--${meta.kind}" role="note"><p class="callout-title">${svgIcon(kind.icon)}<span>${title}</span></p>\n`;
};
rules.callout_close = () => '</aside>\n';

/** 렌더 옵션 — 미리보기 빌드는 주소가 ./로 시작해야 해서 그림 주소 앞부분을 바꿀 수 있게 */
export interface RenderEnv {
  /** 본문 그림 주소 앞부분 (기본 '/') */
  imageBase?: string;
  /** 글쓰기 미리보기: 아직 안 올린 그림 → data: 주소 */
  pendingImages?: Record<string, string>;
}

rules.image = (tokens, idx, options, env, self) => {
  const t = tokens[idx]!;
  const e = (env ?? {}) as RenderEnv;
  const src = String(t.attrGet('src') ?? '');
  const alt = self.renderInlineAsText(t.children ?? [], options, env).trim();
  if (!LIMITS.bodyImage.test(src)) return esc(alt); // 직접 올린 그림이 아니면 설명 글자만 (검사에서 이미 막지만 한 번 더)
  const size = /-(\d{1,5})x(\d{1,5})\.\w+$/.exec(src);
  const url = e.pendingImages?.[src] ?? `${e.imageBase ?? '/'}${src.slice(1)}`;
  const img = `<img src="${esc(url)}" alt="${esc(alt)}"${size ? ` width="${size[1]}" height="${size[2]}"` : ''} loading="lazy" decoding="async">`;
  if (!t.meta?.figure) return `<span class="inline-figure">${img}</span>`;
  const caption = String(t.attrGet('title') ?? '').trim() || alt;
  return `<figure class="figure">${img}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>\n`;
};

rules.sup = (tokens, idx) => `<sup>${esc(tokens[idx]!.content)}</sup>`;
rules.sub = (tokens, idx) => `<sub>${esc(tokens[idx]!.content)}</sub>`;

rules.kbd = (tokens, idx) => {
  const keys = tokens[idx]!.content.split(/\s*\+\s*/);
  return keys.every(Boolean) && keys.length > 1
    ? `<span class="kbd-combo">${keys.map((k) => `<kbd>${esc(k)}</kbd>`).join('<span aria-hidden="true">+</span>')}</span>`
    : `<kbd>${esc(tokens[idx]!.content)}</kbd>`;
};

// 각주: 번호만(대괄호 없이), 목록 위 '각주' 제목, 구분선 대신 CSS
rules.footnote_caption = (tokens, idx) => String((tokens[idx]!.meta as { id: number }).id + 1); // 같은 각주를 두 번 불러도 번호는 그대로
rules.footnote_ref = (tokens, idx, options, env, self) => {
  const id = self.rules.footnote_anchor_name!(tokens, idx, options, env, self);
  const n = self.rules.footnote_caption!(tokens, idx, options, env, self);
  const { subId } = tokens[idx]!.meta as { subId: number };
  return `<sup class="footnote-ref"><a href="#fn${id}" id="fnref${id}${subId > 0 ? `:${subId}` : ''}" aria-label="각주 ${id}">${n}</a></sup>`;
};
rules.footnote_block_open = () => '<section class="footnotes" aria-label="각주">\n<p class="footnotes-title">각주</p>\n<ol class="footnotes-list">\n';
rules.footnote_anchor = (tokens, idx, options, env, self) => {
  const id = self.rules.footnote_anchor_name!(tokens, idx, options, env, self);
  const { subId } = tokens[idx]!.meta as { subId: number };
  return ` <a href="#fnref${id}${subId > 0 ? `:${subId}` : ''}" class="footnote-backref" aria-label="본문으로 돌아가기">↩︎</a>`;
};

export const renderMarkdown = (body: string, env: RenderEnv = {}): string => md.render(body, { ...env });
