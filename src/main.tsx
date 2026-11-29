import { StrictMode, useEffect, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './styles.css';
import App from './App';
import type { NewsArticle } from './news/types';
import { parseRoute, type Route } from './route';
import fullNews from 'virtual:news-full';

// 글꼴은 빌드에선 따로 늦게 붙임 (src/fonts.css, scripts/prerender.mjs). 개발 서버에선 여기서 불러옴. 미리보기는 Google Fonts (vite.config.ts)
if (import.meta.env.DEV) import('./fonts.css');

const root = document.getElementById('root')!;

/**
 * 미리보기(--mode preview, 아티팩트 한 묶음): 페이지 파일이 하나뿐이라 주소 대신 #/projects/ 같은 해시로 페이지를 고름.
 * 사이트 안 링크(/로 시작)를 누르면 해시로 바꿔 같은 파일 안에서 이동
 */
// 페이지 해시는 #/로 시작 (#purpose 같은 목차 이동 해시는 페이지를 바꾸지 않음)
const pageHash = () => (location.hash.startsWith('#/') ? location.hash.slice(1) : null);

function PreviewApp() {
  const [path, setPath] = useState(() => pageHash() ?? '/');
  useEffect(() => {
    const onHash = () => {
      const p = pageHash();
      if (p === null) return;
      setPath(p);
      window.scrollTo(0, 0);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a');
      const href = a?.getAttribute('href');
      if (!a || !href || a.target === '_blank') return;
      // 같은 페이지 안 이동(#목차)은 브라우저에 맡김
      if (href.startsWith('#')) return;
      if (!href.startsWith('/') || href.startsWith('//')) return;
      e.preventDefault();
      // 아티팩트 안에서는 해시가 바깥 주소와 안 맞을 수 있어서, 화면은 상태로 바꾸고 해시는 되는 만큼만
      setPath(href);
      window.scrollTo(0, 0);
      try {
        history.replaceState(null, '', `#${href}`);
      } catch {
        /* 무시 */
      }
    };
    window.addEventListener('hashchange', onHash);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('click', onClick);
    };
  }, []);
  const route = parseRoute(path);
  const article = route.kind === 'article' ? (fullNews.find((n) => n.id === route.id) ?? null) : null;
  return <App route={route} article={article} />;
}

if (import.meta.env.MODE === 'preview') {
  createRoot(root).render(
    <StrictMode>
      <PreviewApp />
    </StrictMode>
  );
} else {
  // 404.html은 주소가 제각각이라 미리 그릴 때 표시해 둔 값으로 (scripts/prerender.mjs)
  const route: Route = root.dataset.route === 'notfound' ? { kind: 'notfound' } : parseRoute(window.location.pathname);
  // 글 페이지: 본문은 빌드 때 페이지 HTML에 넣어 둔 데이터로 (화면 번들엔 글 목록만)
  const dataEl = document.getElementById('page-data');
  const article: NewsArticle | null = dataEl?.textContent ? JSON.parse(dataEl.textContent) : null;
  const app = (
    <StrictMode>
      <App route={route} article={article} />
    </StrictMode>
  );
  // 빌드 때 미리 그린 HTML이 있으면(배포본) 그 위에 이어 붙이고, 없으면(개발 서버) 새로 그림
  if (root.firstElementChild) hydrateRoot(root, app);
  else createRoot(root).render(app);
}
