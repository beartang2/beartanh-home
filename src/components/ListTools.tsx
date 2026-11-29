/**
 * 목록 위 도구 한 줄: 검색바(유리) + 필터 드롭다운(유리 알약) — src/lib/listQuery.ts와 같이 씀
 *  - 필터는 칩을 늘어놓지 않고 드롭다운 하나씩 (고르지 않으면 '모든 …'). 고를 값이 두 개 이상일 때만 보임
 *  - 드롭다운은 브라우저 기본 선택창(<select>)이라 폰에서는 폰 선택 화면이 뜸
 *  - 검색·필터를 쓸 때만 아래에 결과 개수와 지우기가 나옴
 */
import { Icon } from './Chrome';
import type { Selected } from '../lib/listQuery';

export interface FilterGroup {
  key: string;
  /** 고르지 않았을 때 보이는 이름의 뒷부분 ('종류' → '모든 종류') */
  label: string;
  options: { value: string; label: string; count: number }[];
}

export function ListTools({
  q,
  setQ,
  sel,
  setOne,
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
  setOne: (key: string, value: string) => void;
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
      <div className="list-bar">
        <div className="search glass">
          <Icon.search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} enterKeyHint="search" />
          {q && (
            <button type="button" className="search-clear" aria-label="검색어 지우기" onClick={() => setQ('')}>
              <Icon.close />
            </button>
          )}
        </div>
        {visible.map((g) => {
          const cur = sel[g.key]?.[0] ?? '';
          return (
            <label key={g.key} className={cur ? 'pick glass is-on' : 'pick glass'}>
              <select value={cur} onChange={(e) => setOne(g.key, e.target.value)} aria-label={g.label}>
                <option value="">모든 {g.label}</option>
                {g.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <svg className="pick-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </label>
          );
        })}
      </div>
      {active && (
        <p className="list-count" aria-live="polite">
          {`${unit} ${total}개 중 ${shown}개`}
          <button type="button" className="link-btn" onClick={reset}>
            지우기
          </button>
        </p>
      )}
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
