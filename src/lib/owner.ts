/**
 * 다희 브라우저에만 보이는 '글쓰기'·'편집' 버튼 (2026-12-04)
 *  - 글쓰기 페이지(/write/)가 로그인 확인(/api/admin/me)에 성공하면 이 브라우저에 표시를 남김 → 글 목록·글 페이지에 버튼이 보임
 *  - 표시는 버튼을 보여 줄지만 정함. 실제로 글을 쓰고 고치는 건 여전히 Cloudflare Access 로그인 + 관리 API 확인을 거침
 *    (다른 사람이 표시를 흉내 내도 버튼만 보이고, 누르면 로그인 화면에서 막힘)
 *  - 다른 계정으로 들어가 403이 나면 표시를 지움. 미리 그린 HTML과 같아야 해서(hydration) 버튼은 화면이 붙은 뒤에 보임
 */
import { useEffect, useState } from 'react';

const KEY = 'beartanh-owner';

export function markOwner(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* 저장 공간이 막혀 있으면 버튼만 안 보임 */
  }
}

export function useOwner() {
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    try {
      setOwner(localStorage.getItem(KEY) === '1');
    } catch {
      /* 버튼 없이 */
    }
  }, []);
  return owner;
}

/** 글쓰기 페이지 주소 — id를 주면 그 글을 바로 고치는 화면으로 */
export const writeHref = (id?: string) => (id ? `/write/?edit=${encodeURIComponent(id)}` : '/write/?new=1');

/** 글쓰기 페이지가 열릴 때 받은 요청 (?edit=<id> 또는 ?new=1). 미리보기(#/write/?edit=…)도 읽음 */
export function writeRequest(): { edit: string } | { new: true } | null {
  const query = location.search || (location.hash.includes('?') ? location.hash.slice(location.hash.indexOf('?')) : '');
  const q = new URLSearchParams(query);
  const edit = q.get('edit');
  if (edit && /^[a-z0-9-]{1,120}$/.test(edit)) return { edit };
  return q.has('new') ? { new: true } : null;
}

/** 요청을 읽은 뒤 주소에서 지움 (새로 고침해도 같은 글이 또 열리지 않게) */
export function clearWriteRequest() {
  try {
    history.replaceState(null, '', location.pathname + location.hash.replace(/\?.*$/, ''));
  } catch {
    /* 주소를 못 바꾸는 곳(미리보기 아티팩트)은 그대로 */
  }
}
