/**
 * 빌드 때 미리 그리기 (프리렌더) — npm run build 마지막 단계
 *   vite build              → dist/ (브라우저용)
 *   vite build --ssr        → dist-ssr/entry-server.js (화면을 HTML로 그리는 함수) + dist-ssr/news-load.js (content/news/*.md 읽기)
 *   이 파일                 → 페이지마다 dist/<주소>/index.html을 만듦 (제목·설명·대표 주소·공유 정보 + 미리 그린 화면)
 *                             + sitemap.xml, 뉴스 목록 JSON(news/index.json, 네코가 겹치는 주제를 피하려고 읽음), RSS(news/feed.xml)
 * 그러면 JS를 실행하지 않아도(검색로봇, 광고 심사, 공유 미리보기) 내용이 HTML에 들어 있어요.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.env.NODE_ENV ??= 'production'; // React 서버 렌더러를 배포용으로 (아래 import보다 먼저)

const SITE = 'https://beartanh.dev';
const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const dist = resolve(root, 'dist');
const ssr = (f) => import(pathToFileURL(resolve(root, 'dist-ssr', f)).href);
const { render, projects, PRIVACY_EFFECTIVE, PRIVACY_PREVIOUS } = await ssr('entry-server.js');
const { loadNews, toMeta } = await ssr('news-load.js');
const news = loadNews(root);

const template = readFileSync(resolve(dist, 'index.html'), 'utf8');
const mark = '<div id="root"></div>';
if (!template.includes(mark)) throw new Error(`dist/index.html에 ${mark}가 없어요`);

// 글꼴 CSS(vite.config.ts의 fonts 입력 → assets/fonts-*.css)를 화면을 막지 않게 붙임
const fonts = readdirSync(resolve(dist, 'assets')).find((f) => /^fonts-.*\.css$/.test(f));
if (!fonts) throw new Error('dist/assets/fonts-*.css가 없어요 (vite.config.ts의 fonts 입력 확인)');
const fontLink = `<link rel="stylesheet" href="/assets/${fonts}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="/assets/${fonts}"></noscript>`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** <script> 안에 넣을 JSON (</script>로 끊기지 않게) */
const scriptJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const kstDay = (iso) => new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 10);

