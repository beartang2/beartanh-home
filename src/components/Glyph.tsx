/**
 * 기술 로고 하나 (src/data/icons.ts). tone="brand"면 로고 색, 아니면 글자색(currentColor)
 * 상자 크기를 고정하고 가운데 맞춰서, 로고마다 여백이 달라도 이름과 줄이 맞습니다
 * 아주 어두운 로고(검은 GitHub·Unity 등)는 is-dark → 다크 모드에서 글자색으로 바뀜 (styles.css)
 */
import { glyphs, type GlyphKey } from '../data/icons';

/** 아주 어두운 로고 색인지 (다크 모드에서 바탕에 묻히는 것) — #RRGGBB의 상대 휘도로 */
const isDark = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1]!.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! < 0.08;
};

export default function Glyph({ icon, size = 24, tone = 'brand' }: { icon: GlyphKey; size?: number; tone?: 'brand' | 'mono' }) {
  const g = glyphs[icon];
  const color = tone === 'brand' ? g.color : 'currentColor';
  const stroke = g.kind === 'stroke';
  return (
    <span className={tone === 'brand' && isDark(g.color) ? 'glyph is-dark' : 'glyph'} style={{ width: size, height: size }} aria-hidden="true">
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
