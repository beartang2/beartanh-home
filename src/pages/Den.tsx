/**
 * 곰돌이 굴 (/den/, 2026-12-05) — 글쓰기 로그인 입구를 숨겨 둔 이스터에그 페이지
 *  - 들어오는 길: 위 도구줄 곰돌이 로고를 2초 길게 누르기 (src/lib/longPress.ts). 사이트 어디에도 링크는 없음, 검색 제외
 *  - 로그인은 Cloudflare Access가 함 → 여기 버튼은 /write/로 가는 길. 주인 계정이 아니면 Access에서 막힘
 *  - 이 브라우저에서 글쓰기에 로그인한 적이 있으면(src/lib/owner.ts) 새 글 쓰기·글 관리·로그아웃을 보여 줌
 *    (미리 그린 화면은 로그인 전 모양 → 화면이 붙은 뒤 바뀜, hydrate)
 */
import { useEffect, useState } from 'react';
import { BearMark, type BearLook } from '../components/Chrome';
import { markOwner, useOwner, writeHref } from '../lib/owner';

/** 가끔 윙크하는 곰돌이 */
function useBlink() {
  const [look, setLook] = useState<BearLook>('shades');
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t = 0;
    const loop = () => {
      t = window.setTimeout(() => {
        setLook('wink');
        t = window.setTimeout(() => {
          setLook('shades');
          loop();
        }, 420);
      }, 2600 + Math.random() * 2200);
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);
  return look;
}

export default function DenPage() {
  const owner = useOwner();
  const look = useBlink();
  return (
    <main className="wrap page den">
      <div className="den-card">
        <div className="den-bear">
          <BearMark size={112} look={look} className="bear bear--den" />
        </div>
        <p className="den-kicker mono">bear den</p>
        <h1>곰돌이 굴을 찾으셨습니다</h1>
        {owner ? (
          <>
            <p className="den-lead">어서 오세요. 오늘은 무엇을 쓰실 건가요?</p>
            <div className="den-actions">
              <a className="btn btn--primary" href={writeHref()}>
                새 글 쓰기
              </a>
              <a className="btn glass" href="/write/">
                글 관리
              </a>
            </div>
            <p className="den-note">
              다른 사람과 같이 쓰는 기기라면{' '}
              <a href="/cdn-cgi/access/logout" onClick={() => markOwner(false)}>
                로그아웃
              </a>
              해 주십시오.
            </p>
          </>
        ) : (
          <>
            <p className="den-lead">여기는 사이트 주인이 글을 쓰러 들어오는 문입니다. 곰돌이를 오래 눌러 주셔서 고맙습니다.</p>
            <div className="den-actions">
              <a className="btn btn--primary" href="/write/">
                로그인
              </a>
              <a className="btn glass" href="/">
                돌아가기
              </a>
            </div>
            <p className="den-note">로그인은 Cloudflare Access로 확인합니다. 주인 계정만 들어갈 수 있습니다.</p>
          </>
        )}
      </div>
    </main>
  );
}
