/** 미리보기(아티팩트)용 가짜 관리 API — 화면만 확인하려고, 메모리에만 저장 (새로 고치면 처음으로) */
import { kstDate, newsId, validateNews } from '../news/schema';
import { ApiError, type Post, type PostPayload, type WriteApi } from './api';

const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const sha = () => `fake${++n}`;
/** 글 꾸미기 견본 (2026-12-04) — 도구 막대·미리보기 확인용 */
const richBody = "글 꾸미기 기능을 한 글에 모아 본 견본입니다. 미리보기의 가짜 글이라 고쳐도 실제 사이트에는 올라가지 않습니다.\n\n## 코드 블록\n\n언어 이름을 적으면 색이 입혀지고, 오른쪽 위 **복사** 버튼으로 코드를 그대로 가져갈 수 있습니다.\n\n```csharp\npublic class Player : MonoBehaviour\n{\n    [SerializeField] float speed = 5f; // 초당 이동 거리\n\n    void Update()\n    {\n        var input = new Vector2(Input.GetAxis(\"Horizontal\"), Input.GetAxis(\"Vertical\"));\n        transform.Translate(input * speed * Time.deltaTime);\n    }\n}\n```\n\n```bash\nnpm ci && npm run build\n```\n\n## 알림 상자\n\n> [!NOTE]\n> Unity 7 베타는 12월에 나옵니다. 정식 버전은 2027년 1분기입니다.\n\n> [!TIP] 빌드가 느릴 때\n> 셰이더 변형을 줄이면 첫 빌드 시간이 크게 줄어듭니다.\n\n> [!IMPORTANT]\n> Built-In 파이프라인 프로젝트는 URP로 옮겨야 합니다.\n\n> [!WARNING]\n> 베타 버전으로 연 프로젝트는 Unity 6에서 다시 열리지 않을 수 있습니다.\n\n> [!CAUTION]\n> 옮기기 전에 꼭 백업해 두십시오.\n\n---\n\n## 그림과 캡션\n\n위 도구 막대의 그림 버튼을 누르거나, 본문 칸에 그림을 붙여 넣어 보십시오. 그림 설명이 캡션이 됩니다.\n\n## 글자색·크기·첨자\n\n색은 용도별로 세 가지입니다. {핵심}핵심은 요점이나 중요한 숫자{/}, {긍정}긍정은 좋아진 점{/}, {경고}경고는 나빠진 점이나 주의할 점{/}에 씁니다.\n\n크기는 {작게}작게{/}, 보통, {크게}크게{/}, {아주크게}아주 크게{/} 네 단계입니다. 겹쳐서 {크게}{긍정}셰이더 빌드 45% 단축{/}{/}처럼 쓸 수도 있습니다.\n\n물 분자는 H~2~O, 넓이는 r^2^에 비례합니다. 1~2분 같은 범위는 그대로 보입니다.\n\n## 강조·키·각주\n\n중요한 문장은 ==형광펜으로 칠할 수 있습니다==. 저장은 [[Ctrl+S]], 실행 취소는 [[Ctrl+Z]]입니다. Mac에서는 [[⌘]]를 씁니다.\n\nCoreCLR[^1]로 바뀌면 도메인 리로드[^2]가 빨라집니다. `List<string>` 같은 코드 조각도 그대로 보입니다.\n\n| 항목 | Unity 6 | Unity 7 |\n| --- | --- | --- |\n| 스크립트 런타임 | Mono | CoreCLR |\n| 기본 렌더 파이프라인 | URP · HDRP · Built-In | URP · HDRP |\n\n[^1]: .NET의 기본 런타임입니다. Unity는 오랫동안 Mono를 써 왔습니다.\n[^2]: 스크립트를 고친 뒤 에디터가 코드를 다시 불러오는 과정입니다.\n";
const body = '## 이 글은 견본입니다\n\n미리보기에서 글쓰기 화면이 어떻게 보이는지 확인하려고 넣은 글입니다. 실제 사이트에는 없습니다.\n\n' + '고치기를 누르면 이 내용이 편집기에 열리고, 오른쪽 미리보기에 글 페이지 모양으로 보입니다. '.repeat(4);
const posts = new Map<string, Post & { live: boolean }>([
  ['2026-12-04-rich', { id: '2026-12-04-rich', sha: sha(), live: true, title: '[견본] 글 꾸미기 한눈에 보기', summary: '코드 블록, 알림 상자, 그림과 캡션, 형광펜, 키 표기, 각주가 실제 글에서 어떻게 보이는지 모았습니다.', tags: ['개발기'], sources: [], author: '다희', date: '2026-12-04T03:00:00.000Z', updated: null, thumbnail: null, body: richBody }],
  ['2026-11-28-devlog', { id: '2026-11-28-devlog', sha: sha(), live: true, title: '[견본] 사이트를 새로 만든 이야기', summary: '하늘색 플랫 디자인으로 사이트를 다시 만들면서 정한 것들을 적었습니다.', tags: ['개발기'], sources: [], author: '다희', date: '2026-11-28T12:00:00.000Z', updated: null, thumbnail: null, body }],
  ['2026-11-24-gdc', { id: '2026-11-24-gdc', sha: sha(), live: true, title: '[견본] 유르미가 쓴 소식 글', summary: '유르미가 발행 API로 올린 글도 여기서 고치거나 내릴 수 있습니다.', tags: ['게임'], sources: [{ title: '출처 예시', url: 'https://example.com/' }], author: '유르미', date: '2026-11-24T02:00:00.000Z', updated: null, thumbnail: null, body }]
]);
/** 올린 본문 그림 (주소 → data: 주소) — 진짜 API에선 저장소에 들어가 사이트 주소로 열림 */
const uploaded = new Map<string, string>();
const keepImages = (p: PostPayload) => {
  for (const im of p.images ?? []) uploaded.set(im.path, `data:image/${im.path.endsWith('.jpg') ? 'jpeg' : im.path.split('.').pop()};base64,${im.data}`);
};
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
    keepImages(p);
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
    keepImages(p);
    posts.set(id, { ...cur, ...check.value, sha: sha(), live: false, updated: new Date().toISOString(), thumbnail: thumbUrl(p.thumbnail, cur.thumbnail) });
    return { id, url: `https://beartanh.dev/news/${id}/` };
  },
  async remove(id) {
    await wait();
    posts.delete(id);
  },
  uploadedImages: () => Object.fromEntries(uploaded)
};
