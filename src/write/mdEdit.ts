/**
 * 글쓰기 도구 막대가 본문(마크다운 글자 칸)을 고치는 규칙 — 화면과 떨어진 순수 함수라 따로 시험할 수 있음
 * 입력: 지금 글자와 선택 범위 → 출력: 바꿀 범위·넣을 글자·바꾼 뒤 선택할 범위
 * (실제로 바꾸는 건 Toolbar.tsx의 apply: 되돌리기(Ctrl+Z)가 되도록 브라우저의 글자 넣기로)
 */
export interface Sel {
  value: string;
  start: number;
  end: number;
}
export interface Edit {
  /** value.slice(from, to)를 text로 바꿈 */
  from: number;
  to: number;
  text: string;
  /** 바꾼 뒤 선택할 범위 (바꾼 뒤 글자 기준) */
  selStart: number;
  selEnd: number;
}

/** 글자 감싸기: **굵게** 등. 이미 감싸져 있으면 풂, 선택이 없으면 자리표시 글자를 넣고 선택 */
export function wrap({ value, start, end }: Sel, before: string, after: string, placeholder: string): Edit {
  const sel = value.slice(start, end);
  // 선택 바깥에 표시가 붙어 있으면 풀기
  if (value.slice(start - before.length, start) === before && value.slice(end, end + after.length) === after) {
    const from = start - before.length;
    return { from, to: end + after.length, text: sel, selStart: from, selEnd: from + sel.length };
  }
  // 선택 안쪽 양끝이 표시면 풀기
  if (sel.length >= before.length + after.length && sel.startsWith(before) && sel.endsWith(after) && sel.length > 0) {
    const inner = sel.slice(before.length, sel.length - after.length);
    return { from: start, to: end, text: inner, selStart: start, selEnd: start + inner.length };
  }
  // 선택 앞뒤 공백은 감싸지 않음 (**굵게 ** 는 마크다운에서 안 먹음)
  const lead = sel.length - sel.trimStart().length;
  const trail = sel.length - sel.trimEnd().length;
  const core = sel.trim() || placeholder;
  const s = start + (sel.trim() ? lead : 0);
  const e = end - (sel.trim() ? trail : 0);
  const text = `${before}${core}${after}`;
  return { from: s, to: sel.trim() ? e : end, text, selStart: s + before.length, selEnd: s + before.length + core.length };
}

/** 링크: 선택이 주소면 [글자](주소)로 글자 자리를, 아니면 [선택](https://)로 주소 자리를 선택 */
export function link({ value, start, end }: Sel): Edit {
  const sel = value.slice(start, end).trim();
  if (/^https?:\/\/\S+$/.test(sel)) {
    const text = `[링크 글자](${sel})`;
    return { from: start, to: end, text, selStart: start + 1, selEnd: start + 6 };
  }
  const label = sel || '링크 글자';
  const text = `[${label}](https://)`;
  const urlAt = start + label.length + 3;
  return sel ? { from: start, to: end, text, selStart: urlAt, selEnd: urlAt + 8 } : { from: start, to: end, text, selStart: start + 1, selEnd: start + 1 + label.length };
}

/** 선택한 줄들의 범위 (줄 처음 ~ 줄 끝) */
function lineRange({ value, start, end }: Sel) {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  let to = value.indexOf('\n', end > start && value[end - 1] === '\n' ? end - 1 : end);
  if (to < 0) to = value.length;
  return { from, to };
}

/**
 * 줄 머리 표시: ## 제목, > 인용, - 목록, 1. 번호 목록 (2026-12-05 다시 씀)
 *  - 예전엔 버튼마다 자기 표시만 지우고 다른 표시 앞에 또 붙여서 "> - > - 1. …"처럼 쌓였음
 *  - 이제 줄마다 [인용 ">"] + [종류 하나(## · ### · - · 1.)] + 글자 로 보고:
 *    인용 버튼은 맨 앞 ">"를 켜고 끔(한 단계만), 제목·목록 버튼은 종류 자리를 바꿈(같은 걸 다시 누르면 뺌)
 *    → 아무리 눌러도 줄마다 표시는 최대 "> 1. "처럼 두 개까지
 */
