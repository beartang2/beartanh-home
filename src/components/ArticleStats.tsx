/**
 * 글 조회수·좋아요 (글 페이지) — 서버는 worker/stats.ts
 *  - 숫자는 브라우저에서 불러옴: 미리 그린 HTML엔 없고(매번 바뀌는 값이라), 불러온 뒤에 나타남 → 서버·브라우저 첫 화면이 같음
 *  - 불러오지 못하면(개발 서버·미리보기·오류) 조회수와 좋아요 버튼을 아예 숨김
 *  - 같은 사람 중복은 서버가 막음 (쿠키 + IP). 화면은 누르면 바로 바꾸고, 서버 답으로 맞춤
 *  - 좋아요는 화면 오른쪽 아래에 늘 떠 있는 버튼 (2026-12-06). body에 바로 붙여서(portal) 글 쪽 애니메이션의 transform에 끌려가지 않음
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Stats = { views: number; likes: number; liked: boolean };
type Reply = Partial<Stats> & { ok?: boolean; errors?: string[] };

const fmt = (n: number) => n.toLocaleString('ko-KR');

async function call(path: string, body: unknown): Promise<Reply | null> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin'
    });
    const j = (await res.json()) as Reply;
    return typeof j?.views === 'number' || j?.ok === false ? j : null;
  } catch {
    return null;
  }
}

const isStats = (r: Reply | null): r is Reply & Stats => !!r && typeof r.views === 'number' && typeof r.likes === 'number' && typeof r.liked === 'boolean';

export function useArticleStats(id: string | null) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pop, setPop] = useState(false);
  const busy = useRef(false);
  const base = id ? `/api/stats/${encodeURIComponent(id)}` : null;

  useEffect(() => {
    if (!base) return;
    let gone = false;
    call(`${base}/view`, {}).then((r) => {
      if (!gone && isStats(r)) setStats({ views: r.views, likes: r.likes, liked: r.liked });
    });
    return () => {
      gone = true;
    };
  }, [base]);

  // 안내 말풍선은 잠깐만
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 4500);
    return () => clearTimeout(t);
  }, [note]);

  const toggle = useCallback(async () => {
    if (!base || !stats || busy.current) return;
    busy.current = true;
    const before = stats;
    const on = !stats.liked;
    setStats({ ...stats, liked: on, likes: Math.max(0, stats.likes + (on ? 1 : -1)) });
    setPop(on);
    setNote(null);
    const r = await call(`${base}/like`, { like: on });
    busy.current = false;
    if (isStats(r)) setStats({ views: r.views, likes: r.likes, liked: r.liked });
    else setStats(before);
    if (!r || r.ok === false) setNote(r?.errors?.[0] ?? '지금은 좋아요를 누를 수 없습니다. 잠시 뒤 다시 눌러 주십시오.');
  }, [base, stats]);

  return { stats, note, pop, endPop: () => setPop(false), toggle };
}

export type ArticleStatsState = ReturnType<typeof useArticleStats>;

/** 글 머리 줄 끝에 붙는 조회수 */
export function ViewCount({ s }: { s: ArticleStatsState }) {
  if (!s.stats) return null;
  return (
    <>
      {' '}
      · <span className="view-count">조회 {fmt(s.stats.views)}</span>
    </>
  );
}

/** 화면 오른쪽 아래에 떠 있는 좋아요 버튼 (숫자를 불러온 뒤에 나타남) */
export function LikeFab({ s }: { s: ArticleStatsState }) {
  if (!s.stats || typeof document === 'undefined') return null;
  const { liked, likes } = s.stats;
  return createPortal(
    <div className="like-fab">
      {s.note && (
        <p className="like-note" role="status">
          {s.note}
        </p>
      )}
      <button
        type="button"
        className={`glass like-btn${liked ? ' is-liked' : ''}${s.pop ? ' is-pop' : ''}`}
        aria-pressed={liked}
        onClick={s.toggle}
      >
        <svg viewBox="0 0 24 24" width={22} height={22} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" onAnimationEnd={s.endPop}>
          <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
        </svg>
        <span className="sr-only">좋아요</span>
        <span className="like-n mono">{fmt(likes)}</span>
      </button>
    </div>,
    document.body
  );
}
