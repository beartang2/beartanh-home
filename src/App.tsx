/**
 * 화면의 맨 바깥: 위 유리 도구줄 + 사이드바 + 페이지 + 바닥글
 * 브라우저(main.tsx)와 빌드 때 미리 그리기(entry-server.tsx)가 같은 트리를 씀 → 미리 그린 HTML 위에 그대로 이어 붙임(hydrate)
 * 어느 페이지인지(route)와 글 본문(article)은 밖에서 받음 (브라우저는 주소와 페이지에 넣어 둔 데이터로)
 */
import { Footer, SiteHeader } from './components/Chrome';
import type { NewsArticle } from './news/types';
import AboutPage from './pages/About';
import Home from './pages/Home';
import { ArticlePage, NewsPage } from './pages/News';
import NotFoundPage from './pages/NotFound';
import { PrivacyOldPage, PrivacyPage } from './pages/Privacy';
import WritePage from './pages/Write';
import DenPage from './pages/Den';
import { ProjectPage, ProjectsPage } from './pages/Projects';
import { useReveal } from './lib/reveal';
import type { Route } from './route';

export default function App({ route, article = null }: { route: Route; article?: NewsArticle | null }) {
  useReveal(JSON.stringify(route));
  return (
    <>
      <SiteHeader route={route} />
      {route.kind === 'home' && <Home />}
      {route.kind === 'projects' && <ProjectsPage />}
      {route.kind === 'project' && <ProjectPage slug={route.slug} />}
      {route.kind === 'news' && <NewsPage />}
      {route.kind === 'article' && <ArticlePage article={article} />}
      {route.kind === 'about' && <AboutPage />}
      {route.kind === 'privacy' && <PrivacyPage />}
      {route.kind === 'privacy-old' && <PrivacyOldPage id={route.id} />}
      {route.kind === 'write' && <WritePage />}
      {route.kind === 'den' && <DenPage />}
      {route.kind === 'notfound' && <NotFoundPage />}
      <Footer />
    </>
  );
}
