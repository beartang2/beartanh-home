/**
 * 홈 첫 화면의 곰 — 누르면 반짝이면서 곰이 개발자 밈·명언(한국어로 옮김) 글자로 바뀌고, 다시 누르면 다른 모습(선글라스·볼터치·윙크)의 곰으로 돌아옵니다
 *  - 처음 화면은 서버·브라우저가 같게: 기본 곰. 무작위는 누른 뒤에만
 *  - n(누른 횟수)을 key로 써서 누를 때마다 바뀌는 애니메이션을 처음부터 다시 (styles.css .morph·.spark)
 *  - 바뀐 글은 화면 읽기 프로그램에도 읽힘(aria-live). 동작 줄이기 설정이면 움직임 없이 바뀌기만
 */
import { useState, type CSSProperties } from 'react';
import { BearMark, type BearLook } from './Chrome';

/** lines: 화면에서 줄을 나눌 자리 (뜻이 끊기지 않게 직접 나눔) */
interface Line {
  lines: string[];
  by?: string;
  code?: boolean;
}

const LINES: Line[] = [
  { lines: ['제 컴퓨터에서는', '잘 됩니다.'] },
  { lines: ['금요일 배포는', '하지 않습니다.'] },
  { lines: ['버그가 아니라', '기능입니다.'] },
  { lines: ["console.log('여기까지는 옴');"], code: true },
  { lines: ['git commit -m', '"진짜 마지막 수정"'], code: true },
  { lines: ['이 코드는 건드리지 마십시오.', '왜 되는지 아무도 모릅니다.'] },
  { lines: ['버그 99개 중 하나를 고쳤더니,', '버그가 127개가 되었습니다.'] },
  { lines: ['말은 쉽습니다.', '코드를 보여 주십시오.'], by: '리누스 토르발스' },
  { lines: ['먼저 문제를 푸십시오.', '코드는 그다음에 쓰십시오.'], by: '존 존슨' },
  { lines: ['단순함은', '신뢰성의 전제 조건입니다.'], by: '에츠허르 데이크스트라' },
  { lines: ['섣부른 최적화는', '모든 악의 근원입니다.'], by: '도널드 커누스' },
  { lines: ['컴퓨터 과학에서 어려운 일은', '딱 두 가지입니다.', '캐시 무효화, 그리고 이름 짓기.'], by: '필 칼턴' },
  {
    lines: ['컴퓨터가 이해하는 코드는', '누구나 쓸 수 있습니다.', '좋은 프로그래머는', '사람이 이해하는 코드를 씁니다.'],
    by: '마틴 파울러'
  }
];

const LOOKS: BearLook[] = ['plain', 'shades', 'blush', 'wink'];

/** 지금 것과 다른 하나를 무작위로 */
function other<T>(list: readonly T[], now: T | null): T {
  const rest = list.filter((x) => x !== now);
  return rest[Math.floor(Math.random() * rest.length)]!;
}

/** 가장 긴 줄에 맞춰 글자 크기 (곰 자리 안에 들어가게) */
const sizeOf = (lines: string[]) => {
  const n = Math.max(...lines.map((l) => [...l].length));
  return n <= 11 ? 'quote--l' : n <= 15 ? 'quote--m' : 'quote--s';
};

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
  const font = line?.code ? 'quote--code' : 'quote--ko';

  return (
    <div className="bear-toy">
      <button type="button" className="bear-btn" onClick={poke} aria-label={s.mode === 'bear' ? '곰 누르기: 개발자 한마디 보기' : '다시 곰으로'}>
        <span className="stage">
          {line ? (
            <span key={s.n} className={`morph quote ${sizeOf(line.lines)} ${font}`}>
              <span className="quote-text">
                {line.lines.map((l, i) => (
                  <span key={i} className="quote-line">
                    {l}
                  </span>
                ))}
              </span>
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
        {line ? `${line.lines.join(' ')}${line.by ? ` — ${line.by}` : ''}` : ''}
      </span>
    </div>
  );
}
