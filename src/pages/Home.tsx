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
            <span className="sent">게임과 웹 서비스를 만드는 개발자 다희입니다.</span> <span className="sent">떠오른 아이디어를 직접 만들고, 운영합니다.</span>
          </p>
          <p className="cta rise" style={{ animationDelay: '.32s' }}>
            <a className="btn btn--primary" href="/projects/">
              View projects <Icon.arrowRight />
            </a>
            <a className="btn glass" href="/news/">
              Devlog &amp; News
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

      <section className="wrap sec" aria-labelledby="stack" data-reveal>
        <SectionHead id="stack" title="Stack" sub="게임부터 서버와 AI까지, 직접 만들 때 쓰는 기술입니다." />
        <StackTabs />
      </section>

      <section className="wrap sec" aria-labelledby="projects" data-reveal>
        <SectionHead id="projects" title="Projects" sub="아이디어에서 시작해 지금도 운영하고 있는 서비스와 게임입니다." more={{ href: '/projects/', label: 'View all' }} />
        <div className="rows">
          {projectsNewest.slice(0, 4).map((p, i) => (
            <ProjectRow key={p.slug} p={p} i={i} />
          ))}
        </div>
      </section>

      <section className="wrap sec" aria-labelledby="posts" data-reveal>
        <SectionHead
          id="posts"
          title="Devlog & News"
          sub="만들면서 배운 것을 적는 개발기와, AI 네코 유르미가 고른 게임·IT 소식입니다."
          more={posts.length ? { href: '/news/', label: 'View all' } : undefined}
        />
        {posts.length ? (
          // 넓은 화면은 줄 목록, 좁은 화면(폰 세로)은 카드 (styles.css .rows--posts)
          <div className="rows rows--posts">
            {posts.map((n, i) => (
              <PostRow key={n.id} n={n} i={i} />
            ))}
          </div>
        ) : (
          <PostsEmpty />
        )}
      </section>
    </main>
  );
}
