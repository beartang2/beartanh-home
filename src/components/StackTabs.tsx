/**
 * '쓰는 기술' — 분야 탭(유리 도구) + 로고·이름 목록(플랫)
 * 분야를 모두 HTML에 두고 지금 탭이 아닌 건 hidden → 검색로봇·JS 꺼진 화면도 전부 읽을 수 있음
 * 키보드: ←/→로 탭 이동 (WAI-ARIA 탭 패턴)
 * 배웠지만 지금은 안 쓰는 것(basic)은 로고를 흐리게 하고 이름 옆에 '기초' (src/data/stack.ts)
 */
import { useRef, useState, type KeyboardEvent } from 'react';
import { stackGroups } from '../data/stack';
import Glyph from './Glyph';

export default function StackTabs() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = stackGroups.length;
    const next = (active + (e.key === 'ArrowRight' ? 1 : n - 1)) % n;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="stack">
      <div className="glass seg" role="tablist" aria-label="분야" onKeyDown={onKey}>
        {stackGroups.map((g, i) => (
          <button
            key={g.key}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`stack-tab-${g.key}`}
            aria-selected={i === active}
            aria-controls={`stack-panel-${g.key}`}
            tabIndex={i === active ? 0 : -1}
            className={i === active ? 'seg-btn is-active' : 'seg-btn'}
            onClick={() => setActive(i)}
          >
            {g.title}
          </button>
        ))}
      </div>
      {stackGroups.map((g, i) => (
        <ul key={g.key} id={`stack-panel-${g.key}`} role="tabpanel" aria-labelledby={`stack-tab-${g.key}`} className="stack-grid" hidden={i !== active}>
          {g.items.map((it) => (
            <li key={it.name} className={it.basic ? 'is-basic' : undefined}>
              <Glyph icon={it.icon} size={30} tone={it.basic ? 'mono' : 'brand'} />
              <span>{it.name}</span>
              {it.basic && <span className="stack-lv">기초</span>}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
