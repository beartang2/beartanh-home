/**
 * 모든 페이지 공통: 위에 떠 있는 유리 도구줄(메뉴 버튼 · 이름 · GitHub · 메일) + 왼쪽에서 나오는 사이드바 + 바닥글
 *  - 사이드바는 처음엔 닫혀 있음 → 서버에서 미리 그린 화면과 브라우저 첫 화면이 같음 (hydrate)
 *  - 열리면 닫기 버튼에 포커스, Esc·바깥 누르기로 닫힘, 닫히면 메뉴 버튼으로 포커스가 돌아감
 *  - 닫혀 있을 때는 inert라 Tab으로 안 들어감
 */
import { siGithub } from 'simple-icons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import newsIndex from 'virtual:news-index';
import { projects } from '../data/projects';
import { CONTACT_EMAIL, GITHUB_URL } from '../data/site';
import { navOf, type NavKey, type Route } from '../route';
import { go, useLongPress } from '../lib/longPress';

export type BearLook = 'plain' | 'shades' | 'blush' | 'wink';

/** 픽셀 곰 (11×9). look으로 선글라스·볼터치·윙크 */
export function BearMark({ size = 26, look = 'plain', className = 'bear' }: { size?: number; look?: BearLook; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 11 9" width={size} height={Math.round((size * 9) / 11)} shapeRendering="crispEdges" aria-hidden="true">
      <path className="f" d="M1 0h2v1h-2zM8 0h2v1h-2zM0 1h1v1h-1zM2 1h7v1h-7zM10 1h1v1h-1zM0 2h11v1h-11zM0 3h2v1h-2zM3 3h5v1h-5zM9 3h2v1h-2zM0 4h11v1h-11zM0 5h3v1h-3zM8 5h3v1h-3zM0 6h2v1h-2zM9 6h2v1h-2zM1 7h2v1h-2zM8 7h2v1h-2zM2 8h7v1h-7z" />
      <path className="m" d="M1 1h1v1h-1zM9 1h1v1h-1zM3 5h5v1h-5zM2 6h3v1h-3zM6 6h3v1h-3zM3 7h5v1h-5z" />
      {look === 'wink' ? <path className="e" d="M1 3h3v1h-3zM8 3h1v1h-1zM5 6h1v1h-1z" /> : <path className="e" d="M2 3h1v1h-1zM8 3h1v1h-1zM5 6h1v1h-1z" />}
      {look === 'shades' && (
        <>
          <path className="shades" d="M1 3h9v1h-9zM1 4h3v1h-3zM7 4h3v1h-3z" />
          <path className="glint" d="M2 4h1v1h-1zM8 4h1v1h-1z" />
        </>
      )}
      {look === 'blush' && <path className="blush" d="M1 4h2v1h-2zM8 4h2v1h-2z" />}
    </svg>
  );
}

