/**
 * 미리보기 빌드(npm run build:preview) 마지막 단계: dist-preview/index.html에서 CSS·JS·글꼴 태그만 뽑아
 * 아티팩트에 올릴 한 장(dist-preview/preview.html, <html>·<head>·<body> 없이)을 만듦.
 * 올리기: preview.html을 페이지로, assets/*와 projects/*를 같은 경로의 파일로
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = resolve(fileURLToPath(new URL('.', import.meta.url)), '..', 'dist-preview');
const html = readFileSync(resolve(dir, 'index.html'), 'utf8');
const tags = [
  ...html.matchAll(/<link rel="(?:preconnect|stylesheet)"[^>]*>/g),
  ...html.matchAll(/<script type="module"[^>]*><\/script>/g)
].map((m) => m[0].replace(/ crossorigin(?=[ >])/g, (x, i, all) => (all.includes('fonts.gstatic') ? x : '')));
const page = `<title>beartanh.dev 미리보기</title>
<meta name="description" content="beartanh.dev 개편(B안) 미리보기 — 실제 사이트와 같은 코드" />
${tags.join('\n')}
<div id="root"></div>
`;
writeFileSync(resolve(dir, 'preview.html'), page);

// 아티팩트는 글자 U+FFFD(대체 문자)가 그대로 든 파일을 받지 않음 → JS 안의 그 글자를 \uFFFD로 (모두 문자열·정규식 안이라 뜻은 같음)
for (const f of readdirSync(resolve(dir, 'assets')).filter((x) => x.endsWith('.js'))) {
  const path = resolve(dir, 'assets', f);
  const js = readFileSync(path, 'utf8');
  if (js.includes('\uFFFD')) writeFileSync(path, js.replaceAll('\uFFFD', '\\uFFFD'));
}
console.log('dist-preview/preview.html', tags.length, '태그');
