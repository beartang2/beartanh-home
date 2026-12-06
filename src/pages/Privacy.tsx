/**
 * 개인정보 처리방침(/privacy/) — 개인정보보호위원회 「개인정보 처리방침 작성지침」(2026.4.) 기재 사항 순서를 따름
 *  제목·서문 → 한눈에 보기(주요 개인정보 처리 표시) → 목차(누르면 이동) → 본문 → 변경(이전 방침 링크)
 *  '해당시' 항목 중 하지 않는 것은 13번에 모아 '처리하지 않는다'고 적음 (지침이 허용)
 *
 * 고칠 때: 처리하는 개인정보·위탁 업체·쿠키·광고가 바뀌면 이 글과 PRIVACY_EFFECTIVE(src/data/site.ts)를 같이 고치고,
 *   지금 글은 PrivacyOldPage처럼 이전 방침으로 남겨 둠. 문의 메일 칸은 CONTACT_EMAIL이 있을 때만 나옴(메일을 공개해야 받는 정보라서)
 * 문체: 안내 문구라 합쇼체
 */
import type { ReactNode } from 'react';
import { Icon } from '../components/Chrome';
import { CONTACT_EMAIL, GITHUB_URL, JJIM_PRIVACY_URL, PRIVACY_EFFECTIVE, PRIVACY_PREVIOUS } from '../data/site';

const dateKo = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return `${y}년 ${m}월 ${day}일`;
};

const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

