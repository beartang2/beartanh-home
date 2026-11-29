/**
 * 목록 검색·필터 상태 (Devlog & News · Projects · 글쓰기 목록)
 *  - 검색어(q)와 필터(키마다 고른 값 여러 개)를 주소의 ?q=…&type=… 와 맞춤 → 검색 결과를 링크로 보낼 수 있음
 *  - 미리 그린 화면과 첫 화면이 같아야 해서(hydrate) 주소는 첫 화면 뒤(useEffect)에 읽음
 *  - 기록은 replaceState로 (글자 칠 때마다 뒤로 가기가 쌓이지 않게). 미리보기(아티팩트)에선 주소를 건드리지 않음
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type Selected = Record<string, string[]>;

const norm = (s: string) => s.normalize('NFC').toLowerCase();

/** 띄어쓰기로 나눈 낱말이 모두 들어 있으면 맞음 (한글·영문, 대소문자 무시) */
export function matches(q: string, ...fields: (string | string[] | null | undefined)[]): boolean {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const hay = norm(fields.flat().filter(Boolean).join(' '));
  return terms.every((t) => hay.includes(t));
}

/** 이 필터에서 아무것도 안 골랐으면 통과, 골랐으면 그중 하나라도 맞아야 */
export const pass = (sel: Selected, key: string, value: string | string[]) => {
  const want = sel[key];
  if (!want?.length) return true;
  const have = Array.isArray(value) ? value : [value];
  return have.some((v) => want.includes(v));
};

export function useListQuery(keys: string[]) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Selected>({});
  const loaded = useRef(false);
  const syncUrl = import.meta.env.MODE !== 'preview';
  const keyList = keys.join(',');

  useEffect(() => {
    if (syncUrl) {
      try {
        const sp = new URLSearchParams(window.location.search);
        const next: Selected = {};
        for (const k of keyList.split(',')) {
          const v = sp.get(k);
          if (v) next[k] = v.split(',').filter(Boolean);
        }
        setQ(sp.get('q') ?? '');
        setSel(next);
      } catch {
        /* 주소를 못 읽어도 빈 검색으로 */
      }
    }
    loaded.current = true;
  }, [keyList, syncUrl]);

  useEffect(() => {
    if (!loaded.current || !syncUrl) return;
    try {
      const sp = new URLSearchParams(window.location.search);
      if (q.trim()) sp.set('q', q.trim());
      else sp.delete('q');
      for (const k of keyList.split(',')) {
        const v = sel[k];
        if (v?.length) sp.set(k, v.join(','));
        else sp.delete(k);
      }
      const s = sp.toString();
      const url = `${window.location.pathname}${s ? `?${s}` : ''}${window.location.hash}`;
      if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) history.replaceState(history.state, '', url);
    } catch {
      /* 주소를 못 바꿔도 화면은 그대로 */
    }
  }, [q, sel, keyList, syncUrl]);

  const toggle = useCallback((key: string, value: string) => {
    setSel((s) => {
      const cur = s[key] ?? [];
      return { ...s, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] };
    });
  }, []);
  /** 하나만 고르는 필터(드롭다운): 빈 값이면 전체 */
  const setOne = useCallback((key: string, value: string) => {
    setSel((s) => ({ ...s, [key]: value ? [value] : [] }));
  }, []);
  const reset = useCallback(() => {
    setQ('');
    setSel({});
  }, []);
  const active = useMemo(() => !!q.trim() || Object.values(sel).some((v) => v.length > 0), [q, sel]);
  return { q, setQ, sel, toggle, setOne, reset, active };
}
