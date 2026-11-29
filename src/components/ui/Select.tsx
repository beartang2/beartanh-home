/**
 * 드롭다운 — 브라우저 기본 선택창 대신 사이트 디자인으로. 가볍게 직접 만듦 (외부 라이브러리 없음)
 * 동작은 WAI-ARIA '선택 전용 콤보박스' 방식 그대로 (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
 *  - 버튼: 클릭 · Enter · Space · ↑↓ 로 열기
 *  - 목록: ↑↓ 이동, Home/End 처음·끝, Enter/Space 고르기, Esc 닫기(버튼으로 포커스), Tab 닫기, 글자를 치면 그 글자로 시작하는 항목으로
 *  - 바깥을 누르면 닫힘. 아래 공간이 모자라면 위로 열림
 *  - 스크린리더: 버튼(aria-haspopup=listbox) + 목록(role=listbox, aria-activedescendant) + 항목(role=option, aria-selected)
 * 모양은 styles.css .ui-select (유리 알약 + 유리 목록, 열릴 때 살짝 커지며)
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

const Chevron = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export function Select({
  value,
  onChange,
  options,
  allLabel,
  ariaLabel
}: {
  /** 빈 값이면 '전체' */
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  /** '전체' 항목 이름 (예: 모든 종류) */
  allLabel: string;
  ariaLabel: string;
}) {
  const items: SelectOption[] = [{ value: '', label: allLabel }, ...options];
  const cur = Math.max(0, items.findIndex((o) => o.value === value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(cur);
  const [up, setUp] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ s: '', at: 0 });
  const id = useId();

  const openList = () => {
    const r = btnRef.current?.getBoundingClientRect();
    // 목록 높이(최대 320px)만큼 아래가 모자라고 위가 더 넓으면 위로
    if (r) setUp(window.innerHeight - r.bottom < Math.min(320, items.length * 44 + 16) && r.top > window.innerHeight - r.bottom);
    setActive(cur);
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) btnRef.current?.focus({ preventScroll: true });
  };
  const choose = (i: number) => {
    onChange(items[i]!.value);
    close();
  };

  // 열리면 목록으로 포커스, 바깥을 누르면 닫기
  useEffect(() => {
    if (!open) return;
    listRef.current?.focus({ preventScroll: true });
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // 고르는 중인 항목이 목록 밖이면 보이게
  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onButtonKey = (e: KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  };
  const onListKey = (e: KeyboardEvent) => {
    const last = items.length - 1;
    if (e.key === 'ArrowDown') setActive((a) => Math.min(last, a + 1));
    else if (e.key === 'ArrowUp') setActive((a) => Math.max(0, a - 1));
    else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(last);
    else if (e.key === 'Enter' || e.key === ' ') choose(active);
    else if (e.key === 'Escape') close();
    else if (e.key === 'Tab') return close(false);
    else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      const now = Date.now();
      const t = typed.current;
      t.s = (now - t.at < 700 ? t.s : '') + e.key.toLowerCase();
      t.at = now;
      const i = items.findIndex((o) => o.label.toLowerCase().startsWith(t.s));
      if (i >= 0) setActive(i);
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <div className="ui-select-wrap" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className={value ? 'ui-select glass is-on' : 'ui-select glass'}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`${ariaLabel}: ${items[cur]!.label}`}
        data-state={open ? 'open' : 'closed'}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKey}
      >
        <span className="ui-select-value">{items[cur]!.label}</span>
        <span className="ui-select-chev">
          <Chevron />
        </span>
      </button>
      {open && (
        <ul
          ref={listRef}
          id={id}
          role="listbox"
          tabIndex={-1}
          aria-label={ariaLabel}
          aria-activedescendant={`${id}-${active}`}
          className={up ? 'ui-select-menu is-up' : 'ui-select-menu'}
          onKeyDown={onListKey}
        >
          {items.map((o, i) => (
            <li
              key={o.value || '__all'}
              id={`${id}-${i}`}
              data-i={i}
              role="option"
              aria-selected={i === cur}
              className="ui-select-item"
              data-highlighted={i === active ? '' : undefined}
              data-state={i === cur ? 'checked' : 'unchecked'}
              onPointerMove={() => setActive(i)}
              onClick={() => choose(i)}
            >
              <span>{o.label}</span>
              {i === cur && (
                <span className="ui-select-check">
                  <Check />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