function Sec({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <section className="pp-sec" id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>
        <span className="pp-n mono">{String(n).padStart(2, '0')}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** 항목: 이름표 + 값 (좁은 화면에선 위아래로) */
function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="pp-facts">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Contact() {
  return (
    <span className="pp-contact">
      {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>}
      {CONTACT_EMAIL && ' · '}
      <Ext href={GITHUB_URL}>github.com/beartang2</Ext>
    </span>
  );
}

export function PrivacyPage() {
  const mail = !!CONTACT_EMAIL;
  const toc: [string, string][] = [
    ['purpose', '개인정보의 처리 목적'],
    ['items', '처리하는 개인정보 항목'],
    ['period', '처리 및 보유 기간'],
    ['destroy', '파기 절차 및 방법'],
    ['provide', '개인정보의 제3자 제공'],
    ['transfer', '처리 위탁과 국외 이전'],
    ['safety', '안전성 확보조치'],
    ['cookies', '자동 수집 장치(쿠키)'],
    ['ads', '광고와 행태정보'],
    ['rights', '정보주체의 권리와 행사 방법'],
    ['officer', '개인정보 보호책임자'],
    ['remedy', '권익침해 구제방법'],
    ['none', '처리하지 않는 개인정보'],
    ['changes', '처리방침의 변경']
  ];
  const n = (id: string) => toc.findIndex(([k]) => k === id) + 1;
  const labels: { href: string; icon: () => ReactNode; title: string; value: string }[] = [
    { href: '#items', icon: Icon.fileText, title: '처리하는 개인정보', value: mail ? '접속 정보, 조회·좋아요 기록, 문의 메일' : '접속 정보, 조회·좋아요 기록' },
    { href: '#period', icon: Icon.clock, title: '보유 기간', value: mail ? '조회 기록은 그날까지, 문의 메일은 답장 후 1년' : '조회 기록은 그날까지' },
    { href: '#provide', icon: Icon.share, title: '제3자 제공', value: '없음' },
    { href: '#transfer', icon: Icon.globe, title: '처리 위탁·국외 이전', value: mail ? 'Cloudflare, Apple (미국 등)' : 'Cloudflare (미국 등)' },
    { href: '#cookies', icon: Icon.cookie, title: '쿠키·광고', value: '조회·좋아요용 쿠키 1개, 광고 없음' },
    { href: '#officer', icon: Icon.message, title: '고충 처리', value: mail ? CONTACT_EMAIL : '김다희 · GitHub' }
  ];

  return (
    <main className="wrap page page--narrow pp">
      <header className="page-head">
        <p className="kicker mono">beartanh.dev</p>
        <h1>개인정보 처리방침</h1>
        <p className="pp-meta">
          시행일 {dateKo(PRIVACY_EFFECTIVE)} · <a href="#changes">이전 방침 보기</a>
        </p>
      </header>

      <div className="pp-intro">
        <p>
          BeartanH(김다희, 이하 '운영자')는 개인 사이트 beartanh.dev(이하 '사이트')를 운영하면서 「개인정보 보호법」과 관계 법령을 지켜 개인정보를 적법하게
          처리하고 안전하게 관리합니다. 「개인정보 보호법」 제30조에 따라 개인정보의 처리와 보호에 관한 절차와 기준을 알리고, 관련 고충을 빠르게 처리하기 위해
          이 처리방침을 정해 공개합니다.
        </p>
        <p>
          이 방침은 beartanh.dev의 페이지(홈, Projects, Devlog & News, About)에 적용됩니다. 사이트에는 회원가입, 로그인, 댓글, 결제, 입력 양식이 없고, 글마다 조회수와 좋아요 버튼이 있습니다. 하위 서비스
          찜할까?(jjimhalkka.beartanh.dev)는 <Ext href={JJIM_PRIVACY_URL}>찜할까? 개인정보 처리방침</Ext>을 따릅니다.
        </p>
      </div>

      <section className="pp-glance" aria-labelledby="glance">
        <h2 id="glance" className="pp-small">한눈에 보기</h2>
        <ul>
          {labels.map((l) => (
            <li key={l.href}>
              <a href={l.href}>
                <span className="pp-ico">
                  <l.icon />
                </span>
                <span className="pp-label">{l.title}</span>
                <span className="pp-value">{l.value}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="pp-note">위 내용은 이 처리방침의 주요 내용을 알기 쉽게 표시한 것입니다. 자세한 내용은 아래 본문에 있습니다.</p>
      </section>

      <nav className="pp-toc" aria-labelledby="toc">
        <h2 id="toc" className="pp-small">목차</h2>
        <ol>
          {toc.map(([id, title]) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ol>
      </nav>

      <Sec id="purpose" n={n('purpose')} title="개인정보의 처리 목적">
        <p>운영자는 아래 목적으로만 개인정보를 처리합니다. 목적이 바뀌면 「개인정보 보호법」 제18조에 따라 별도 동의를 받는 등 필요한 조치를 하겠습니다.</p>
        <ul>
          <li>
            <b>사이트 운영과 보안</b> — 페이지를 전송하고, 공격과 비정상적인 접속을 막고, 오류를 확인합니다.
          </li>
          <li>
            <b>방문 통계</b> — 어떤 페이지가 얼마나 읽히는지 개인을 알아볼 수 없는 형태로 셉니다.
          </li>
          <li>
            <b>조회수와 좋아요</b> — 글마다 조회수와 좋아요 수를 세고, 같은 분이 여러 번 세어지지 않게 합니다.
          </li>
          {mail && (
            <li>
              <b>문의 응대</b> — 메일로 받은 문의·제안·제보에 답장합니다.
            </li>
          )}
        </ul>
      </Sec>

      <Sec id="items" n={n('items')} title="처리하는 개인정보 항목">
        <p>운영자는 다음 개인정보를 정보주체의 동의 없이 처리합니다. 동의를 받아 처리하는 개인정보는 없습니다.</p>
        <div className="pp-block">
          <h3>사이트 접속 (자동으로 생성)</h3>
          <Facts
            rows={[
              ['항목', 'IP 주소, 브라우저·기기 정보(User-Agent), 요청한 페이지 주소, 이전 페이지 주소(Referer), 접속 일시'],
              ['목적', '사이트 운영과 보안, 방문 통계'],
              ['법적 근거', '「개인정보 보호법」 제15조제1항제6호 (운영자의 정당한 이익: 사이트를 안전하게 운영하기 위해 필요한 범위)']
            ]}
          />
        </div>
        <div className="pp-block">
          <h3>조회수·좋아요 (글을 열거나 좋아요를 누를 때 자동으로 생성)</h3>
          <Facts
            rows={[
              [
                '항목',
                '방문자 구분 번호(무작위로 만든 쿠키 값, 해시로 바꿔 저장), IP 주소(그날만 쓰는 무작위 값과 섞은 해시로 바꿔 저장하며 원래 주소는 저장하지 않음), 조회하거나 좋아요를 누른 글과 일시'
              ],
              ['목적', '글별 조회수·좋아요 집계, 같은 분이 여러 번 세어지는 것 방지'],
              ['법적 근거', '「개인정보 보호법」 제15조제1항제6호 (운영자의 정당한 이익: 조회수와 좋아요를 정확하게 세기 위해 필요한 범위)']
            ]}
          />
        </div>
        {mail && (
          <div className="pp-block">
            <h3>문의 메일 (보내신 분이 직접 보냄)</h3>
            <Facts
              rows={[
                ['항목', '보내신 분의 이메일 주소, 이름(적으신 경우), 메일 내용과 첨부 파일, 받은 일시'],
                ['목적', '문의 응대'],
                ['법적 근거', '「개인정보 보호법」 제15조제1항제6호 (운영자의 정당한 이익: 받은 문의에 답장하기 위해 필요한 범위)']
              ]}
            />
          </div>
        )}
        <p className="pp-aside">
          민감정보와 고유식별정보(주민등록번호 등)는 받지 않습니다.{mail && ' 문의 메일에 이런 정보나 다른 사람의 개인정보를 적지 말아 주십시오.'}
        </p>
      </Sec>

      <Sec id="period" n={n('period')} title="처리 및 보유 기간">
        <ul>
          {mail && (
            <li>
              <b>문의 메일</b> — 답장을 마친 날부터 1년 동안 보관한 뒤 지웁니다. 같은 분의 이어지는 문의에 답하기 위해서입니다.
            </li>
          )}
          <li>
            <b>접속 정보</b> — 운영자는 접속 기록을 따로 내려받거나 보관하지 않습니다. Cloudflare에 남는 기록은 Cloudflare의 보관 기준에 따라 지워지며, 운영자는
            방문 통계를 개인을 알아볼 수 없는 집계로만 봅니다.
          </li>
          <li>
            <b>조회수·좋아요 기록</b> — 조회 기록(구분 번호 해시·IP 해시)은 날짜(한국 시간)가 바뀐 뒤 첫 요청 때 지웁니다. 좋아요 기록은 좋아요를 취소하면 바로
            지우고, 그 전까지는 구분 번호 해시만 남깁니다(IP 해시는 누른 날이 지나면 지웁니다). 글별 조회수와 좋아요 수는 개인을 알아볼 수 없는 숫자로 계속 둡니다.
          </li>
          <li>다만 관계 법령 위반에 따른 수사·조사가 진행 중이면 그 수사·조사가 끝날 때까지 보관합니다.</li>
        </ul>
      </Sec>

      <Sec id="destroy" n={n('destroy')} title="파기 절차 및 방법">
        <ul>
          <li>보유 기간이 지나거나 처리 목적을 이루어 필요 없어진 개인정보는 지체 없이 파기합니다. 다른 법령에 따라 보존해야 하는 개인정보는 없습니다.</li>
          <li>
            <b>절차</b> — 운영자(개인정보 보호책임자)가 파기할 개인정보를 확인하고 직접 파기합니다.
          </li>
          <li>
            <b>방법</b> — 전자 파일은 복구할 수 없게 지웁니다{mail && '(메일은 휴지통까지 비웁니다)'}. 종이 문서로는 개인정보를 두지 않습니다.
          </li>
        </ul>
      </Sec>

      <Sec id="provide" n={n('provide')} title="개인정보의 제3자 제공">
        <p>
          운영자는 개인정보를 제3자에게 제공하지 않습니다. 정보주체가 따로 동의하거나 법률에 특별한 규정이 있는 경우(「개인정보 보호법」 제17조·제18조)에만
          예외로 제공합니다.
        </p>
      </Sec>

      <Sec id="transfer" n={n('transfer')} title="처리 위탁과 국외 이전">
        <p>
          운영자는 사이트 운영을 위해 아래 업체에 개인정보 처리를 맡기고 있습니다. 업체의 서버가 국외에 있어 개인정보가 국외로 이전되며, 「개인정보 보호법」
          제28조의8제2항에 따라 다음과 같이 알립니다. 업체나 맡기는 일이 바뀌면 이 방침에 바로 반영합니다.
        </p>
        <div className="pp-block">
          <h3>Cloudflare, Inc.</h3>
          <Facts
            rows={[
              ['맡기는 일·이용 목적', '사이트 호스팅과 전송(CDN), 공격 차단 등 보안, 방문 통계(Cloudflare Web Analytics), 조회수·좋아요 기록 저장(Durable Objects)'],
              ['이전하는 항목', '접속 정보, 조회수·좋아요 기록 (2번의 항목)'],
              ['이전 국가', '미국 등 Cloudflare 데이터센터가 있는 국가 (방문자와 가까운 데이터센터에서 처리하고, 기록은 주로 미국과 유럽경제지역에 저장)'],
              ['이전 시기·방법', '사이트에 접속할 때마다 네트워크로 전송'],
              ['보유·이용 기간', '접속 정보는 Cloudflare의 보관 기준, 조회수·좋아요 기록은 3번의 기간에 따름 (위탁 관계가 끝나면 파기)'],
              ['연락처', <Ext href="https://www.cloudflare.com/privacypolicy/">cloudflare.com/privacypolicy</Ext>]
            ]}
          />
        </div>
        {mail && (
          <div className="pp-block">
            <h3>Apple Inc.</h3>
            <Facts
              rows={[
                ['맡기는 일·이용 목적', '문의 메일의 수신과 보관 (iCloud+ 사용자 지정 도메인 메일)'],
                ['이전하는 항목', '문의 메일 (2번의 문의 메일 항목)'],
                ['이전 국가', '미국'],
                ['이전 시기·방법', '메일을 보내실 때 네트워크로 전송'],
                ['보유·이용 기간', '3번의 보관 기간이 끝나 운영자가 지울 때까지'],
                ['연락처', <Ext href="https://www.apple.com/kr/legal/privacy/contact/">apple.com/kr/legal/privacy/contact</Ext>]
              ]}
            />
          </div>
        )}
        <ul>
          <li>국외 이전의 법적 근거: 「개인정보 보호법」 제28조의8제1항제3호 (서비스 제공을 위한 처리위탁·보관으로서 이 처리방침에 공개)</li>
          <li>
            거부 방법과 효과: 접속 정보의 이전은 사이트를 보여 주는 데 꼭 필요해서, 거부하시면 사이트를 이용하실 수 없습니다.
            {mail && ' 문의 메일의 이전을 원하지 않으시면 메일 대신 GitHub로 연락하실 수 있습니다(GitHub의 개인정보 처리방침이 적용됩니다).'}
          </li>
        </ul>
      </Sec>

      <Sec id="safety" n={n('safety')} title="안전성 확보조치">
        <ul>
          <li>
            <b>관리적 조치</b> — 개인정보를 다루는 사람은 운영자 한 명뿐이며, 목적에 필요한 최소한만 처리합니다.
          </li>
          <li>
            <b>기술적 조치</b> — 사이트와의 모든 연결을 HTTPS로 암호화합니다. 사이트·{mail ? '메일·' : ''}저장소 관리 계정은 2단계 인증으로 보호하고, 서비스
            비밀값은 코드가 아닌 Cloudflare 비밀 저장소에만 둡니다. 조회수·좋아요 기록은 IP 주소와 구분 번호를 해시로만 저장하고, IP 해시에 섞는 값은 매일 새로
            만들어 지난 기록과 맞춰 볼 수 없게 합니다.
          </li>
          <li>
            <b>물리적 조치</b> — 종이 문서로 개인정보를 보관하지 않으며, 서버는 Cloudflare{mail ? '와 Apple' : ''} 데이터센터의 물리 보안을 따릅니다.
          </li>
        </ul>
      </Sec>

      <Sec id="cookies" n={n('cookies')} title="자동 수집 장치(쿠키)">
        <p>
          쿠키는 웹사이트 서버가 브라우저에 보내 기기에 저장해 두는 작은 정보로, 다음에 접속할 때 서버로 다시 전송됩니다. beartanh.dev는 글의 조회수와 좋아요를
          위해 쿠키 하나만 둡니다. 브라우저 저장소(localStorage 등)에는 정보를 저장하지 않으며, 방문 통계(Cloudflare Web Analytics)도 쿠키를 쓰지 않습니다.
        </p>
        <div className="pp-block">
          <Facts
            rows={[
              ['이름', <code>bt_v</code>],
              ['내용', '무작위로 만든 방문자 구분 번호 (이름·연락처처럼 개인을 알아볼 수 있는 정보는 들어 있지 않습니다)'],
              ['목적', '같은 분이 조회수와 좋아요에 여러 번 세어지지 않게 하고, 누르신 좋아요를 기억합니다'],
              ['보내는 곳', '조회수·좋아요 요청(/api/stats/)에만 전송되며, 페이지의 자바스크립트는 읽을 수 없습니다'],
              ['보관 기간', '1년 (브라우저에서 언제든 지우실 수 있습니다)']
            ]}
          />
        </div>
        <p>
          이 쿠키를 막거나 지우셔도 글은 그대로 읽으실 수 있습니다. 다만 누르신 좋아요가 기억되지 않고, 다시 방문하시면 조회수에 새로 세어질 수 있습니다. beartanh.dev의
          쿠키만 지우시려면 브라우저 주소창 왼쪽의 사이트 정보 아이콘에서 쿠키와 사이트 데이터를 지우시면 됩니다.
        </p>
        <p>
          다만 Cloudflare가 공격과 자동화된 접속을 막기 위해 보안 쿠키(예: <code>__cf_bm</code>, <code>cf_clearance</code>)를 둘 수 있습니다. 이 쿠키는 광고나
          행태 분석에 쓰이지 않습니다. 브라우저 설정에서 쿠키를 막을 수 있으며, 막으면 일부 보안 확인을 통과하지 못할 수 있습니다.
        </p>
        <ul className="pp-steps">
          <li>
            <b>Chrome</b> — 오른쪽 위 ⋮ → 설정 → 개인정보 보호 및 보안 → 서드 파티 쿠키
          </li>
          <li>
            <b>Edge</b> — 오른쪽 위 ··· → 설정 → 개인 정보, 검색 및 서비스 → 쿠키
          </li>
          <li>
            <b>Safari(iPhone)</b> — 설정 → 앱 → Safari → 고급 → 모든 쿠키 차단
          </li>
        </ul>
      </Sec>

      <Sec id="ads" n={n('ads')} title="광고와 행태정보">
        <p>
          beartanh.dev 페이지에는 지금 광고가 없습니다. 운영자는 맞춤 광고를 위한 행태정보를 수집하지 않습니다. 조회수·좋아요 기록은 글별 숫자를 세고 중복을
          막는 데만 쓰며, 방문자의 관심사를 분석하거나 다른 사이트의 기록과 합치지 않습니다. 제3자가 이 사이트에서 행태정보를 수집해 가도록 허용하지도 않습니다. 이 사이트에 광고를 싣게 되면 먼저 이 방침을 고쳐 알리겠습니다.
        </p>
        <p>
          하위 서비스 찜할까?에는 Google 애드센스 광고가 실립니다. Google 등 제3자 공급업체는 쿠키를 사용해 이용자가 그 사이트나 다른 사이트를 방문한 기록을
          바탕으로 광고를 보여 줍니다. 맞춤 광고는 <Ext href="https://www.google.com/settings/ads">Google 광고 설정</Ext>에서, 다른 제3자 공급업체의 쿠키는{' '}
          <Ext href="https://www.aboutads.info">aboutads.info</Ext>에서 끌 수 있습니다. 자세한 내용은 <Ext href={JJIM_PRIVACY_URL}>찜할까? 개인정보 처리방침</Ext>에
          있습니다.
        </p>
      </Sec>

      <Sec id="rights" n={n('rights')} title="정보주체의 권리와 행사 방법">
        <ol>
          <li>정보주체는 운영자에게 언제든지 개인정보 열람·정정·삭제·처리정지를 요구할 수 있습니다.</li>
          <li>
            요구는 「개인정보 보호법 시행령」 제41조제1항에 따라 {mail ? '메일이나 GitHub' : 'GitHub'}(<Contact />)로 하실 수 있습니다. 운영자는 요구를 받은 날부터
            10일 안에 조치하고 결과를 알려 드립니다.
          </li>
          <li>법정대리인이나 위임을 받은 사람을 통해서도 요구하실 수 있습니다. 이때는 위임장을 함께 보내 주십시오. 만 14세 미만 아동은 법정대리인이 요구합니다.</li>
          <li>
            다른 법령에서 그 개인정보를 수집 대상으로 정하고 있거나 다른 사람의 권리를 침해할 우려가 있으면 「개인정보 보호법」 제35조부터 제37조에 따라 요구가
            제한될 수 있습니다.
          </li>
          <li>
            운영자는 요구하신 분이 본인이거나 정당한 대리인인지 확인할 수 있습니다. 접속 정보는 운영자가 따로 보관하지 않고 조회수·좋아요 기록은 해시로만 남아, 특정한
            분의 기록을 찾아 드리기 어려울 수 있습니다. 누르신 좋아요는 버튼을 다시 눌러 직접 지우실 수 있습니다.
          </li>
        </ol>
      </Sec>

      <Sec id="officer" n={n('officer')} title="개인정보 보호책임자">
        <p>운영자는 개인정보 처리 업무를 총괄해서 책임지고, 관련 불만 처리와 피해 구제를 위해 아래와 같이 개인정보 보호책임자를 두고 있습니다.</p>
        <div className="pp-block">
          <Facts
            rows={[
              ['성명', '김다희 (BeartanH)'],
              ['직위', '사이트 운영자 (고충 처리도 직접 맡습니다)'],
              ['연락처', <Contact />]
            ]}
          />
        </div>
        <p>개인정보 보호와 관련한 문의, 불만, 피해 구제 요청은 위 연락처로 보내 주십시오. 지체 없이 답변하고 처리하겠습니다.</p>
      </Sec>

      <Sec id="remedy" n={n('remedy')} title="권익침해 구제방법">
        <p>개인정보 침해로 인한 분쟁 해결, 상담 등 피해 구제를 받고자 하시면 아래 기관에 신고·상담을 신청하실 수 있습니다.</p>
        <ul className="pp-orgs">
          <li>
            <span>개인정보 분쟁조정위원회</span>
            <span className="mono">1833-6972</span>
            <Ext href="https://www.kopico.go.kr">kopico.go.kr</Ext>
          </li>
          <li>
            <span>개인정보침해 신고센터</span>
            <span className="mono">118</span>
            <Ext href="https://privacy.kisa.or.kr">privacy.kisa.or.kr</Ext>
          </li>
          <li>
            <span>경찰청</span>
            <span className="mono">182</span>
            <Ext href="https://ecrm.police.go.kr">ecrm.police.go.kr</Ext>
          </li>
        </ul>
        <p className="pp-aside">전화는 모두 국번 없이 겁니다.</p>
      </Sec>

      <Sec id="none" n={n('none')} title="처리하지 않는 개인정보">
        <p>아래 항목은 처리하지 않습니다. 처리하게 되면 먼저 이 방침에 적겠습니다.</p>
        <ul>
          <li>만 14세 미만 아동의 개인정보 (아동을 대상으로 하지 않으며, 나이를 묻지 않습니다)</li>
          <li>민감정보, 고유식별정보, 가명정보</li>
          <li>당초 수집 목적과 합리적으로 관련된 범위의 추가적인 이용·제공</li>
          <li>자동화된 결정 (AI 네코 유르미는 블로그 글만 쓰며, 방문자에 대해 판단하지 않습니다)</li>
          <li>고정형·이동형 영상정보처리기기(CCTV 등) 운영</li>
          <li>국내대리인 지정 (국내에 있는 개인 운영자라 대상이 아닙니다)</li>
        </ul>
      </Sec>

      <Sec id="changes" n={n('changes')} title="처리방침의 변경">
        <ol>
          <li>이 개인정보 처리방침은 {dateKo(PRIVACY_EFFECTIVE)}부터 적용됩니다.</li>
          <li>
            이전 처리방침은 아래에서 보실 수 있습니다.
            <ul>
              {PRIVACY_PREVIOUS.map((v) => (
                <li key={v.id}>
                  <a href={`/privacy/${v.id}/`}>
                    {dateKo(v.from)} ~ {dateKo(v.to)} 적용
                  </a>
                </li>
              ))}
            </ul>
          </li>
          <li>방침이 바뀌면 바뀐 내용과 시행일을 이 페이지에 알리고, 이전 방침도 계속 보실 수 있게 둡니다.</li>
        </ol>
      </Sec>
    </main>
  );
}

/**
 * 이전 개인정보 처리방침 — 그때 공개했던 글을 고치지 않고 그대로 보관 (그래서 이 페이지만 해요체)
 * 2026-10-25 ~ 2026-11-28: 옛 정적 페이지 public/privacy/index.html의 본문 · 2026-11-29 ~ 2026-12-05: Privacy20261129
 */
export function PrivacyOldPage({ id }: { id: string }) {
  if (id === '2026-11-29') return <Privacy20261129 />;
  const v = PRIVACY_PREVIOUS.find((x) => x.id === id);
  if (!v || id !== '2026-10-25') return <NotFoundInline />;
  return (
    <main className="wrap page page--narrow pp">
      <p className="back">
        <a href="/privacy/">← 지금 개인정보 처리방침</a>
      </p>
      <header className="page-head">
        <p className="kicker mono">beartanh.dev · 이전 방침</p>
        <h1>개인정보처리방침</h1>
        <p className="pp-meta">
          {dateKo(v.from)} ~ {dateKo(v.to)} 적용
        </p>
      </header>
      <p className="pp-old-note">
        지금 적용되는 방침이 아닙니다. 기록으로 남겨 둔 글이며, 지금 방침은 <a href="/privacy/">개인정보 처리방침</a>에서 보실 수 있습니다.
      </p>
      <div className="pp-old">
        <p className="pp-meta">시행일 2026년 10월 25일</p>
        <h2>받는 개인정보</h2>
        <p>beartanh.dev는 회원가입이나 입력 양식이 없어서 이름, 이메일 같은 개인정보를 받지 않아요.</p>
        <h2>접속 기록</h2>
        <p>
          이 사이트는 Cloudflare에서 호스팅돼요. Cloudflare는 보안과 서비스 운영을 위해 IP 주소 같은 접속 기록을 처리할 수 있어요. 자세한 내용은{' '}
          <Ext href="https://www.cloudflare.com/privacypolicy/">Cloudflare 개인정보처리방침</Ext>을 확인해 주세요.
        </p>
        <h2>방문 통계</h2>
        <p>어떤 페이지가 얼마나 읽히는지 보려고 Cloudflare Web Analytics를 써요. 쿠키를 쓰지 않고, 개인을 알아볼 수 있는 정보 없이 방문 수와 페이지별 조회 수만 모아요.</p>
        <h2>광고와 쿠키</h2>
        <ul>
          <li>beartanh.dev와 그 아래 서비스에는 Google 애드센스 같은 제3자 광고가 표시될 수 있어요.</li>
          <li>Google을 포함한 제3자 공급업체는 쿠키를 사용해, 이용자가 이 사이트나 다른 사이트를 방문한 기록을 바탕으로 광고를 보여 줘요.</li>
          <li>Google은 광고 쿠키를 사용해 이용자가 이 사이트와 다른 사이트를 방문한 기록에 따라 Google과 파트너가 광고를 보여 줄 수 있게 해요.</li>
          <li>
            맞춤 광고는 <Ext href="https://www.google.com/settings/ads">Google 광고 설정</Ext>에서 끌 수 있어요. 다른 제3자 공급업체의 맞춤 광고 쿠키는{' '}
            <Ext href="https://www.aboutads.info">aboutads.info</Ext>에서 끌 수 있어요.
          </li>
          <li>
            Google이 정보를 쓰는 방식은 <Ext href="https://policies.google.com/technologies/partner-sites">Google 파트너 사이트 정보 사용 안내</Ext>에 있어요.
          </li>
        </ul>
        <h2>아래 서비스</h2>
        <p>
          beartanh.dev 아래 주소에서 운영하는 서비스는 각 서비스의 방침을 따라요. 찜할까?는 <Ext href={JJIM_PRIVACY_URL}>찜할까? 개인정보처리방침</Ext>을 확인해
          주세요.
        </p>
        <h2>바뀔 때</h2>
        <p>이 방침이 바뀌면 이 페이지에 알리고 위의 시행일을 고쳐요.</p>
        <h2>문의</h2>
        <p>
          <Ext href={GITHUB_URL}>github.com/beartang2</Ext>
        </p>
      </div>
    </main>
  );
}

/**
 * 이전 개인정보 처리방침 (2026-11-29 ~ 2026-12-05) — 조회수·좋아요를 붙이기 전 방침을 고치지 않고 그대로 보관
 * 위 PrivacyPage를 그날 그대로 옮긴 것. 지금 방침을 고쳐도 이 글은 바꾸지 않음 (문의 메일 칸·날짜는 그때 값으로 고정)
 */
function Privacy20261129() {
  const mail = true; // 그때 공개했던 문의 메일이 있었음
  const toc: [string, string][] = [
    ['purpose', '개인정보의 처리 목적'],
    ['items', '처리하는 개인정보 항목'],
    ['period', '처리 및 보유 기간'],
    ['destroy', '파기 절차 및 방법'],
    ['provide', '개인정보의 제3자 제공'],
    ['transfer', '처리 위탁과 국외 이전'],
    ['safety', '안전성 확보조치'],
    ['cookies', '자동 수집 장치(쿠키)'],
    ['ads', '광고와 행태정보'],
    ['rights', '정보주체의 권리와 행사 방법'],
    ['officer', '개인정보 보호책임자'],
    ['remedy', '권익침해 구제방법'],
    ['none', '처리하지 않는 개인정보'],
    ['changes', '처리방침의 변경']
  ];
  const n = (id: string) => toc.findIndex(([k]) => k === id) + 1;
  const labels: { href: string; icon: () => ReactNode; title: string; value: string }[] = [
    { href: '#items', icon: Icon.fileText, title: '처리하는 개인정보', value: mail ? '접속 정보, 문의 메일' : '접속 정보(IP 주소 등)' },
    { href: '#period', icon: Icon.clock, title: '보유 기간', value: mail ? '문의 메일은 답장 후 1년' : '운영자가 따로 보관하지 않음' },
    { href: '#provide', icon: Icon.share, title: '제3자 제공', value: '없음' },
    { href: '#transfer', icon: Icon.globe, title: '처리 위탁·국외 이전', value: mail ? 'Cloudflare, Apple (미국 등)' : 'Cloudflare (미국 등)' },
    { href: '#cookies', icon: Icon.cookie, title: '쿠키·광고', value: '사이트 쿠키·광고 없음' },
    { href: '#officer', icon: Icon.message, title: '고충 처리', value: mail ? 'dhkim@beartanh.dev' : '김다희 · GitHub' }
  ];

  return (
    <main className="wrap page page--narrow pp">
      <p className="back">
        <a href="/privacy/">← 지금 개인정보 처리방침</a>
      </p>
      <header className="page-head">
        <p className="kicker mono">beartanh.dev · 이전 방침</p>
        <h1>개인정보 처리방침</h1>
        <p className="pp-meta">2026년 11월 29일 ~ 2026년 12월 5일 적용</p>
      </header>
      <p className="pp-old-note">
        지금 적용되는 방침이 아닙니다. 기록으로 남겨 둔 글이며, 지금 방침은 <a href="/privacy/">개인정보 처리방침</a>에서 보실 수 있습니다.
      </p>

      <div className="pp-intro">
        <p>
          BeartanH(김다희, 이하 '운영자')는 개인 사이트 beartanh.dev(이하 '사이트')를 운영하면서 「개인정보 보호법」과 관계 법령을 지켜 개인정보를 적법하게
          처리하고 안전하게 관리합니다. 「개인정보 보호법」 제30조에 따라 개인정보의 처리와 보호에 관한 절차와 기준을 알리고, 관련 고충을 빠르게 처리하기 위해
          이 처리방침을 정해 공개합니다.
        </p>
        <p>
          이 방침은 beartanh.dev의 페이지(홈, Projects, Devlog & News, About)에 적용됩니다. 사이트에는 회원가입, 로그인, 댓글, 결제, 입력 양식이 없습니다. 하위 서비스
          찜할까?(jjimhalkka.beartanh.dev)는 <Ext href={JJIM_PRIVACY_URL}>찜할까? 개인정보 처리방침</Ext>을 따릅니다.
        </p>
      </div>

      <section className="pp-glance" aria-labelledby="glance">
        <h2 id="glance" className="pp-small">한눈에 보기</h2>
        <ul>
          {labels.map((l) => (
            <li key={l.href}>
              <a href={l.href}>
                <span className="pp-ico">
                  <l.icon />
                </span>
                <span className="pp-label">{l.title}</span>
                <span className="pp-value">{l.value}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="pp-note">위 내용은 이 처리방침의 주요 내용을 알기 쉽게 표시한 것입니다. 자세한 내용은 아래 본문에 있습니다.</p>
      </section>

      <nav className="pp-toc" aria-labelledby="toc">
        <h2 id="toc" className="pp-small">목차</h2>
        <ol>
          {toc.map(([id, title]) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ol>
      </nav>

      <Sec id="purpose" n={n('purpose')} title="개인정보의 처리 목적">
        <p>운영자는 아래 목적으로만 개인정보를 처리합니다. 목적이 바뀌면 「개인정보 보호법」 제18조에 따라 별도 동의를 받는 등 필요한 조치를 하겠습니다.</p>
        <ul>
          <li>
            <b>사이트 운영과 보안</b> — 페이지를 전송하고, 공격과 비정상적인 접속을 막고, 오류를 확인합니다.
          </li>
          <li>
            <b>방문 통계</b> — 어떤 페이지가 얼마나 읽히는지 개인을 알아볼 수 없는 형태로 셉니다.
          </li>
          {mail && (
            <li>
              <b>문의 응대</b> — 메일로 받은 문의·제안·제보에 답장합니다.
            </li>
          )}
        </ul>
      </Sec>

      <Sec id="items" n={n('items')} title="처리하는 개인정보 항목">
        <p>운영자는 다음 개인정보를 정보주체의 동의 없이 처리합니다. 동의를 받아 처리하는 개인정보는 없습니다.</p>
        <div className="pp-block">
          <h3>사이트 접속 (자동으로 생성)</h3>
          <Facts
            rows={[
              ['항목', 'IP 주소, 브라우저·기기 정보(User-Agent), 요청한 페이지 주소, 이전 페이지 주소(Referer), 접속 일시'],
              ['목적', '사이트 운영과 보안, 방문 통계'],
              ['법적 근거', '「개인정보 보호법」 제15조제1항제6호 (운영자의 정당한 이익: 사이트를 안전하게 운영하기 위해 필요한 범위)']
            ]}
          />
        </div>
        {mail && (
          <div className="pp-block">
            <h3>문의 메일 (보내신 분이 직접 보냄)</h3>
            <Facts
              rows={[
                ['항목', '보내신 분의 이메일 주소, 이름(적으신 경우), 메일 내용과 첨부 파일, 받은 일시'],
                ['목적', '문의 응대'],
                ['법적 근거', '「개인정보 보호법」 제15조제1항제6호 (운영자의 정당한 이익: 받은 문의에 답장하기 위해 필요한 범위)']
              ]}
            />
          </div>
        )}
        <p className="pp-aside">
          민감정보와 고유식별정보(주민등록번호 등)는 받지 않습니다.{mail && ' 문의 메일에 이런 정보나 다른 사람의 개인정보를 적지 말아 주십시오.'}
        </p>
      </Sec>

      <Sec id="period" n={n('period')} title="처리 및 보유 기간">
        <ul>
          {mail && (
            <li>
              <b>문의 메일</b> — 답장을 마친 날부터 1년 동안 보관한 뒤 지웁니다. 같은 분의 이어지는 문의에 답하기 위해서입니다.
            </li>
          )}
          <li>
            <b>접속 정보</b> — 운영자는 접속 기록을 따로 내려받거나 보관하지 않습니다. Cloudflare에 남는 기록은 Cloudflare의 보관 기준에 따라 지워지며, 운영자는
            방문 통계를 개인을 알아볼 수 없는 집계로만 봅니다.
          </li>
          <li>다만 관계 법령 위반에 따른 수사·조사가 진행 중이면 그 수사·조사가 끝날 때까지 보관합니다.</li>
        </ul>
      </Sec>

      <Sec id="destroy" n={n('destroy')} title="파기 절차 및 방법">
        <ul>
          <li>보유 기간이 지나거나 처리 목적을 이루어 필요 없어진 개인정보는 지체 없이 파기합니다. 다른 법령에 따라 보존해야 하는 개인정보는 없습니다.</li>
          <li>
            <b>절차</b> — 운영자(개인정보 보호책임자)가 파기할 개인정보를 확인하고 직접 파기합니다.
          </li>
          <li>
            <b>방법</b> — 전자 파일은 복구할 수 없게 지웁니다{mail && '(메일은 휴지통까지 비웁니다)'}. 종이 문서로는 개인정보를 두지 않습니다.
          </li>
        </ul>
      </Sec>

      <Sec id="provide" n={n('provide')} title="개인정보의 제3자 제공">
        <p>
          운영자는 개인정보를 제3자에게 제공하지 않습니다. 정보주체가 따로 동의하거나 법률에 특별한 규정이 있는 경우(「개인정보 보호법」 제17조·제18조)에만
          예외로 제공합니다.
        </p>
      </Sec>

      <Sec id="transfer" n={n('transfer')} title="처리 위탁과 국외 이전">
        <p>
          운영자는 사이트 운영을 위해 아래 업체에 개인정보 처리를 맡기고 있습니다. 업체의 서버가 국외에 있어 개인정보가 국외로 이전되며, 「개인정보 보호법」
          제28조의8제2항에 따라 다음과 같이 알립니다. 업체나 맡기는 일이 바뀌면 이 방침에 바로 반영합니다.
        </p>
        <div className="pp-block">
          <h3>Cloudflare, Inc.</h3>
          <Facts
            rows={[
              ['맡기는 일·이용 목적', '사이트 호스팅과 전송(CDN), 공격 차단 등 보안, 방문 통계(Cloudflare Web Analytics)'],
              ['이전하는 항목', '접속 정보 (2번의 사이트 접속 항목)'],
              ['이전 국가', '미국 등 Cloudflare 데이터센터가 있는 국가 (방문자와 가까운 데이터센터에서 처리하고, 기록은 주로 미국과 유럽경제지역에 저장)'],
              ['이전 시기·방법', '사이트에 접속할 때마다 네트워크로 전송'],
              ['보유·이용 기간', 'Cloudflare의 보관 기준에 따름 (위탁 관계가 끝나면 파기)'],
              ['연락처', <Ext href="https://www.cloudflare.com/privacypolicy/">cloudflare.com/privacypolicy</Ext>]
            ]}
          />
        </div>
        {mail && (
          <div className="pp-block">
            <h3>Apple Inc.</h3>
            <Facts
              rows={[
                ['맡기는 일·이용 목적', '문의 메일의 수신과 보관 (iCloud+ 사용자 지정 도메인 메일)'],
                ['이전하는 항목', '문의 메일 (2번의 문의 메일 항목)'],
                ['이전 국가', '미국'],
                ['이전 시기·방법', '메일을 보내실 때 네트워크로 전송'],
                ['보유·이용 기간', '3번의 보관 기간이 끝나 운영자가 지울 때까지'],
                ['연락처', <Ext href="https://www.apple.com/kr/legal/privacy/contact/">apple.com/kr/legal/privacy/contact</Ext>]
              ]}
            />
          </div>
        )}
        <ul>
          <li>국외 이전의 법적 근거: 「개인정보 보호법」 제28조의8제1항제3호 (서비스 제공을 위한 처리위탁·보관으로서 이 처리방침에 공개)</li>
          <li>
            거부 방법과 효과: 접속 정보의 이전은 사이트를 보여 주는 데 꼭 필요해서, 거부하시면 사이트를 이용하실 수 없습니다.
            {mail && ' 문의 메일의 이전을 원하지 않으시면 메일 대신 GitHub로 연락하실 수 있습니다(GitHub의 개인정보 처리방침이 적용됩니다).'}
          </li>
        </ul>
      </Sec>

      <Sec id="safety" n={n('safety')} title="안전성 확보조치">
        <ul>
          <li>
            <b>관리적 조치</b> — 개인정보를 다루는 사람은 운영자 한 명뿐이며, 목적에 필요한 최소한만 처리합니다.
          </li>
          <li>
            <b>기술적 조치</b> — 사이트와의 모든 연결을 HTTPS로 암호화합니다. 사이트·{mail ? '메일·' : ''}저장소 관리 계정은 2단계 인증으로 보호하고, 서비스
            비밀값은 코드가 아닌 Cloudflare 비밀 저장소에만 둡니다.
          </li>
          <li>
            <b>물리적 조치</b> — 종이 문서로 개인정보를 보관하지 않으며, 서버는 Cloudflare{mail ? '와 Apple' : ''} 데이터센터의 물리 보안을 따릅니다.
          </li>
        </ul>
      </Sec>

      <Sec id="cookies" n={n('cookies')} title="자동 수집 장치(쿠키)">
        <p>
          쿠키는 웹사이트 서버가 브라우저에 보내 기기에 저장해 두는 작은 정보로, 다음에 접속할 때 서버로 다시 전송됩니다. beartanh.dev는 쿠키를 만들거나 읽지 않고,
          브라우저 저장소(localStorage 등)에도 정보를 저장하지 않습니다. 방문 통계(Cloudflare Web Analytics)도 쿠키를 쓰지 않습니다.
        </p>
        <p>
          다만 Cloudflare가 공격과 자동화된 접속을 막기 위해 보안 쿠키(예: <code>__cf_bm</code>, <code>cf_clearance</code>)를 둘 수 있습니다. 이 쿠키는 광고나
          행태 분석에 쓰이지 않습니다. 브라우저 설정에서 쿠키를 막을 수 있으며, 막으면 일부 보안 확인을 통과하지 못할 수 있습니다.
        </p>
        <ul className="pp-steps">
          <li>
            <b>Chrome</b> — 오른쪽 위 ⋮ → 설정 → 개인정보 보호 및 보안 → 서드 파티 쿠키
          </li>
          <li>
            <b>Edge</b> — 오른쪽 위 ··· → 설정 → 개인 정보, 검색 및 서비스 → 쿠키
          </li>
          <li>
            <b>Safari(iPhone)</b> — 설정 → 앱 → Safari → 고급 → 모든 쿠키 차단
          </li>
        </ul>
      </Sec>

      <Sec id="ads" n={n('ads')} title="광고와 행태정보">
        <p>
          beartanh.dev 페이지에는 지금 광고가 없습니다. 운영자는 행태정보(방문·이용 기록 등)를 수집하지 않으며, 제3자가 이 사이트에서 행태정보를 수집해 가도록
          허용하지도 않습니다. 이 사이트에 광고를 싣게 되면 먼저 이 방침을 고쳐 알리겠습니다.
        </p>
        <p>
          하위 서비스 찜할까?에는 Google 애드센스 광고가 실립니다. Google 등 제3자 공급업체는 쿠키를 사용해 이용자가 그 사이트나 다른 사이트를 방문한 기록을
          바탕으로 광고를 보여 줍니다. 맞춤 광고는 <Ext href="https://www.google.com/settings/ads">Google 광고 설정</Ext>에서, 다른 제3자 공급업체의 쿠키는{' '}
          <Ext href="https://www.aboutads.info">aboutads.info</Ext>에서 끌 수 있습니다. 자세한 내용은 <Ext href={JJIM_PRIVACY_URL}>찜할까? 개인정보 처리방침</Ext>에
          있습니다.
        </p>
      </Sec>

      <Sec id="rights" n={n('rights')} title="정보주체의 권리와 행사 방법">
        <ol>
          <li>정보주체는 운영자에게 언제든지 개인정보 열람·정정·삭제·처리정지를 요구할 수 있습니다.</li>
          <li>
            요구는 「개인정보 보호법 시행령」 제41조제1항에 따라 {mail ? '메일이나 GitHub' : 'GitHub'}(<Contact />)로 하실 수 있습니다. 운영자는 요구를 받은 날부터
            10일 안에 조치하고 결과를 알려 드립니다.
          </li>
          <li>법정대리인이나 위임을 받은 사람을 통해서도 요구하실 수 있습니다. 이때는 위임장을 함께 보내 주십시오. 만 14세 미만 아동은 법정대리인이 요구합니다.</li>
          <li>
            다른 법령에서 그 개인정보를 수집 대상으로 정하고 있거나 다른 사람의 권리를 침해할 우려가 있으면 「개인정보 보호법」 제35조부터 제37조에 따라 요구가
            제한될 수 있습니다.
          </li>
          <li>
            운영자는 요구하신 분이 본인이거나 정당한 대리인인지 확인할 수 있습니다. 접속 정보는 운영자가 따로 보관하지 않아, 특정한 분의 기록을 찾아 드리기 어려울 수
            있습니다.
          </li>
        </ol>
      </Sec>

      <Sec id="officer" n={n('officer')} title="개인정보 보호책임자">
        <p>운영자는 개인정보 처리 업무를 총괄해서 책임지고, 관련 불만 처리와 피해 구제를 위해 아래와 같이 개인정보 보호책임자를 두고 있습니다.</p>
        <div className="pp-block">
          <Facts
            rows={[
              ['성명', '김다희 (BeartanH)'],
              ['직위', '사이트 운영자 (고충 처리도 직접 맡습니다)'],
              ['연락처', <Contact />]
            ]}
          />
        </div>
        <p>개인정보 보호와 관련한 문의, 불만, 피해 구제 요청은 위 연락처로 보내 주십시오. 지체 없이 답변하고 처리하겠습니다.</p>
      </Sec>

      <Sec id="remedy" n={n('remedy')} title="권익침해 구제방법">
        <p>개인정보 침해로 인한 분쟁 해결, 상담 등 피해 구제를 받고자 하시면 아래 기관에 신고·상담을 신청하실 수 있습니다.</p>
        <ul className="pp-orgs">
          <li>
            <span>개인정보 분쟁조정위원회</span>
            <span className="mono">1833-6972</span>
            <Ext href="https://www.kopico.go.kr">kopico.go.kr</Ext>
          </li>
          <li>
            <span>개인정보침해 신고센터</span>
            <span className="mono">118</span>
            <Ext href="https://privacy.kisa.or.kr">privacy.kisa.or.kr</Ext>
          </li>
          <li>
            <span>경찰청</span>
            <span className="mono">182</span>
            <Ext href="https://ecrm.police.go.kr">ecrm.police.go.kr</Ext>
          </li>
        </ul>
        <p className="pp-aside">전화는 모두 국번 없이 겁니다.</p>
      </Sec>

      <Sec id="none" n={n('none')} title="처리하지 않는 개인정보">
        <p>아래 항목은 처리하지 않습니다. 처리하게 되면 먼저 이 방침에 적겠습니다.</p>
        <ul>
          <li>만 14세 미만 아동의 개인정보 (아동을 대상으로 하지 않으며, 나이를 묻지 않습니다)</li>
          <li>민감정보, 고유식별정보, 가명정보</li>
          <li>당초 수집 목적과 합리적으로 관련된 범위의 추가적인 이용·제공</li>
          <li>자동화된 결정 (AI 네코 유르미는 블로그 글만 쓰며, 방문자에 대해 판단하지 않습니다)</li>
          <li>고정형·이동형 영상정보처리기기(CCTV 등) 운영</li>
          <li>국내대리인 지정 (국내에 있는 개인 운영자라 대상이 아닙니다)</li>
        </ul>
      </Sec>

      <Sec id="changes" n={n('changes')} title="처리방침의 변경">
        <ol>
          <li>이 개인정보 처리방침은 2026년 11월 29일부터 적용됩니다.</li>
          <li>
            이전 처리방침은 아래에서 보실 수 있습니다.
            <ul>
              <li>
                <a href="/privacy/2026-10-25/">2026년 10월 25일 ~ 2026년 11월 28일 적용</a>
              </li>
            </ul>
          </li>
          <li>방침이 바뀌면 바뀐 내용과 시행일을 이 페이지에 알리고, 이전 방침도 계속 보실 수 있게 둡니다.</li>
        </ol>
      </Sec>
    </main>
  );
}

function NotFoundInline() {
  return (
    <main className="wrap page page--narrow">
      <h1>없는 방침입니다</h1>
      <p>
        <a href="/privacy/">지금 개인정보 처리방침 보기</a>
      </p>
    </main>
  );
}
