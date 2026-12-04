/**
 * 뉴스 글 형식 — 네코가 발행 API(worker/index.ts)로 보내는 글과, 저장소의 글 파일(content/news/*.md)이 같은 규칙을 씀
 * 브라우저·Worker·빌드(Node) 어디서나 쓰도록 의존성 없음
 */

export interface NewsSource {
  title: string;
  url: string;
}

/** 네코가 보내는 값 (발행 API 요청 본문) */
export interface NewsInput {
  title: string;
  summary: string;
  /** 마크다운. 제목(#)은 화면에서 한 단계 낮춰 보여 줌. HTML 태그는 안 됨, 그림은 직접 올린 것만(/news-images/img-…, LIMITS.bodyImage) */
  body: string;
  tags: string[];
  sources: NewsSource[];
  /** 주소 꼬리 (영문 소문자·숫자·하이픈). 없으면 자동 */
  slug?: string;
  /** 썸네일 이미지 주소 (/news-images/<파일>). 글쓰기 페이지(/write/)에서 다희가 올린 글만 — 발행 API(유르미)는 못 넣음 */
  thumbnail?: string;
}

/** 발행 API(네코 앱)로 올라온 글의 글쓴이 = AI 네코의 이름. 이 이름의 글에만 'AI 네코' 표시가 붙고 출처가 꼭 필요함 */
export const AI_AUTHOR = '유르미';

/** 앞머리에 author가 없는 글의 글쓴이. 발행 API는 늘 author를 넣으니, author가 없으면 다희가 저장소에 직접 쓴 글 */
export const OWNER_AUTHOR = '다희';

export const LIMITS = {
  title: [5, 80],
  summary: [20, 200],
  body: [300, 20000],
  tags: 5,
  tag: 20,
  sources: [1, 8],
  sourceTitle: 120,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  slugLen: 60,
  /** 하루(한국 시간)에 올릴 수 있는 글 수 */
  perDay: 3,
  /** 썸네일: 저장소 public/news-images/에 있는 그림 (글쓰기 페이지가 1200×630으로 줄여 올림) */
  thumbnail: /^\/news-images\/[a-z0-9-]{1,100}\.(?:webp|png|jpg)$/,
  /**
   * 본문 그림 (2026-12-04): 직접 올린 그림만. 이름 = 'img-' + 파일 내용 SHA-256 앞 16자 (+ 선택: -<가로>x<세로>) + 확장자
   * → 같은 그림은 같은 이름, 그림이 바뀌면 이름도 바뀜. 가로×세로가 있으면 화면이 그림 자리를 미리 잡아 둠
   */
  bodyImage: /^\/news-images\/img-[0-9a-f]{16}(?:-\d{1,5}x\d{1,5})?\.(?:webp|png|jpg)$/,
  /** 글 하나에 넣을 수 있는 본문 그림 수 */
  bodyImages: 12
} as const;

