/**
 * 프로젝트 목록(/projects/)과 상세(/projects/<slug>/)
 * 목록은 홈과 같은 플랫한 줄. 상세는 큰 그림 → 이름·한 줄 → 만든 이유·동작 방식·지금 → 쓴 기술 → 다른 프로젝트
 * (상세는 나중에 애플 서비스 소개 페이지처럼 크게 다시 만들 예정)
 */
import { Icon } from '../components/Chrome';
import { ProjectRow, ProjectThumb, StatusDot } from '../components/Tiles';
import { findProject, projectsNewest } from '../data/projects';

export function ProjectsPage() {
  return (
    <main className="wrap page">
      <header className="page-head">
        <h1>Projects</h1>
        <p className="lead">
          <span className="sent">아이디어에서 시작해 지금도 운영하고 있는 것들입니다.</span>{' '}
          <span className="sent">누르면 왜 만들었는지, 어떻게 동작하는지 볼 수 있습니다.</span>
        </p>
      </header>
      <div className="rows">
        {projectsNewest.map((p) => (
          <ProjectRow key={p.slug} p={p} headingLevel={2} />
        ))}
      </div>
    </main>
  );
}

function Prose({ title, paras }: { title: string; paras: string[] }) {
  if (!paras.length) return null;
  return (
    <section className="detail-sec">
      <h2>{title}</h2>
      {paras.map((t, i) => (
        <p key={i}>{t}</p>
      ))}
    </section>
  );
}

export function ProjectPage({ slug }: { slug: string }) {
  const p = findProject(slug);
  if (!p) {
    return (
      <main className="wrap page">
        <h1>프로젝트를 찾을 수 없습니다</h1>
        <p>
          <a href="/projects/">프로젝트 목록으로</a>
        </p>
      </main>
    );
  }
  const others = projectsNewest.filter((x) => x.slug !== p.slug).slice(0, 3);
  const host = p.url ? new URL(p.url).host : null;
  return (
    <main className="wrap page page--narrow">
      <p className="back">
        <a href="/projects/">← Projects</a>
      </p>
      <article className="detail">
        <ProjectThumb p={p} large />
        <header className="detail-head">
          <p className="detail-meta">
            <StatusDot p={p} />
            <span className="mono">{p.date}</span>
          </p>
          <h1>{p.title}</h1>
          <p className="lead">{p.tagline}</p>
          {p.url && host && (
            <p className="cta">
              <a className="btn btn--primary" href={p.url}>
                {host} 열기 <Icon.arrowUpRight />
              </a>
            </p>
          )}
        </header>
        <p className="detail-summary">{p.summary}</p>
        <Prose title="만든 이유" paras={p.why} />
        <Prose title="동작 방식" paras={p.how} />
        <Prose title="지금" paras={p.now} />
        <section className="detail-sec">
          <h2>쓴 기술</h2>
          <ul className="chips">
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      </article>
      {others.length > 0 && (
        <section className="sec" aria-labelledby="others">
          <div className="sec-head">
            <h2 id="others">More projects</h2>
          </div>
          <div className="rows">
            {others.map((o) => (
              <ProjectRow key={o.slug} p={o} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
