/**
 * 홈 첫 화면의 곰 — 누르면 반짝이면서 곰이 개발자 밈 한 줄로 바뀌고, 다시 누르면 다른 모습(선글라스·볼터치·윙크)의 곰으로 돌아옵니다
 *  - 밈은 MEMES에서 고름. 한 바퀴 다 볼 때까지 겹치지 않게 섞어 둔 순서대로(덱) 꺼내고, 다 쓰면 다시 섞음
 *  - 글은 직접 줄을 나누지 않음(화면 폭에 맞춰 자연스럽게). 코드는 세미콜론에서만 줄을 바꾸고 그 밖에는 바꾸지 않음
 *  - 처음 화면은 서버·브라우저가 같게: 기본 곰. 무작위는 누른 뒤에만
 *  - n(누른 횟수)을 key로 써서 누를 때마다 바뀌는 애니메이션을 처음부터 다시 (styles.css .morph·.spark)
 *  - 바뀐 글은 화면 읽기 프로그램에도 읽힘(aria-live). 동작 줄이기 설정이면 움직임 없이 바뀌기만
 *  - 좁은 화면(860px 이하)에선 곰이 'Hello, World!' 위 작은 로고가 되고, 글은 곰 옆 말풍선으로 (styles.css)
 *    → 곰은 글 모드에서도 늘 그려 두고, 넓은 화면에서만 글 모드일 때 숨김 (.is-text .bear-body)
 */
import { useRef, useState, type CSSProperties } from 'react';
import { BearMark, type BearLook } from './Chrome';

interface Meme {
  text: string;
  code?: boolean;
}

const MEMES: Meme[] = [
  // 말
  { text: '제 컴퓨터에서는 잘 됩니다.' },
  { text: '금요일 배포는 하지 않습니다.' },
  { text: '버그가 아니라 기능입니다.' },
  { text: '이 코드는 건드리지 마십시오. 왜 되는지 아무도 모릅니다.' },
  { text: '버그 99개 중 하나를 고쳤더니, 버그가 127개가 되었습니다.' },
  { text: '어제의 제가 짠 코드를 오늘의 제가 이해하지 못합니다.' },
  { text: '주석에는 "나중에 고침"이라고 적혀 있습니다. 3년 전 주석입니다.' },
  { text: '캐시는 지워 보셨습니까?' },
  { text: '껐다 켜 보셨습니까?' },
  { text: '됐습니다. 왜 됐는지는 모릅니다.' },
  { text: '안 됩니다. 왜 안 되는지도 모릅니다.' },
  { text: '5분이면 끝납니다. (3시간 전)' },
  { text: '코드 리뷰 결과: 좋아 보입니다. (안 읽었습니다)' },
  { text: '최종, 진짜 최종, 최종의 최종, 이게 진짜 최종.' },
  { text: '변수 이름 짓는 데 한 시간이 걸렸습니다.' },
  { text: '로그를 찍어 보니 다 정상입니다. 그런데 안 됩니다.' },
  { text: '기획이 바뀌었습니다. 처음 기획으로.' },
  { text: '이 버그는 제 컴퓨터에서 재현되지 않습니다.' },
  { text: '코드는 거짓말을 하지 않습니다. 주석은 합니다.' },
  { text: '세상에는 10종류의 사람이 있습니다. 이진수를 아는 사람과 모르는 사람.' },
  { text: '에러 메시지를 검색했더니 제가 쓴 질문이 나왔습니다. 답은 없습니다.' },
  { text: '깃 충돌을 해결했습니다. 둘 다 지웠습니다.' },
  { text: '"잠깐만 보면 됩니다"라고 말한 지 세 시간째입니다.' },
  { text: '이건 임시 코드입니다. (3년째 운영 중)' },
  { text: '테스트 코드는 다음 스프린트에 쓰겠습니다.' },
  { text: 'node_modules가 우주에서 가장 무거운 물체입니다.' },
  { text: '노트북 팬이 이륙 준비를 마쳤습니다.' },
  { text: '일단 돌아가게 만들고, 리팩터링은 다음에.' },
  { text: '오늘의 야근 원인: 세미콜론 하나.' },
  { text: '커밋 메시지: "수정" (47개째)' },
  { text: '배포 버튼을 누르고 바로 퇴근하지 않습니다.' },
  { text: '문서가 없는 코드도 싫고, 문서를 쓰는 것도 싫습니다.' },
  { text: '고양이가 키보드를 밟았더니 빌드가 성공했습니다.' },
  { text: '오늘 고친 버그는 어제 제가 만든 버그입니다.' },
  { text: '"간단한 수정"은 간단하지 않습니다.' },
  { text: '새벽 2시의 코드는 아침 9시에 다시 봅니다.' },
  { text: '자동화하는 데 사흘, 손으로 하면 10분.' },
  { text: '빌드가 도는 동안은 쉬는 시간입니다.' },
  // 코드 (세미콜론에서만 줄을 바꿈)
  { text: "console.log('여기까지는 옴');", code: true },
  { text: "console.log('1');console.log('2');console.log('왜 3이 안 나와');", code: true },
  { text: 'git commit -m "진짜 마지막 수정"', code: true },
  { text: 'git push --force', code: true },
  { text: 'rm -rf node_modules;npm install;', code: true },
  { text: 'coffee();code();sleep(0);', code: true },
  { text: 'const deadline = yesterday;', code: true },
  { text: 'deploy();pray();', code: true },
  { text: 'Ctrl+C;Ctrl+V;', code: true },
  { text: 'SELECT * FROM bugs WHERE fixed = 1;', code: true },
  { text: '// TODO: 나중에 고치기', code: true },
  { text: 'if (worksOnMyMachine) ship();', code: true },
  { text: 'let todayTasks = yesterdayTasks;', code: true },
  { text: "return '일단 됩니다';", code: true }
];

