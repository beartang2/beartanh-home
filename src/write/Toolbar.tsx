/**
 * 글쓰기 본문 도구 막대 (2026-12-04) — 마크다운 꾸미기를 버튼·단축키로. 글자를 바꾸는 규칙은 ./mdEdit.ts
 *  - 굵게 Ctrl/⌘+B · 기울임 Ctrl/⌘+I · 링크 Ctrl/⌘+K · 인라인 코드 Ctrl/⌘+E
 *  - 바꾸기는 브라우저의 글자 넣기(execCommand insertText)로 → Ctrl/⌘+Z 되돌리기가 그대로 됨 (안 되는 브라우저는 직접 바꿈)
 *  - 알림 상자는 다섯 가지를 고르는 작은 메뉴 (운영체제 기본 선택 상자 대신)
 */
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { ICONS, type IconKey } from '../news/icons';
import * as E from './mdEdit';

type Action = (s: E.Sel) => E.Edit | E.Edit[];

function Ico({ name }: { name: IconKey }) {
  return (
    <svg
      className="tb-ico"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}

/** 글자 칸에 바꾸기를 적용 (되돌리기가 되도록) */
export function applyEdits(ta: HTMLTextAreaElement, edits: E.Edit[], onChange: (v: string) => void) {
  ta.focus();
  for (const e of edits) {
    ta.setSelectionRange(e.from, e.to);
    let done = false;
    try {
      done = document.execCommand('insertText', false, e.text);
    } catch {
      done = false;
    }
    if (!done) {
      ta.setRangeText(e.text, e.from, e.to, 'end');
      onChange(ta.value);
    }
    ta.setSelectionRange(e.selStart, e.selEnd);
  }
}

const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export function Toolbar({ target, onChange, onPickImage, busy }: { target: RefObject<HTMLTextAreaElement | null>; onChange: (v: string) => void; onPickImage: () => void; busy: boolean }) {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [mod, setMod] = useState('Ctrl');
  useEffect(() => setMod(isMac() ? '⌘' : 'Ctrl'), []);

  // 메뉴 밖을 누르거나 Esc면 닫기
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e.type === "keydown" && (e as globalThis.KeyboardEvent).key !== "Escape") return;
      if (e.type === 'pointerdown' && menuRef.current?.contains(e.target as Node)) return;
      setMenu(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close as EventListener);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close as EventListener);
    };
  }, [menu]);

  const run = (f: Action) => {
    const ta = target.current;
    if (!ta) return;
    applyEdits(ta, [f({ value: ta.value, start: ta.selectionStart, end: ta.selectionEnd })].flat(), onChange);
  };

  const btn = (key: string, label: string, icon: IconKey, f: Action, keys?: string) => (
    <button key={key} type="button" className="tb-btn" aria-label={label} title={keys ? `${label} (${mod}+${keys})` : label} onMouseDown={(e) => e.preventDefault()} onClick={() => run(f)}>
      <Ico name={icon} />
    </button>
  );

  return (
    <div className="md-toolbar" role="toolbar" aria-label="본문 꾸미기">
      <div className="tb-group">
        {btn('b', '굵게', 'bold', (s) => E.wrap(s, '**', '**', '굵게'), 'B')}
        {btn('i', '기울임', 'italic', (s) => E.wrap(s, '*', '*', '기울임'), 'I')}
        {btn('s', '취소선', 'strike', (s) => E.wrap(s, '~~', '~~', '취소선'))}
        {btn('m', '형광펜', 'highlighter', (s) => E.wrap(s, '==', '==', '강조'))}
        {btn('c', '인라인 코드', 'code', (s) => E.wrap(s, '`', '`', 'code'), 'E')}
        {btn('k', '키 표기', 'keyboard', (s) => E.wrap(s, '[[', ']]', 'Ctrl'))}
        {btn('l', '링크', 'link', E.link, 'K')}
      </div>
      <div className="tb-group">
        {btn('h2', '소제목', 'h2', (s) => E.linePrefix(s, 'h2'))}
        {btn('h3', '작은 소제목', 'h3', (s) => E.linePrefix(s, 'h3'))}
        {btn('q', '인용', 'quote', (s) => E.linePrefix(s, 'quote'))}
        {btn('ul', '목록', 'list', (s) => E.linePrefix(s, 'ul'))}
        {btn('ol', '번호 목록', 'listOrdered', (s) => E.linePrefix(s, 'ol'))}
      </div>
      <div className="tb-group">
        {btn('cb', '코드 블록', 'codeBlock', E.codeBlock)}
        {btn('t', '표', 'table', E.table)}
        {btn('hr', '구분선', 'minus', E.rule)}
        <div className="tb-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className={menu ? 'tb-btn is-open' : 'tb-btn'}
            aria-label="알림 상자"
            title="알림 상자"
            aria-haspopup="menu"
            aria-expanded={menu}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setMenu((m) => !m)}
          >
            <Ico name="callout" />
          </button>
          {menu && (
            <div className="tb-menu" role="menu">
              {(Object.keys(E.CALLOUT_LABELS) as E.CalloutKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="menuitem"
                  className={`tb-menu-item tb-menu-item--${k.toLowerCase()}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setMenu(false);
                    run((s) => E.callout(s, k));
                  }}
                >
                  <span className="tb-dot" aria-hidden="true" />
                  {E.CALLOUT_LABELS[k]}
                  <span className="mono tb-menu-kind">{k}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="tb-btn" aria-label="그림 넣기" title="그림 넣기 (붙여 넣기·끌어다 놓기도 됩니다)" disabled={busy} onMouseDown={(e) => e.preventDefault()} onClick={onPickImage}>
          <Ico name="image" />
        </button>
        {btn('fn', '각주', 'footnote', E.footnote)}
      </div>
    </div>
  );
}

/** 본문 칸 단축키 (Ctrl/⌘ + B·I·K·E) — 처리했으면 true */
export function handleShortcut(e: KeyboardEvent<HTMLTextAreaElement>, onChange: (v: string) => void): boolean {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return false;
  const f: Action | undefined = {
    b: (s: E.Sel) => E.wrap(s, '**', '**', '굵게'),
    i: (s: E.Sel) => E.wrap(s, '*', '*', '기울임'),
    k: E.link,
    e: (s: E.Sel) => E.wrap(s, '`', '`', 'code')
  }[e.key.toLowerCase()];
  if (!f) return false;
  e.preventDefault();
  const ta = e.currentTarget;
  applyEdits(ta, [f({ value: ta.value, start: ta.selectionStart, end: ta.selectionEnd })].flat(), onChange);
  return true;
}