function Svg({ children, size = 19 }: { children: ReactNode; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const Icon = {
  panel: () => (
    <Svg size={20}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
    </Svg>
  ),
  close: () => (
    <Svg size={18}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Svg>
  ),
  home: () => (
    <Svg>
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Svg>
  ),
  folder: () => (
    <Svg>
      <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
    </Svg>
  ),
  paper: () => (
    <Svg>
      <path d="M15 18h-5" />
      <path d="M18 14h-8" />
      <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2" />
      <rect width="8" height="4" x="10" y="6" rx="1" />
    </Svg>
  ),
  user: () => (
    <Svg>
      <circle cx="12" cy="8" r="5" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </Svg>
  ),
  mail: () => (
    <Svg>
      <path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" />
      <rect x="2" y="4" width="20" height="16" rx="2" />
    </Svg>
  ),
  arrowRight: () => (
    <Svg size={18}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </Svg>
  ),
  arrowUpRight: () => (
    <Svg size={20}>
      <path d="M7 7h10v10" />
      <path d="M7 17 17 7" />
    </Svg>
  ),
  // 개인정보 처리방침 '한눈에 보기' (Lucide: file-text, clock, share-2, globe, cookie, message-circle)
  fileText: () => (
    <Svg size={22}>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </Svg>
  ),
  clock: () => (
    <Svg size={22}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </Svg>
  ),
  share: () => (
    <Svg size={22}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.59 13.51 6.83 3.98" />
      <path d="m15.41 6.51-6.82 3.98" />
    </Svg>
  ),
  globe: () => (
    <Svg size={22}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </Svg>
  ),
  cookie: () => (
    <Svg size={22}>
      <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" />
      <path d="M8.5 8.5v.01" />
      <path d="M16 15.5v.01" />
      <path d="M12 12v.01" />
      <path d="M11 17v.01" />
      <path d="M7 14v.01" />
    </Svg>
  ),
  message: () => (
    <Svg size={22}>
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </Svg>
  ),
  search: () => (
    <Svg size={18}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </Svg>
  ),
  image: () => (
    <Svg size={26}>
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </Svg>
  ),
  gamepad: () => (
    <Svg size={30}>
      <line x1="6" x2="10" y1="11" y2="11" />
      <line x1="8" x2="8" y1="9" y2="13" />
      <line x1="15" x2="15.01" y1="12" y2="12" />
      <line x1="18" x2="18.01" y1="10" y2="10" />
      <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
    </Svg>
  ),
  // Lucide: trash-2 · external-link (글쓰기 목록의 삭제·보기)
  trash: () => (
    <Svg size={17}>
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </Svg>
  ),
  external: () => (
    <Svg size={17}>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </Svg>
  ),
  // Lucide: pencil · square-pen (다희만 보는 편집·글쓰기 버튼)
  pencil: () => (
    <Svg size={16}>
      <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
      <path d="m15 5 4 4" />
    </Svg>
  ),
  squarePen: () => (
    <Svg size={16}>
      <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
    </Svg>
  )
};

export function GitHubMark({ size = 19 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d={siGithub.path} />
    </svg>
  );
}

const NAV: { key: NavKey; label: string; href: string; icon: () => ReactNode; count?: number }[] = [
  { key: 'home', label: 'Home', href: '/', icon: Icon.home },
  { key: 'projects', label: 'Projects', href: '/projects/', icon: Icon.folder, count: projects.length },
  { key: 'news', label: 'Devlog & News', href: '/news/', icon: Icon.paper, count: newsIndex.length || undefined },
  { key: 'about', label: 'About', href: '/about/', icon: Icon.user }
];

export function SiteHeader({ route }: { route: Route }) {
  const active = navOf(route);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const brandRef = useRef<HTMLAnchorElement>(null);
  useLongPress(brandRef, () => go('/den/'));
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  // 움직임(transition)은 첫 화면이 그려진 다음부터 — 새로 고칠 때 사이드바가 옆에서 스쳐 지나가지 않게
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(r);
  }, []);

  useEffect(() => {
    // preventScroll: 아직 화면 밖에 있는 사이드바로 포커스를 옮길 때 브라우저가 스크롤을 맞추느라 움직임이 끊기지 않게
    if (open) closeRef.current?.focus({ preventScroll: true });
    else if (wasOpen.current) toggleRef.current?.focus({ preventScroll: true });
    wasOpen.current = open;
    if (!open) return;
    // 열려 있는 동안 뒤 페이지 스크롤 잠금 (styles.css html.menu-open) — 사이드바 위에서 끌어도 본문이 움직이지 않게
    document.documentElement.classList.add('menu-open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('menu-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-in wrap">
          <div className="glass pill-group">
            <button
              ref={toggleRef}
              type="button"
              className="icon-btn"
              aria-label="메뉴 열기"
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => setOpen(true)}
            >
              <Icon.panel />
            </button>
            {/* 곰돌이 로고를 2초 길게 누르면 곰돌이 굴(/den/, 글쓰기 로그인 입구)로 — 그냥 누르면 홈 */}
            <a ref={brandRef} className="brand brand--hold" href="/" aria-label="beartanh.dev 홈" draggable={false}>
              <BearMark />
              <span className="mono">beartanh.dev</span>
            </a>
          </div>
          <div className="topbar-tools">
            <a className="glass icon-btn" href={GITHUB_URL} aria-label="GitHub (beartang2)">
              <GitHubMark />
            </a>
            {CONTACT_EMAIL && (
              <a className="glass icon-btn" href={`mailto:${CONTACT_EMAIL}`} aria-label="메일 보내기">
                <Icon.mail />
              </a>
            )}
          </div>
        </div>
      </header>

      <button type="button" className={`scrim${open ? ' is-open' : ''}${ready ? ' is-ready' : ''}`} aria-hidden="true" tabIndex={-1} onClick={() => setOpen(false)} />
      <aside id="site-menu" className={`drawer glass${open ? ' is-open' : ''}${ready ? ' is-ready' : ''}`} aria-label="사이트 메뉴" inert={!open}>
        <div className="drawer-head">
          <a className="brand" href="/" aria-label="beartanh.dev 홈">
            <BearMark size={28} />
            <span className="mono">beartanh.dev</span>
          </a>
          <button ref={closeRef} type="button" className="icon-btn icon-btn--soft" aria-label="메뉴 닫기" onClick={() => setOpen(false)}>
            <Icon.close />
          </button>
        </div>
        <div className="drawer-me">
          <p className="drawer-name">다희</p>
          <p className="drawer-role">게임과 웹 서비스를 만드는 개발자</p>
        </div>
        <nav aria-label="주요 메뉴" className="drawer-nav">
          {NAV.map((n) => (
            <a key={n.key} href={n.href} className={n.key === active ? 'is-active' : undefined} aria-current={n.key === active ? 'page' : undefined}>
              <n.icon />
              {n.label}
              {n.count !== undefined && <span className="count mono">{n.count}</span>}
            </a>
          ))}
        </nav>
        <hr className="drawer-rule" />
        <div className="drawer-contact">
          <p className="drawer-label mono">CONTACT</p>
          <a href={GITHUB_URL}>
            <GitHubMark size={17} />
            beartang2
          </a>
          {CONTACT_EMAIL && (
            <a href={`mailto:${CONTACT_EMAIL}`}>
              <Icon.mail />
              {CONTACT_EMAIL}
            </a>
          )}
        </div>
        <a className="drawer-privacy" href="/privacy/">
          개인정보 처리방침
        </a>
      </aside>
    </>
  );
}

export function Footer() {
  return (
    // 왼쪽: 이름·연락처 / 오른쪽: 메뉴(가는 구분선). 선은 본문 너비와 같게(.foot-in)
    <footer className="wrap foot">
      <div className="foot-in">
        <p className="foot-meta">
          <span className="mono">© 2026 BeartanH</span>
          {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>}
        </p>
        <nav className="foot-links" aria-label="바닥 메뉴">
          <a href="/projects/">Projects</a>
          <a href="/news/">Devlog &amp; News</a>
          <a href="/about/">About</a>
          {/* 미리보기(아티팩트)에선 주소를 칠 수 없어서 글쓰기 페이지로 가는 길을 둠. 실제 사이트엔 없음 */}
          {import.meta.env.MODE === 'preview' && <a href="/write/">Write</a>}
          <a className="foot-privacy" href="/privacy/">
            개인정보 처리방침
          </a>
        </nav>
      </div>
    </footer>
  );
}

/** 섹션 머리: 제목 + 한 줄 설명 + 오른쪽 '모두 보기' */
export function SectionHead({ id, title, sub, more }: { id: string; title: string; sub?: string; more?: { href: string; label: string } }) {
  return (
    <div className="sec-head">
      <div>
        <h2 id={id}>{title}</h2>
        {sub && <p className="sec-sub">{sub}</p>}
      </div>
      {more && (
        <a className="more" href={more.href}>
          {more.label} <span aria-hidden="true">→</span>
        </a>
      )}
    </div>
  );
}
