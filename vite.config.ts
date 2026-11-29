import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { loadNews, toMeta } from './src/news/load.ts'

/**
 * content/news/*.md → 글 목록(본문 빼고)을 화면 번들에 (virtual:news-index). 본문은 글 페이지 HTML에만 (scripts/prerender.mjs)
 * 미리보기 빌드(--mode preview)는 페이지가 하나뿐이라 본문까지 든 글 전부를 virtual:news-full로 넣음
 */
function news(): Plugin {
  const index = 'virtual:news-index'
  const full = 'virtual:news-full'
  let mode = 'production'
  return {
    name: 'beartanh-news',
    configResolved: (c) => {
      mode = c.mode
    },
    resolveId: (src) => (src === index || src === full ? '\0' + src : null),
    load(src) {
      if (src !== '\0' + index && src !== '\0' + full) return null
      this.addWatchFile(resolve(import.meta.dirname, 'content/news'))
      const list = loadNews(import.meta.dirname)
      if (src === '\0' + index) return `export default ${JSON.stringify(list.map(toMeta))};`
      return `export default ${JSON.stringify(mode === 'preview' ? list : [])};`
    },
  }
}

/** 미리보기 한 묶음(아티팩트)엔 글꼴 파일 수백 개를 못 넣어서 Google Fonts에서 받음 */
function previewFonts(): Plugin {
  return {
    name: 'beartanh-preview-fonts',
    apply: (_, env) => env.mode === 'preview',
    transformIndexHtml: (html) =>
      html.replace(
        '</head>',
        `<link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+KR:wght@400;600;700&family=Space+Grotesk:wght@500;700&display=swap" />\n</head>`,
      ),
  }
}

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild, mode }) => ({
  plugins: [react(), news(), previewFonts()],
  // 글꼴 CSS는 화면 CSS와 따로 (assets/fonts-*.css) → prerender.mjs가 화면을 막지 않게 늦게 붙임
  // 미리 그리기용 Node 번들(dist-ssr/): 화면 그리기 + 글 읽기 (scripts/prerender.mjs가 씀)
  // 미리보기(--mode preview): 상대 주소(./)로 dist-preview/에 → 아티팩트 한 묶음으로 올림 (주소는 #/projects/ 같은 해시)
  base: mode === 'preview' ? './' : '/',
  build: {
    outDir: mode === 'preview' ? 'dist-preview' : undefined,
    rollupOptions: {
      input: (isSsrBuild
        ? { 'entry-server': resolve(import.meta.dirname, 'src/entry-server.tsx'), 'news-load': resolve(import.meta.dirname, 'src/news/load.ts') }
        : mode === 'preview'
          ? { main: resolve(import.meta.dirname, 'index.html') }
          : { main: resolve(import.meta.dirname, 'index.html'), fonts: resolve(import.meta.dirname, 'src/fonts.css') }) as Record<string, string>,
    },
  },
}))