/** 페이지 목록: 주소 · 제목 · 설명 · 공유 이미지 · 사이트맵 날짜 */
const pages = [
  {
    path: '/',
    route: { kind: 'home' },
    title: 'BeartanH — 게임과 웹 서비스를 만드는 개발자 다희',
    description: '게임과 웹 서비스를 만드는 개발자 다희(BeartanH)의 사이트입니다. 직접 만들고 운영하는 프로젝트와, 개발 이야기·게임·IT 소식을 올립니다.',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'BeartanH', alternateName: ['beartanh.dev', '베어탄'], url: `${SITE}/` },
    lastmod: news[0] ? kstDay(news[0].date) : undefined
  },
  {
    path: '/projects/',
    route: { kind: 'projects' },
    title: 'Projects | BeartanH',
    description: `다희가 직접 만들고 운영하는 프로젝트 ${projects.length}개입니다. ${projects.map((p) => p.title).join(', ')}.`
  },
  ...projects.map((p) => ({
    path: `/projects/${p.slug}/`,
    route: { kind: 'project', slug: p.slug },
    title: `${p.title} — ${p.tagline} | BeartanH`,
    description: p.summary,
    image: p.image ? `${SITE}${p.image}` : undefined
  })),
  {
    path: '/news/',
    route: { kind: 'news' },
    title: 'Devlog & News | BeartanH',
    description: '다희가 만들면서 배운 것을 적는 개발기와, AI 네코 유르미가 고른 게임·IT 소식입니다.',
    lastmod: news[0] ? kstDay(news[0].date) : undefined
  },
  ...news.map((n) => {
    // 공유·검색 그림: 썸네일, 없으면 본문 첫 그림 (사이트 기본 그림은 글을 나타내지 않아 구조화 데이터엔 안 넣음)
    const first = /<figure class="figure"><img src="(\/news-images\/[^"]+)"/.exec(n.html)?.[1];
    const pic = n.thumbnail ?? first;
    const image = pic ? `${SITE}${pic}` : undefined;
    const url = `${SITE}/news/${n.id}/`;
    const ai = n.author === '유르미';
    return {
      path: `/news/${n.id}/`,
      route: { kind: 'article', id: n.id },
      article: n,
      title: `${n.title} | BeartanH`,
      description: n.summary,
      image,
      type: 'article',
      published: n.date,
      modified: n.updated ?? n.date,
      // 구조화 데이터 (2026-12-04, Google 'Article' 문서의 권장 칸): 다희 글은 BlogPosting, 유르미(AI 네코) 글은 NewsArticle.
      // 글쓴이는 화면에 보이는 그대로 — 사람인 다희는 Person, AI인 유르미는 사람이 아니라서 Organization(소개 페이지에 AI라고 밝혀 둠)
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': ai ? 'NewsArticle' : 'BlogPosting',
        headline: n.title,
        description: n.summary,
        url,
        mainEntityOfPage: url,
        datePublished: n.date,
        dateModified: n.updated ?? n.date,
        inLanguage: 'ko',
        ...(n.tags.length ? { keywords: n.tags.join(', ') } : {}),
        ...(image ? { image: [image] } : {}),
        author: ai
          ? { '@type': 'Organization', name: '유르미', description: 'BeartanH의 AI 네코', url: `${SITE}/about/` }
          : { '@type': 'Person', name: '다희', alternateName: 'BeartanH', url: `${SITE}/about/` },
        publisher: { '@type': 'Organization', name: 'BeartanH', url: `${SITE}/` }
      },
      lastmod: kstDay(n.updated ?? n.date) // 고친 글은 고친 날 (검색엔진이 다시 가져가게)
    };
  }),
  {
    path: '/about/',
    route: { kind: 'about' },
    title: 'About | BeartanH',
    description: '개발자 다희(BeartanH)와 beartanh.dev를 소개합니다. AI 네코 유르미가 글을 쓰고 올리는 방식과 연락처도 적어 두었습니다.'
  },
  {
    path: '/privacy/',
    route: { kind: 'privacy' },
    title: '개인정보 처리방침 | BeartanH',
    description: 'beartanh.dev의 개인정보 처리방침입니다. 처리하는 개인정보와 목적, 보유 기간, 처리 위탁과 국외 이전, 쿠키, 정보주체의 권리, 개인정보 보호책임자를 안내합니다.',
    lastmod: PRIVACY_EFFECTIVE
  },
  // 이전 방침: 기록으로 계속 볼 수 있게 두되 검색에는 내보내지 않음
  ...PRIVACY_PREVIOUS.map((v) => ({
    path: `/privacy/${v.id}/`,
    route: { kind: 'privacy-old', id: v.id },
    title: `이전 개인정보 처리방침 (${v.from} ~ ${v.to}) | BeartanH`,
    description: `beartanh.dev의 이전 개인정보 처리방침입니다 (${v.from} ~ ${v.to} 적용). 지금 방침은 /privacy/에 있습니다.`,
    noindex: true
  })),
  // 글쓰기 페이지: 다희 전용 (Cloudflare Access로 막음). 미리 그린 건 '불러오는 중' 화면뿐, 검색 제외
  {
    path: '/write/',
    route: { kind: 'write' },
    title: 'Write | BeartanH',
    description: '다희가 블로그 글을 쓰고 고치는 페이지입니다.',
    noindex: true
  },
  // 곰돌이 굴: 글쓰기 로그인 입구 (곰돌이 로고 2초 길게 누르기). 링크 없이 숨겨 둔 페이지라 검색 제외, robots.txt에도 안 적음(적으면 주소가 드러남)
  {
    path: '/den/',
    route: { kind: 'den' },
    title: '곰돌이 굴 | BeartanH',
    description: '곰돌이를 오래 누르면 나오는 곳입니다.',
    noindex: true
  },
  // 없는 주소: Cloudflare가 dist/404.html을 404로 줌 (wrangler.jsonc not_found_handling). 주소가 제각각이라 #root에 표시를 남김
  {
    path: '/404.html',
    file: '404.html',
    route: { kind: 'notfound' },
    rootAttrs: ' data-route="notfound"',
    title: '페이지를 찾을 수 없습니다 | BeartanH',
    description: '찾으시는 페이지가 없습니다. 주소가 바뀌었거나 지워진 페이지입니다.',
    noindex: true
  }
];

