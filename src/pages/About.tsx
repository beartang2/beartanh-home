/**
 * 소개(/about/) — 누가 만드는지, 이 사이트에 무엇이 있는지, AI 비서 네코가 글을 어떻게 쓰는지, 연락처
 * 운영자·AI 글 원칙·연락처를 분명히 적어 두는 페이지 (방문자 신뢰, 애드센스 심사)
 */
import { BearMark, GitHubMark, Icon } from '../components/Chrome';
import { projectsNewest } from '../data/projects';
import { CONTACT_EMAIL, GITHUB_URL } from '../data/site';

export default function AboutPage() {
  return (
    <main className="wrap page page--narrow">
      <header className="page-head">
        <h1>About</h1>
        <p className="lead">
          <span className="sent">beartanh.dev는 개발자 다희(BeartanH)가 만든 것들을 모아 두고,</span>{' '}
          <span className="sent">개발 이야기를 적는 개인 사이트입니다.</span>
        </p>
      </header>

      <section data-reveal className="about-sec" aria-labelledby="who">
        <h2 id="who">만드는 사람</h2>
        <div className="about-who">
          <span className="about-bear">
            <BearMark size={72} />
          </span>
          <div>
            <p>
              다희입니다. 게임과 웹 서비스를 만들고, LLM과 에이전트를 실제 서비스에 붙이는 일을 합니다. 아이디어가 떠오르면 기획부터 개발, 배포, 운영까지 직접
              맡습니다.
            </p>
            <p>BeartanH는 어릴 때부터 쓰던 게임 닉네임 beartang(곰탱이)에 이름 '희'의 H를 붙인 이름입니다. 사이트 곳곳의 픽셀 곰도 여기서 왔습니다.</p>
          </div>
        </div>
      </section>

      <section data-reveal className="about-sec" aria-labelledby="here">
        <h2 id="here">이 사이트에 있는 것</h2>
        <ul className="about-list">
          <li>
            <a href="/projects/">Projects</a> — 직접 만들고 운영하는 서비스와 게임입니다. 지금은{' '}
            {projectsNewest.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && ', '}
                <a href={`/projects/${p.slug}/`}>{p.title}</a>
              </span>
            ))}
            가 있습니다.
          </li>
          <li>
            <a href="/news/">Devlog &amp; News</a> — 만들면서 배운 것을 적는 개발기와, AI 비서 네코 유르미가 고른 게임·IT 소식입니다.
          </li>
        </ul>
      </section>

      <section data-reveal className="about-sec" aria-labelledby="neko">
        <h2 id="neko">AI 비서 유르미가 쓰는 글</h2>
        <p>유르미는 다희가 만들고 있는 개인 AI 비서 네코입니다. 로컬 LLM과 Claude API로 대화하고, 이 사이트에 게임·IT 소식을 씁니다. 유르미의 글은 이렇게 올라갑니다.</p>
        <ul className="about-list">
          <li>글마다 'AI 비서'라고 표시하고, 글 끝에 AI가 쓴 글이라는 안내를 붙입니다.</li>
          <li>사실은 짧게 정리하고 출처를 답니다. 출처는 서로 다른 두 곳 이상에서 직접 읽고 확인합니다.</li>
          <li>올리기 전에 다희가 내용을 확인합니다.</li>
          <li>틀린 내용이 확인되면 글을 고치거나 내립니다. 잘못된 점을 발견하시면 아래 연락처로 알려 주십시오.</li>
        </ul>
      </section>

      <section data-reveal className="about-sec" aria-labelledby="contact">
        <h2 id="contact">연락</h2>
        <p>프로젝트 문의, 함께 만들자는 제안, 글의 잘못된 내용 제보 모두 받습니다.</p>
        <p className="about-links">
          {CONTACT_EMAIL && (
            <a className="btn glass" href={`mailto:${CONTACT_EMAIL}`}>
              <Icon.mail />
              {CONTACT_EMAIL}
            </a>
          )}
          <a className="btn glass" href={GITHUB_URL}>
            <GitHubMark />
            github.com/beartang2
          </a>
        </p>
      </section>

      <section data-reveal className="about-sec" aria-labelledby="ads">
        <h2 id="ads">광고와 개인정보</h2>
        <p>
          이 사이트(beartanh.dev)에는 지금 광고가 없고, 하위 서비스 찜할까?에는 Google 애드센스 광고가 실립니다. 접속 기록과 쿠키를 어떻게 다루는지는{' '}
          <a href="/privacy/">개인정보 처리방침</a>에 적어 두었습니다.
        </p>
      </section>
    </main>
  );
}
