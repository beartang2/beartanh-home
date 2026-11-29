/**
 * 홈 첫 화면의 곰 — 누르면 반짝이면서 모습(선글라스·볼터치·윙크)이 바뀌고, 개발자 밈이나 명언이 말풍선으로 뜹니다
 *  - 처음 화면은 서버·브라우저가 같게: 기본 곰 + 말풍선 없음. 무작위는 누른 뒤에만
 *  - burst 값을 key로 써서 누를 때마다 애니메이션을 처음부터 다시 (styles.css .bear-pop·.spark)
 *  - 말풍선은 aria-live라 화면 읽기 프로그램도 새 문장을 읽음. 동작 줄이기 설정이면 움직임 없이 바뀌기만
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
  { text: '주석: 이 코드는 건드리지 마십시오. 왜 되는지 아무도 모릅니다.' },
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

const SPARKS = [0, 60, 120, 180, 240, 300];

export default function BearToy() {
  const [look, setLook] = useState<BearLook>('plain');
  const [line, setLine] = useState<Line | null>(null);
  const [burst, setBurst] = useState(0);

  const poke = () => {
    setLook((l) => other(LOOKS, l));
    setLine((l) => other(LINES, l));
    setBurst((b) => b + 1);
  };

  return (
    <div className="bear-toy">
      <div className="bubble-slot" aria-live="polite">
        {line && (
          <figure key={burst} className="bubble glass">
            <blockquote className={line.code ? 'mono' : undefined}>{line.text}</blockquote>
            {line.by && <figcaption>— {line.by}</figcaption>}
          </figure>
        )}
      </div>
      <button type="button" className="bear-btn" onClick={poke} aria-label="곰 누르기: 개발자 한마디 보기">
        <span key={burst} className={burst ? 'bear-body bear-pop' : 'bear-body'}>
          <BearMark size={220} look={look} className="bear bear--big" />
        </span>
        {burst > 0 && (
          <span key={`s${burst}`} className="sparks" aria-hidden="true">
            {SPARKS.map((deg, i) => (
              <i key={deg} className="spark" style={{ '--a': `${deg + 15}deg`, '--d': `${i % 2 ? 118 : 138}px` } as CSSProperties} />
            ))}
          </span>
        )}
      </button>
      <span className="bear-shadow" aria-hidden="true" />
      {burst === 0 && (
        <span className="bear-hint mono" aria-hidden="true">
          PRESS START
        </span>
      )}
    </div>
  );
}