export function linePrefix(s: Sel, kind: 'h2' | 'h3' | 'quote' | 'ul' | 'ol'): Edit {
  const { from, to } = lineRange(s);
  const lines = s.value.slice(from, to).split('\n');
  const TYPE = /^(?:#{1,6}[ \t]+|[-*+][ \t]+|\d+[.)][ \t]+)/;
  const parse = (l: string) => {
    const quote = /^(?:>[ \t]?)+/.exec(l)?.[0] ?? '';
    const rest = l.slice(quote.length);
    const type = TYPE.exec(rest)?.[0] ?? '';
    return { quote, type, text: rest.slice(type.length) };
  };
  const is = {
    h2: (t: string) => /^##[ \t]/.test(t),
    h3: (t: string) => /^###[ \t]/.test(t),
    ul: (t: string) => /^[-*+][ \t]/.test(t),
    ol: (t: string) => /^\d+[.)][ \t]/.test(t)
  };
  const parts = lines.map(parse);
  const body = parts.filter((_, i) => lines[i]!.trim());
  // 고른 줄이 모두 이미 그 표시면 → 빼기
  const all = body.length > 0 && body.every((p) => (kind === 'quote' ? p.quote !== '' : is[kind](p.type)));
  let n = 0;
  const out = lines.map((l, i) => {
    if (!l.trim()) return l;
    const p = parts[i]!;
    if (kind === 'quote') return `${all ? '' : '> '}${p.type}${p.text}`;
    n++;
    const mark = all ? '' : { h2: '## ', h3: '### ', ul: '- ', ol: `${n}. ` }[kind];
    return `${p.quote ? '> ' : ''}${mark}${p.text}`;
  });
  const text = out.join('\n');
  // 한 줄에 커서만 있었으면 커서를 줄 끝으로, 여러 줄이면 바꾼 줄 전체를 선택
  return s.start === s.end && lines.length === 1
    ? { from, to, text, selStart: from + text.length, selEnd: from + text.length }
    : { from, to, text, selStart: from, selEnd: from + text.length };
}

/** 문단 단위로 넣기: 앞뒤를 빈 줄로 띄움. sel은 넣은 글자 안에서 선택할 [시작, 끝] */
export function block(s: Sel, text: string, sel?: [number, number]): Edit {
  const { value } = s;
  // 커서가 줄 중간이면 그 줄 끝 뒤에 넣음
  let at = s.end;
  if (s.start === s.end && at > 0 && value[at - 1] !== '\n') {
    const eol = value.indexOf('\n', at);
    at = eol < 0 ? value.length : eol;
  }
  const from = s.start === s.end ? at : s.start;
  const to = s.start === s.end ? at : s.end;
  const before = value.slice(0, from);
  const after = value.slice(to);
  const pre = !before ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const post = !after ? '\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const full = `${pre}${text}${post}`;
  const [a, b] = sel ?? [text.length, text.length];
  return { from, to, text: full, selStart: from + pre.length + a, selEnd: from + pre.length + b };
}

/** 코드 블록: 선택이 있으면 감싸고, 없으면 자리표시 */
export function codeBlock(s: Sel): Edit {
  const sel = s.value.slice(s.start, s.end).replace(/\n+$/, '');
  const inner = sel || '코드';
  const text = `\`\`\`\n${inner}\n\`\`\``;
  return block(s, text, [4, 4 + inner.length]);
}

export type CalloutKind = 'NOTE' | 'TIP' | 'IMPORTANT' | 'WARNING' | 'CAUTION';
export const CALLOUT_LABELS: Record<CalloutKind, string> = { NOTE: '참고', TIP: '팁', IMPORTANT: '중요', WARNING: '주의', CAUTION: '위험' };

/** 알림 상자: > [!NOTE] 다음 줄부터 > 내용 */
export function callout(s: Sel, kind: CalloutKind): Edit {
  const sel = s.value.slice(s.start, s.end).trim();
  const lines = (sel || '내용').split('\n').map((l) => `> ${l.replace(/^>\s?/, '')}`.trimEnd());
  const head = `> [!${kind}]\n`;
  const text = head + lines.join('\n');
  return block(s, text, sel ? [0, text.length] : [head.length + 2, text.length]);
}