const LOOKS: BearLook[] = ['plain', 'shades', 'blush', 'wink'];

/** 코드는 세미콜론 뒤에서만 줄을 나눔 */
const codeLines = (t: string) =>
  t
    .split(/(?<=;)/)
    .map((l) => l.trim())
    .filter(Boolean);

/** 글자 크기: 글은 전체 길이로, 코드는 가장 긴 줄로 (곰 자리 안에 들어가게) */
function sizeOf(m: Meme): string {
  if (m.code) {
    const n = Math.max(...codeLines(m.text).map((l) => [...l].length));
    return n <= 22 ? 'quote--l' : n <= 30 ? 'quote--m' : 'quote--s';
  }
  const n = [...m.text].length;
  return n <= 16 ? 'quote--l' : n <= 34 ? 'quote--m' : 'quote--s';
}

function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315];

interface Toy {
  mode: 'bear' | 'text';
  look: BearLook;
  meme: Meme | null;
  n: number;
}

export default function BearToy() {
  const [s, setS] = useState<Toy>({ mode: 'bear', look: 'plain', meme: null, n: 0 });
  const deck = useRef<number[]>([]);

  const draw = (): Meme => {
    if (!deck.current.length) deck.current = shuffled(MEMES.length);
    return MEMES[deck.current.pop()!]!;
  };

  const poke = () => {
    if (s.mode === 'bear') {
      setS({ mode: 'text', look: s.look, meme: draw(), n: s.n + 1 });
    } else {
      const looks = LOOKS.filter((l) => l !== s.look);
      setS({ mode: 'bear', look: looks[Math.floor(Math.random() * looks.length)]!, meme: s.meme, n: s.n + 1 });
    }
  };

  const meme = s.mode === 'text' ? s.meme : null;

  return (
    <div className={meme ? 'bear-toy is-text' : 'bear-toy'}>
      <button type="button" className="bear-btn" onClick={poke} aria-label={s.mode === 'bear' ? '곰 누르기: 개발자 밈 보기' : '다시 곰으로'}>
        <span className="stage">
          <span className="bear-slot">
            <span key={s.n} className={s.n ? 'morph bear-body' : 'bear-body'}>
              <BearMark size={220} look={s.look} className="bear bear--big" />
            </span>
            {s.n > 0 && (
              <span key={`s${s.n}`} className="sparks" aria-hidden="true">
                {SPARKS.map((deg, i) => (
                  <i key={deg} className="spark" style={{ '--a': `${deg + 10}deg`, '--d': `${i % 2 ? 120 : 150}px` } as CSSProperties} />
                ))}
              </span>
            )}
          </span>
          {meme && (
            <span key={s.n} className={`morph quote ${sizeOf(meme)} ${meme.code ? 'quote--code' : 'quote--ko'}`}>
              <span className="quote-text">
                {meme.code
                  ? codeLines(meme.text).map((l, i) => (
                      <span key={i} className="code-line">
                        {l}
                      </span>
                    ))
                  : meme.text}
              </span>
            </span>
          )}
        </span>
      </button>
      <span className={s.mode === 'bear' ? 'bear-shadow' : 'bear-shadow bear-shadow--faint'} aria-hidden="true" />
      <span className="bear-hint mono" aria-hidden="true">
        {s.mode === 'text' ? 'PRESS AGAIN' : 'PRESS START'}
      </span>
      <span className="sr-only" aria-live="polite">
        {meme ? meme.text : ''}
      </span>
    </div>
  );
}
