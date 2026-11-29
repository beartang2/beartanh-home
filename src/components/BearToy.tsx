/**
 * 홈 첫 화면의 곰 — 누르면 반짝이면서 곰이 개발자 밈·명언 글자로 바뀌고, 다시 누르면 다른 모습(선글라스·볼터치·윙크)의 곰으로 돌아옵니다
 *  - 처음 화면은 서버·브라우저가 같게: 기본 곰. 무작위는 누른 뒤에만
 *  - n(누른 횟수)을 key로 써서 누를 때마다 바뀌는 애니메이션을 처음부터 다시 (styles.css .morph·.spark)
 *  - 바뀐 글은 화면 읽기 프로그램에도 읽힘(aria-live). 동작 줄이기 설정이면 움직임 없이 바뀌기만
 */
import { useState, type CSSProperties } from 'react';
import { BearMark, type BearLook } from './Chrome';

interface Line {
  text: string;
  by?: string;
  code?: boolean;
}

const LINES: Line[] = [
  { text: 'It works on my machine.' },
  { text: '금요일 배포는 하지 않습니다.' },
  { text: '버그가 아니라 기능입니다.' },
  { text: "console.log('여기까지는 옴');", code: true },
  { text: 'git commit -m "진짜 마지막 수정"', code: true },
  { text: '이 코드는 건드리지 마십시오. 왜 되는지 아무도 모릅니다.' },
  { text: '99 little bugs in the code. Patch one down… 127 little bugs in the code.' },
  { text: 'Talk is cheap. Show me the code.', by: 'Linus Torvalds' },
  { text: 'First, solve the problem. Then, write the code.', by: 'John Johnson' },
  { text: 'Simplicity is prerequisite for reliability.', by: 'Edsger W. Dijkstra' },
  { text: 'Premature optimization is the root of all evil.', by: 'Donald Knuth' },
  { text: 'There are only two hard things in Computer Science: cache invalidation and naming things.', by: 'Phil Karlton' },
  { text: 'Any fool can write code that a computer can understand. Good programmers write code that humans can understand.', by: 'Martin Fowler' }
];

const LOOKS: BearLook[] = ['plain', 'shades', 'blush', 'wink'];

/** 지금 것과 다른 하나를 무작위로 */
function other<T>(list: readonly T[], now: T | null): T {
  const rest = list.filter((x) => x !== now);
  return rest[Math.floor(Math.random() * rest.length)]!;
}

/** 글 길이에 따라 글자 크기 (곰 자리 안에 들어가게) */
const sizeOf = (t: string) => (t.length <= 32 ? 'quote--l' : t.length <= 60 ? 'quote--m' : 'quote--s');
const isKorean = (t: string) => /[가-힣]/.test(t);

const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315];

interface Toy {
  mode: 'bear' | 'text';
  look: BearLook;
  line: Line | null;
  n: number;
}

export default function BearToy() {
  const [s, setS] = useState<Toy>({ mode: 'bear', look: 'plain', line: null, n: 0 });

  const poke = () =>
    setS((p) =>
      p.mode === 'bear'
        ? { mode: 'text', look: p.look, line: other(LINES, p.line), n: p.n + 1 }
        : { mode: 'bear', look: other(LOOKS, p.look), line: p.line, n: p.n + 1 }
    );

  const line = s.mode === 'text' ? s.line : null;
  const font = line ? (line.code ? 'quote--code' : isKorean(line.text) ? 'quote--ko' : 'quote--en') : '';

  return (
    <div className="bear-toy">
      <button type="button" className="bear-btn" onClick={poke} aria-label={s.mode === 'bear' ? '곰 누르기: 개발자 한마디 보기' : '다시 곰으로'}>
        <span className="stage">
          {line ? (
            <span key={s.n} className={`morph quote ${sizeOf(line.text)} ${font}`}>
              <span className="quote-text">{line.text}</span>
              {line.by && <span className="quote-by">— {line.by}</span>}
            </span>
          ) : (
            <span key={s.n} className={s.n ? 'morph bear-body' : 'bear-body'}>
              <BearMark size={220} look={s.look} className="bear bear--big" />
            </span>
          )}
        </span>
        {s.n > 0 && (
          <span key={`s${s.n}`} className="sparks" aria-hidden="true">
            {SPARKS.map((deg, i) => (
              <i key={deg} className="spark" style={{ '--a': `${deg + 10}deg`, '--d': `${i % 2 ? 120 : 150}px` } as CSSProperties} />
            ))}
          </span>
        )}
      </button>
      <span className={s.mode === 'bear' ? 'bear-shadow' : 'bear-shadow bear-shadow--faint'} aria-hidden="true" />
      <span className="bear-hint mono" aria-hidden="true">
        {s.n === 0 ? 'PRESS START' : s.mode === 'text' ? 'PRESS AGAIN' : 'PRESS START'}
      </span>
      <span className="sr-only" aria-live="polite">
        {line ? `${line.text}${line.by ? ` — ${line.by}` : ''}` : ''}
      </span>
    </div>
  );
}