/** <head>의 제목·설명·대표 주소·공유 정보를 그 페이지 것으로 */
function head(html, p) {
  const url = `${SITE}${p.path}`;
  const set = (re, tag) => {
    if (!re.test(html)) throw new Error(`index.html에 ${re} 태그가 없어요`);
    html = html.replace(re, tag);
  };
  set(/<title>[\s\S]*?<\/title>/, `<title>${esc(p.title)}</title>`);
  set(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(p.description)}" />`);
  // 검색 제외 페이지(404·이전 방침)는 대표 주소 대신 noindex
  set(/<link rel="canonical"[^>]*>/, p.noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${esc(url)}" />`);
  set(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${p.type ?? 'website'}" />`);
  set(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(url)}" />`);
  set(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(p.title)}" />`);
  set(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(p.description)}" />`);
  if (p.image) {
    set(/<meta property="og:image" [^>]*>/, `<meta property="og:image" content="${esc(p.image)}" />`);
    // 기본 공유 그림(1200×630)과 다른 그림이면 크기·설명도 그 그림 것으로 — 크기를 모르면(썸네일) 크기 줄을 뺌
    const size = /-(\d{1,5})x(\d{1,5})\.\w+$/.exec(p.image);
    set(/<meta property="og:image:width"[^>]*>/, size ? `<meta property="og:image:width" content="${size[1]}" />` : '');
    set(/<meta property="og:image:height"[^>]*>/, size ? `<meta property="og:image:height" content="${size[2]}" />` : '');
    set(/<meta property="og:image:alt"[^>]*>/, `<meta property="og:image:alt" content="${esc(p.title)}" />`);
  }
  const extra = [fontLink];
  if (p.jsonLd) extra.push(`<script type="application/ld+json">${scriptJson(p.jsonLd)}</script>`);
  if (p.published) extra.push(`<meta property="article:published_time" content="${esc(p.published)}" />`, `<meta property="article:modified_time" content="${esc(p.modified ?? p.published)}" />`);
  if (p.path.startsWith('/news/')) extra.push(`<link rel="alternate" type="application/rss+xml" title="BeartanH Devlog &amp; News" href="${SITE}/news/feed.xml" />`);
  return html.replace('</head>', `${extra.join('\n')}\n</head>`);
}

let bytes = 0;
for (const p of pages) {
  const app = render(p.route, p.article ?? null);
  bytes += app.length;
  // 뉴스 글: 본문을 브라우저가 이어 붙일 때 쓰도록 페이지에 같이 넣음 (화면 번들엔 목록만)
  const data = p.article ? `<script type="application/json" id="page-data">${scriptJson(p.article)}</script>` : '';
  // email_off: Cloudflare 메일 주소 숨기기(Scrape Shield)가 화면 속 메일 주소를 바꾸면 브라우저가 이어 붙일 때(hydrate) 어긋나서 제외
  const html = head(template, p).replace(mark, `<!--email_off--><div id="root"${p.rootAttrs ?? ''}>${app}</div><!--email_on-->${data}`);
  const out = p.file ? resolve(dist, p.file) : resolve(dist, p.path.slice(1), 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}

// 사이트맵 (검색 제외 페이지 빼고)
const urls = pages
  .filter((p) => !p.noindex)
  .map((p) => `  <url><loc>${SITE}${p.path}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`)
  .join('\n');
writeFileSync(resolve(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);

// 글 목록 JSON (네코가 이미 쓴 주제를 확인하는 용도, 다희 글 포함) + RSS
mkdirSync(resolve(dist, 'news'), { recursive: true });
writeFileSync(resolve(dist, 'news/index.json'), JSON.stringify(news.map((n) => ({ ...toMeta(n), url: `${SITE}/news/${n.id}/` }))));
const items = news
  .slice(0, 30)
  .map(
    (n) => `  <item><title>${esc(n.title)}</title><link>${SITE}/news/${n.id}/</link><guid>${SITE}/news/${n.id}/</guid><pubDate>${new Date(n.date).toUTCString()}</pubDate><description>${esc(n.summary)}</description></item>`
  )
  .join('\n');
writeFileSync(
  resolve(dist, 'news/feed.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>BeartanH Devlog &amp; News</title><link>${SITE}/news/</link><description>다희가 쓰는 개발기와, AI 네코 유르미가 고른 게임·IT 소식</description><language>ko</language>\n${items}\n</channel></rss>\n`
);

console.log(`프리렌더: ${pages.length}쪽 (홈·프로젝트 ${projects.length}·글 ${news.length}·소개·개인정보 처리방침·글쓰기·곰돌이 굴·404), 평균 ${Math.round(bytes / pages.length / 1024)}KB + sitemap.xml·news/index.json·news/feed.xml`);
