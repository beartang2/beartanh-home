/** 미리보기(아티팩트)용 가짜 관리 API — 화면만 확인하려고, 메모리에만 저장 (새로 고치면 처음으로) */
import { kstDate, newsId, validateNews } from '../news/schema';
import { ApiError, type Post, type PostPayload, type WriteApi } from './api';

const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const sha = () => `fake${++n}`;
const body = '## 이 글은 견본입니다\n\n미리보기에서 글쓰기 화면이 어떻게 보이는지 확인하려고 넣은 글입니다. 실제 사이트에는 없습니다.\n\n' + '고치기를 누르면 이 내용이 편집기에 열리고, 오른쪽 미리보기에 글 페이지 모양으로 보입니다. '.repeat(4);
const posts = new Map<string, Post & { live: boolean }>([
  ['2026-11-28-devlog', { id: '2026-11-28-devlog', sha: sha(), live: true, title: '[견본] 사이트를 새로 만든 이야기', summary: '하늘색 플랫 디자인으로 사이트를 다시 만들면서 정한 것들을 적었습니다.', tags: ['개발기'], sources: [], author: '다희', date: '2026-11-28T12:00:00.000Z', updated: null, thumbnail: null, body }],
  ['2026-11-24-gdc', { id: '2026-11-24-gdc', sha: sha(), live: true, title: '[견본] 유르미가 쓴 소식 글', summary: '유르미가 발행 API로 올린 글도 여기서 고치거나 내릴 수 있습니다.', tags: ['게임'], sources: [{ title: '출처 예시', url: 'https://example.com/' }], author: '유르미', date: '2026-11-24T02:00:00.000Z', updated: null, thumbnail: null, body }]
]);
const thumbUrl = (t: PostPayload['thumbnail'], prev: string | null) => (t === null ? null : typeof t === 'string' ? prev : `data:image/webp;base64,${t.data}`);

export const fakeApi: WriteApi = {
  async me() {
    await wait();
    return 'dhkim@beartanh.dev';
  },
  async list() {
    await wait();
    return [...posts.values()]
      .sort((a, b) => b.id.localeCompare(a.id))
      .map((p) => ({ id: p.id, sha: p.sha, live: p.live, title: p.title, date: p.date ?? undefined, summary: p.summary, author: p.author, thumbnail: p.thumbnail }));
  },
  async get(id) {
    await wait();
    const p = posts.get(id);
    if (!p) throw new ApiError(404, 'not_found', ['없는 글입니다']);
    return { ...p };
  },
  async create(p) {
    await wait(700);
    const check = validateNews(p, { requireSources: false });
    if (!check.ok) throw new ApiError(422, 'invalid', check.errors);
    const id = newsId(kstDate(), p.slug || `p${Date.now().toString(36)}`);
    if (posts.has(id)) throw new ApiError(409, 'duplicate', [`이미 있는 주소입니다: ${id}`]);
    posts.set(id, { ...check.value, id, sha: sha(), live: false, author: '다희', date: new Date().toISOString(), updated: null, thumbnail: thumbUrl(p.thumbnail, null), body: check.value.body });
    return { id, url: `https://beartanh.dev/news/${id}/` };
  },
  async update(id, s, p) {
    await wait(700);
    const cur = posts.get(id);
    if (!cur) throw new ApiError(404, 'not_found', ['없는 글입니다']);
    if (cur.sha !== s) throw new ApiError(409, 'changed', ['그사이 다른 곳에서 이 글이 바뀌었습니다']);
    const check = validateNews({ ...p, slug: undefined }, { requireSources: cur.author === '유르미' });
    if (!check.ok) throw new ApiError(422, 'invalid', check.errors);
    posts.set(id, { ...cur, ...check.value, sha: sha(), live: false, updated: new Date().toISOString(), thumbnail: thumbUrl(p.thumbnail, cur.thumbnail) });
    return { id, url: `https://beartanh.dev/news/${id}/` };
  },
  async remove(id) {
    await wait();
    posts.delete(id);
  }
};