export const TABLE = '| 항목 | 내용 |\n| --- | --- |\n| 가 | 나 |';
export const table = (s: Sel) => block({ ...s, start: s.end }, TABLE, [2, 4]);
export const rule = (s: Sel) => block({ ...s, start: s.end }, '---');

/** 그림: ![설명](주소) — 설명 자리를 선택 (캡션이 됨) */
export function image(s: Sel, path: string, alt = '그림 설명'): Edit {
  const text = `![${alt}](${path})`;
  return block({ ...s, start: s.end }, text, [2, 2 + alt.length]);
}

/** 각주: 커서 자리에 [^n], 글 맨 끝에 [^n]: 내용 → 내용 자리를 선택 */
export function footnote(s: Sel): Edit[] {
  const used = [...s.value.matchAll(/\[\^(\d+)\]/g)].map((m) => Number(m[1]));
  const n = (used.length ? Math.max(...used) : 0) + 1;
  const ref = `[^${n}]`;
  const def = `[^${n}]: 각주 내용`;
  const tail = s.value.replace(/\s+$/, '');
  const sep = /\n\[\^\d+\]:[^\n]*$/.test(tail) ? '\n' : '\n\n';
  // 1) 글 끝에 정의 (뒤에서부터 바꿔야 앞의 위치가 안 밀림) 2) 커서 자리에 번호
  const endFrom = tail.length;
  const defText = `${sep}${def}\n`;
  const defStart = endFrom + ref.length + sep.length + `[^${n}]: `.length;
  const at = Math.min(s.end, endFrom); // 커서가 글 끝 빈칸에 있으면 정의 앞에
  return [
    { from: endFrom, to: s.value.length, text: defText, selStart: 0, selEnd: 0 },
    { from: at, to: at, text: ref, selStart: defStart, selEnd: defStart + '각주 내용'.length }
  ];
}

/** 글자색·크기 — 사이트에 정해 둔 것만 (src/news/markdown.ts STYLES와 같은 이름) */
export const COLOR_STYLES = [
  { name: '핵심', hint: '요점·중요한 숫자', cls: 'key' },
  { name: '긍정', hint: '좋아진 점·장점', cls: 'good' },
  { name: '경고', hint: '나빠진 점·주의할 점', cls: 'bad' }
] as const;
export const SIZE_STYLES = [
  { name: '작게', label: '작게', cls: 'sm' },
  { name: '크게', label: '크게', cls: 'lg' },
  { name: '아주크게', label: '아주 크게', cls: 'xl' }
] as const;

/**
 * {이름}…{/} 씌우기. 같은 무리(색끼리·크기끼리)가 이미 씌워져 있으면 바꾸고, 같은 걸 다시 고르거나 name이 null이면 벗김
 * (선택이 표시 바로 안쪽이어도, 표시까지 포함해도 알아봄)
 */
export function setStyle(s: Sel, group: readonly string[], name: string | null): Edit {
  const { value, start, end } = s;
  const sel = value.slice(start, end);
  const swap = (from: number, to: number, inner: string, x: string): Edit => {
    if (!name || name === x) return { from, to, text: inner, selStart: from, selEnd: from + inner.length };
    const open = `{${name}}`;
    return { from, to, text: `${open}${inner}{/}`, selStart: from + open.length, selEnd: from + open.length + inner.length };
  };
  for (const x of group) {
    const open = `{${x}}`;
    if (value.slice(start - open.length, start) === open && value.slice(end, end + 3) === '{/}') return swap(start - open.length, end + 3, sel, x);
    if (sel.length >= open.length + 3 && sel.startsWith(open) && sel.endsWith('{/}')) return swap(start, end, sel.slice(open.length, -3), x);
  }
  if (!name) return { from: start, to: end, text: sel, selStart: start, selEnd: end };
  return wrap(s, `{${name}}`, '{/}', '글자');
}
