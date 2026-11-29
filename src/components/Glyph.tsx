/**
 * 기술 로고 하나 (src/data/icons.ts). tone="brand"면 로고 색, 아니면 글자색(currentColor)
 * 상자 크기를 고정하고 가운데 맞춰서, 로고마다 여백이 달라도 이름과 줄이 맞습니다
 */
import { glyphs, type GlyphKey } from '../data/icons';

export default function Glyph({ icon, size = 24, tone = 'brand' }: { icon: GlyphKey; size?: number; tone?: 'brand' | 'mono' }) {
  const g = glyphs[icon];
  const color = tone === 'brand' ? g.color : 'currentColor';
  const stroke = g.kind === 'stroke';
  return (
    <span className="glyph" style={{ width: size, height: size }} aria-hidden="true">
      <svg
        viewBox={g.viewBox}
        width={size}
        height={size}
        fill={stroke ? 'none' : color}
        stroke={stroke ? color : undefined}
        strokeWidth={stroke ? 1.8 : undefined}
        strokeLinecap={stroke ? 'round' : undefined}
        strokeLinejoin={stroke ? 'round' : undefined}
      >
        {g.paths.map((d, i) => (
          <path key={i} d={d} fillRule={'evenOdd' in g && g.evenOdd ? 'evenodd' : undefined} />
        ))}
      </svg>
    </span>
  );
}
