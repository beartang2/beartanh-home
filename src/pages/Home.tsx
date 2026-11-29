/**
 * 홈: Hello, World! + 곰(누르면 한마디) → 흐르는 로고 바(유리) → 쓰는 기술(분야 탭) → 프로젝트 → 최근 글
 * 본문은 카드 없이 플랫하게, 유리 질감은 도구(버튼·탭·로고 바)에만
 */
import newsIndex from 'virtual:news-index';
import BearToy from '../components/BearToy';
import { Icon, SectionHead } from '../components/Chrome';
import Glyph from '../components/Glyph';
import StackTabs from '../components/StackTabs';
import { PostRow, PostsEmpty, ProjectRow } from '../components/Tiles';
import LogoLoop, { type LogoItem } from '../components/reactbits/LogoLoop/LogoLoop';
import { projectsNewest } from '../data/projects';
import { stackAll } from '../data/stack';

const logos: LogoItem[] = stackAll.map((s) => ({
  node: (
    <span className="loop-item">
      <Glyph icon={s.icon} size={22} tone="mono" />
      {s.name}
    </span>
  ),
  title: s.name,
  ariaLabel: s.name
}));

export default function Home() {
  const posts = newsIndex.slice(0, 3);
  return (
    <main>
      <section className="hero wrap" aria-labelledby="hello">
        <div className="hero-text">
          <p className="kicker mono rise">BeartanH · 다희</p>
          <h1 id="hello" className="hello rise" style={{ animationDelay: '.08s' }}>
            Hello, World!<span className="caret" aria-hidden="true" />
          </h1>
          <p className="built rise" style={{ animationDelay: '.16s' }}>
            Built from ideas.
          </p>
          <p className="lead rise" style={{ animationDelay: '.24s' }}>
            게임과 웹 서비스를 만드는 개발자 다희입니다. 떠오른 아이디어를 직접 만들고, 운영합니다.
          </p>
          <p className="cta rise" style={{ animationDelay: '.32s' }}>
            <a className="btn btn--primary" href="/projects/">
              프로젝트 보기 <Icon.arrowRight />
            </a>
            <a className="btn glass" href="/news/">
              최근 글
            </a>
          </p>
        </div>
        <BearToy />
      </section>

      <div className="wrap">
        <div className="loop-bar glass">
          <LogoLoop logos={logos} speed={36} gap={40} logoHeight={22} pauseOnHover ariaLabel="다루는 기술" />
        </div>
      </div>

      <section className="wrap sec" aria-labelledby="stack">
        <SectionHead id="stack" title="쓰는 기술" sub="분야별로 정리했습니다." />
        <StackTabs />
      </section>

      <section className="wrap sec" aria-labelledby="projects">
        <SectionHead id="projects" title="프로젝트" sub="직접 만들고 운영하는 서비스와 게임입니다." more={{ href: '/projects/', label: '모두 보기' }} />
        <div className="rows">
          {projectsNewest.slice(0, 4).map((p) => (
            <ProjectRow key={p.slug} p={p} />
          ))}
        </div>
      </section>

      <section className="wrap sec" aria-labelledby="posts">
        <SectionHead
          id="posts"
          title="최근 글"
          sub="다희가 쓰는 개발 이야기와, AI 비서 네코가 고른 게임·AI 소식입니다."
          more={posts.length ? { href: '/news/', label: '모두 보기' } : undefined}
        />
        {posts.length ? (
          <div className="rows">
            {posts.map((n) => (
              <PostRow key={n.id} n={n} />
            ))}
          </div>
        ) : (
          <PostsEmpty />
        )}
      </section>
    </main>
  );
}
