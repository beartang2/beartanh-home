/**
 * 목록 위 검색바(유리) + 간단한 필터(칩) + 결과 개수 — src/lib/listQuery.ts와 같이 씀
 * 필터는 고를 값이 두 개 이상일 때만 보임. 칩은 여러 개 고를 수 있고(같은 줄은 '또는'), 줄끼리는 '그리고'
 */
import type { ReactNode } from 'react';
import { Icon } from './Chrome';
import type { Selected } from '../lib/listQuery';

export interface FilterGroup {
  key: string;
  label: string;
  options: { value: string; label: ReactNode; count: number }[];
}

export function ListTools({
  q,
  setQ,
  sel,
  toggle,
  reset,
  active,
  groups,
  placeholder,
  total,
  shown,
  unit
}: {
  q: string;
  setQ: (s: string) => void;
  sel: Selected;
  toggle: (key: string, value: string) => void;
  reset: () => void;
  active: boolean;
  groups: FilterGroup[];
  placeholder: string;
  total: number;
  shown: number;
  unit: string;
}) {
  const visible = groups.filter((g) => g.options.length > 1);
  return (
    <div className="list-tools">
      <div className="search glass">
        <Icon.search />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} enterKeyHint="search" />
        {q && (
          <button type="button" className="search-clear" aria-label="검색어 지우기" onClick={() => setQ('')}>
            <Icon.close />
          </button>
        )}
      </div>
      {visible.map((g) => (
        <div className="filter-row" role="group" aria-label={g.label} key={g.key}>
          <span className="filter-label">{g.label}</span>
          {g.options.map((o) => {
            const on = (sel[g.key] ?? []).includes(o.value);
            return (
              <button type="button" key={o.value} className={on ? 'fchip is-on' : 'fchip'} aria-pressed={on} onClick={() => toggle(g.key, o.value)}>
                {o.label}
                <span className="fchip-n mono">{o.count}</span>
              </button>
            );
          })}
        </div>
      ))}
      <p className="list-count" aria-live="polite">
        {active ? `${unit} ${total}개 중 ${shown}개` : `${unit} ${total}개`}
        {active && (
          <button type="button" className="link-btn" onClick={reset}>
            검색·필터 지우기
          </button>
        )}
      </p>
    </div>
  );
}

export function NoMatch({ reset }: { reset: () => void }) {
  return (
    <p className="empty">
      찾는 조건에 맞는 항목이 없습니다.{' '}
      <button type="button" className="link-btn" onClick={reset}>
        검색·필터 지우기
      </button>
    </p>
  );
}

/** 값 → 개수 (많은 순) */
export function countBy<T>(items: T[], pick: (x: T) => string | string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const it of items) for (const v of [pick(it)].flat()) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
