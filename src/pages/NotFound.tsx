/**
 * 없는 페이지 (404) — 빌드 때 dist/404.html로 미리 그림, Cloudflare가 없는 주소에 이 파일을 404로 줌 (wrangler.jsonc not_found_handling)
 * 404.html은 어느 주소에서나 같은 HTML이라 #root의 data-route="notfound"로 이 페이지인 걸 앎 (main.tsx)
 * 요청한 주소 한 줄은 브라우저에서만 보임 (미리 그린 화면과 첫 화면이 같아야 해서 useEffect 뒤에)
 */
import { useEffect, useState } from 'react';
import { BearMark, Icon } from '../components/Chrome';

export default function NotFoundPage() {
  const [path, setPath] = useState<string | null>(null);
  useEffect(() => {
    setPath(decodeURI(window.location.pathname));
  }, []);
  return (
    <main className="wrap page nf">
      <div className="nf-art" aria-hidden="true">
        <BearMark size={132} look="plain" className="bear nf-bear" />
        <svg className="nf-q" viewBox="0 0 5 7" width="30" height="42" shapeRendering="crispEdges">
          <path d="M1 0h3v1h-3zM0 1h1v1h-1zM4 1h1v1h-1zM4 2h1v1h-1zM3 3h1v1h-1zM2 4h1v1h-1zM2 6h1v1h-1z" />
        </svg>
      </div>
      <p className="kicker mono">404 · NOT FOUND</p>
      <h1>페이지를 찾을 수 없습니다</h1>
      <p className="lead">
        <span className="sent">주소가 바뀌었거나 지워진 페이지입니다.</span> <span className="sent">아래에서 다시 찾아보실 수 있습니다.</span>
      </p>
      {path && (
        <p className="nf-log mono glass">
          <span className="nf-method">GET</span>
          <span className="nf-path">{path}</span>
          <span className="nf-code">404</span>
        </p>
      )}
      <p className="cta nf-cta">
        <a className="btn btn--primary" href="/">
          Home <Icon.arrowRight />
        </a>
        <a className="btn glass" href="/projects/">
          Projects
        </a>
        <a className="btn glass" href="/news/">
          Devlog &amp; News
        </a>
      </p>
    </main>
  );
}