/** 코드(``` 블록·`인라인`)를 뺀 본문 — 코드 안의 <태그>나 ![](…) 예시는 검사에서 빼려고 */
export const withoutCode = (body: string) =>
  body.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[ \t]*$/gm, '').replace(/`[^`\n]+`/g, '');

/** 본문의 그림 주소들 (![설명](주소)) */
export const bodyImageRefs = (body: string): string[] =>
  [...withoutCode(body).matchAll(/!\[(?:[^\]\\]|\\.)*\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]!);

const isStr = (v: unknown): v is string => typeof v === 'string';
const len = (s: string) => [...s].length;

/** https 주소만 (javascript:·http: 등은 거절) */
export function isHttpsUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && !!u.hostname && u.hostname.includes('.');
  } catch {
    return false;
  }
}

/**
 * requireSources: 네코(발행 API)가 보낸 글은 출처가 꼭 있어야 함. 다희가 저장소에 직접 쓴 글은 출처 없이도 됨 (src/news/load.ts)
 */
export function validateNews(
  x: unknown,
  { requireSources = true, allowThumbnail = false }: { requireSources?: boolean; allowThumbnail?: boolean } = {}
): { ok: true; value: NewsInput } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const text = (key: 'title' | 'summary' | 'body', [min, max]: readonly [number, number]) => {
    const v = o[key];
    if (!isStr(v) || !v.trim()) return errors.push(`${key}: 비어 있습니다`), '';
    const t = v.trim();
    if (len(t) < min || len(t) > max) errors.push(`${key}: ${min}~${max}자여야 합니다 (지금 ${len(t)}자)`);
    return t;
  };
  const title = text('title', LIMITS.title).replace(/\s+/g, ' ');
  const summary = text('summary', LIMITS.summary).replace(/\s+/g, ' ');
  const body = text('body', LIMITS.body).replace(/\r\n/g, '\n');

  const tags: string[] = [];
  if (o.tags !== undefined) {
    if (!Array.isArray(o.tags)) errors.push('tags: 문자열 배열이어야 합니다');
    else {
      for (const t of o.tags) {
        if (!isStr(t) || !t.trim() || len(t.trim()) > LIMITS.tag) errors.push(`tags: 각 ${LIMITS.tag}자 이하 글자여야 합니다`);
        else if (!tags.includes(t.trim())) tags.push(t.trim());
      }
      if (tags.length > LIMITS.tags) errors.push(`tags: ${LIMITS.tags}개까지입니다`);
    }
  }

  const sources: NewsSource[] = [];
  if (!requireSources && (o.sources === undefined || (Array.isArray(o.sources) && o.sources.length === 0))) {
    // 사람이 쓴 글: 출처 없음 허용
  } else if (!Array.isArray(o.sources)) errors.push('sources: 출처 배열이 필요합니다 (title, url)');
  else {
    for (const s of o.sources) {
      const so = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
      if (!isStr(so.title) || !so.title.trim() || len(so.title) > LIMITS.sourceTitle) errors.push(`sources: title은 1~${LIMITS.sourceTitle}자`);
      else if (!isStr(so.url) || !isHttpsUrl(so.url)) errors.push(`sources: url은 https 주소여야 합니다 (${String(so.url).slice(0, 80)})`);
      else sources.push({ title: so.title.trim(), url: so.url.trim() });
    }
    const [min, max] = LIMITS.sources;
    if (sources.length < min || sources.length > max) errors.push(`sources: ${min}~${max}개여야 합니다`);
  }

  let slug: string | undefined;
  if (o.slug !== undefined) {
    if (!isStr(o.slug) || !LIMITS.slug.test(o.slug) || o.slug.length > LIMITS.slugLen)
      errors.push(`slug: 영문 소문자·숫자·하이픈, ${LIMITS.slugLen}자 이하`);
    else slug = o.slug;
  }

  let thumbnail: string | undefined;
  if (o.thumbnail !== undefined && o.thumbnail !== null && o.thumbnail !== '') {
    if (!allowThumbnail) errors.push('thumbnail: 이 경로로는 썸네일을 넣을 수 없습니다');
    else if (!isStr(o.thumbnail) || !LIMITS.thumbnail.test(o.thumbnail)) errors.push('thumbnail: /news-images/ 아래 그림 주소여야 합니다');
    else thumbnail = o.thumbnail;
  }

  // HTML 태그는 화면에서 글자로 보이므로 미리 막음 (스크립트 등). 마크다운만 — 코드 블록·인라인 코드 안은 괜찮음
  if (/<\s*\/?\s*[a-z][^>]*>/i.test(withoutCode(body))) errors.push('body: HTML 태그 대신 마크다운으로 써 주십시오 (코드라면 ` 나 ``` 로 감싸 주십시오)');
  const imgs = bodyImageRefs(body);
  for (const src of imgs)
    if (!LIMITS.bodyImage.test(src)) errors.push(`body: 본문 그림은 직접 올린 그림만 넣을 수 있습니다 (/news-images/img-…): ${src.slice(0, 80)}`);
  if (imgs.length > LIMITS.bodyImages) errors.push(`body: 본문 그림은 ${LIMITS.bodyImages}개까지입니다 (지금 ${imgs.length}개)`);

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { title, summary, body, tags, sources, slug, ...(thumbnail ? { thumbnail } : {}) } };
}

/** 한국 시간 날짜 YYYY-MM-DD */
export const kstDate = (ms = Date.now()) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);

/** 글 파일 이름(확장자 빼고) = 주소 /news/<이것>/ */
export const newsId = (date: string, slug: string) => `${date}-${slug}`;

/**
 * 저장소에 올릴 글 파일 내용. 앞머리는 YAML이지만 값은 JSON으로 써서 따옴표·줄바꿈 걱정 없음
 * (Worker는 이 모양을 줄마다 JSON으로 다시 읽음 — worker/frontmatter.ts)
 */
export function toNewsFile(v: NewsInput, publishedAt: string, author: string, { updated }: { updated?: string } = {}): string {
  const head = [
    `title: ${JSON.stringify(v.title)}`,
    `date: ${JSON.stringify(publishedAt)}`,
    ...(updated ? [`updated: ${JSON.stringify(updated)}`] : []),
    `summary: ${JSON.stringify(v.summary)}`,
    `tags: ${JSON.stringify(v.tags)}`,
    `sources: ${JSON.stringify(v.sources)}`,
    ...(v.thumbnail ? [`thumbnail: ${JSON.stringify(v.thumbnail)}`] : []),
    `author: ${JSON.stringify(author)}`
  ].join('\n');
  return `---\n${head}\n---\n\n${v.body.trim()}\n`;
}
