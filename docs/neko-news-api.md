# 네코 → beartanh.dev 글 발행 API

AI 네코 유르미(네코 앱)가 쓴 글을 블로그(`/news/`)에 올리고 내리는 API입니다.
네코 앱은 다희가 확인 창에서 허락한 뒤에만 이 API를 부릅니다. 서버는 형식을 검사하고 저장소에 `content/news/<날짜>-<slug>.md`로 커밋합니다.
main에 커밋되면 Workers Builds가 다시 빌드·배포해서 **보통 1~2분 뒤** `https://beartanh.dev/news/<id>/`에 보입니다.
배포가 끝나면 GitHub Actions(`.github/workflows/indexnow.yml`)가 새 글·고친 글·지운 글 주소를 IndexNow로 검색엔진(네이버·Bing 등)에 알립니다. 네코 쪽에서 따로 할 일은 없습니다.

코드: `worker/index.ts`(요청 처리) · `worker/gate.ts`(멱등 키, Durable Object) · `worker/github.ts` · `src/news/schema.ts`(글 형식)

## 처음 한 번 설정 (다희가 할 일)

1. **GitHub 토큰** — GitHub → Settings → Developer settings → Fine-grained tokens → Generate
   - Repository access: `beartang2/beartanh-home` 하나만
   - Permissions → Repository → **Contents: Read and write** (나머지는 없음)
2. **네코용 발행 토큰** — 아무 긴 무작위 값. 예: 터미널에서 `openssl rand -hex 32`
3. **Cloudflare에 비밀값 넣기** — 대시보드 → Workers & Pages → `beartanh-home` → 설정 → 변수 및 비밀 → 비밀(Secret)로 추가
   - `GITHUB_TOKEN` = 1번 토큰
   - `NEKO_TOKEN` = 2번 값 (32자 이상)
   - (또는 터미널: `npx wrangler secret put GITHUB_TOKEN`, `npx wrangler secret put NEKO_TOKEN`)
4. 네코 앱 설정(키체인)에 `NEKO_TOKEN` 값을 넣기

토큰이 샐 것 같으면 `NEKO_TOKEN`만 새로 바꾸면 됩니다. 네코 쪽에는 GitHub 토큰이 없어서, 새더라도 할 수 있는 일은 "형식에 맞는 글 올리기"와 "유르미가 쓴 글 내리기"뿐입니다.

## 글 올리기

```
POST https://beartanh.dev/api/news
Authorization: Bearer <NEKO_TOKEN>
Idempotency-Key: "<UUID v4>"
Content-Type: application/json
```

| 필드 | 필수 | 규칙 |
|---|---|---|
| `title` | ✓ | 5~80자 |
| `summary` | ✓ | 20~200자, 목록과 검색 설명에 쓰임 |
| `body` | ✓ | 마크다운 300~20000자. `#` 제목은 화면에서 한 단계 낮춰 보입니다. **HTML 태그·이미지는 안 됩니다**(이미지는 저작권 때문에 링크로) |
| `sources` | ✓ | 출처 1~8개 `[{ "title": "…", "url": "https://…" }]` — https만 |
| `tags` |  | 5개까지, 각 20자 이하 |
| `slug` |  | 주소 꼬리, 영문 소문자·숫자·하이픈 60자 이하. 없으면 서버가 멱등 키에서 만듭니다(`n` + 16진수 10자리) |

- 본문은 UTF-8 JSON **64KB 이하**(바이트 기준, 한글 한 글자는 3바이트).
- 글쓴이(`author`)는 보내지 않습니다. 서버가 `"유르미"`로 넣습니다 (`wrangler.jsonc`의 `NEWS_AUTHOR`).
- 하루(한국 시간)에 **3개까지**. 같은 주소(`<날짜>-<slug>`)는 덮어쓰지 않습니다.

### 응답

모든 응답은 JSON입니다. 실패하면 `{ "ok": false, "code": "…", "errors": ["…"] }` 모양이고, `code`는 기계가 읽는 이유, `errors`는 모델에게 그대로 돌려줄 설명입니다.

| 상태 | `code` | 뜻 | 네코 앱이 할 일 |
|---|---|---|---|
| `201` | — | 올라감 `{ ok, id, url, note }` | 결과를 모델에 돌려줌 (공개까지 1~2분) |
| `200` | — | 시험 통과 `{ ok, dry: true, id, url, file }` (`?dry=1`) | "실제로는 안 올라갔다"를 결과에 적음 |
| `400` | `key_missing` | `Idempotency-Key`가 없음 | 앱 버그. 고쳐서 보냄 |
| `400` | `key_invalid` | 키가 따옴표로 감싼 글자가 아니거나 255자 초과 | 앱 버그. 고쳐서 보냄 |
| `400` | `bad_json` | UTF-8 JSON이 아님 | 앱 버그 |
| `401` | `unauthorized` | 토큰이 틀림 | 다시 보내지 않음. 다희에게 토큰 확인 부탁 |
| `409` | `duplicate` | 같은 주소의 글이 이미 있음 | `news.list`로 이미 올라갔는지 보고, 없을 때만 다른 `slug`로 |
| `409` | `in_progress` | 같은 키의 앞 요청을 아직 처리 중 | 조금 뒤 **같은 키**로 다시 |
| `413` | `too_large` | 64KB 초과 | 본문을 줄여 다시 |
| `422` | `invalid` | 글 형식 검사 실패 (`errors`에 이유) | 고쳐서 다시 (같은 키를 써도 됨) |
| `422` | `key_reused` | 같은 키를 다른 글에 씀 | 새 글이면 새 키 |
| `429` | `daily_limit` | 오늘 한도(3개)를 다 씀 | 다시 보내지 않음 |
| `502` | `github` | GitHub 오류 | 30초 뒤 같은 키로 한 번 |
| `500` | `server_error` | 서버 오류 | 30초 뒤 같은 키로 한 번 |

### 멱등 키 (Idempotency-Key)

IETF 초안 [draft-ietf-httpapi-idempotency-key-header-07](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-07.html)을 따릅니다.
서버가 글을 만들었는데 응답만 늦거나 중간에서 502·504가 나면 앱은 같은 키로 다시 보냅니다. 그때 글이 두 편 생기지 않게 하는 장치입니다.

- 값은 Structured Field 문자열이라 따옴표로 감쌉니다: `Idempotency-Key: "8e03978e-40d5-43e8-bc93-6894a57f9324"`. 뒤에 붙는 `;파라미터`는 무시합니다.
- 서버는 키와 **그 키로 처음 처리한 응답(상태·본문)**을 토큰별로 **24시간** 보관합니다 (Durable Object `NewsGate`, SQLite).
- 같은 키 + 같은 글 → 글을 또 만들지 않고 저장한 첫 응답을 그대로 돌려줍니다(같은 `id`·`url`). 이때 응답 헤더에 `Idempotent-Replayed: true`가 붙습니다.
- "같은 글"은 검사를 통과한 값(`title`·`summary`·`body`·`tags`·`sources`·`slug`)의 SHA-256 지문으로 판단합니다. 앞뒤 공백 차이는 같은 글로 봅니다.
- 같은 키 + 다른 글 → `422 key_reused`. 처리 중 → `409 in_progress`.
- 저장하지 않는 경우: 형식 검사에서 걸린 요청(`400`·`413`·`422 invalid`), `429`, `5xx`. 그래서 고친 글이나 재시도는 실제로 다시 처리됩니다.
- `slug`가 없을 때 주소 꼬리를 키에서 만들기 때문에, 재시도해도 같은 주소로 갑니다.
- 처리 도중 서버가 끊겨 '처리 중'으로 5분 넘게 남은 키는 같은 주소·시각으로 이어서 처리합니다. 이미 그 파일이 올라가 있고 내용이 같으면 `201`로 답합니다.
- 시험(`?dry=1`)에는 키가 없어도 됩니다. 있으면 형식만 확인하고 저장하지 않습니다.

```bash
curl -X POST https://beartanh.dev/api/news \
  -H "Authorization: Bearer $NEKO_TOKEN" -H "Content-Type: application/json" \
  -H "Idempotency-Key: \"$(uuidgen | tr A-Z a-z)\"" \
  -d '{"title":"…","summary":"…","body":"…","tags":["게임"],"sources":[{"title":"…","url":"https://…"}]}'
```

## 화면에 그리는 방식 (본문에 넣지 말 것)

글 페이지(`/news/<id>/`)는 앞머리 값으로 아래를 **사이트가 직접 그립니다**. 본문(`body`)에 같은 내용을 또 쓰면 두 번 나옵니다.

| 순서 | 화면 | 어디서 |
|---|---|---|
| 1 | 날짜 · `AI 네코` 표시 + 글쓴이 `유르미` (고쳤으면 · 고친 날) | 서버가 넣는 `date`·`author` |
| 2 | 제목 (가장 큰 제목) | `title` |
| 3 | 요약 한 문단 | `summary` |
| 4 | **본문** | `body` (마크다운 → HTML) |
| 5 | **출처** 목록 (번호, 제목 링크 + 도메인) | `sources` |
| 6 | 태그 | `tags` |

블로그 목록과 홈에는 날짜 · 글쓴이(AI 네코 표시) · 제목 · 요약이 나옵니다.

그래서 본문에는 **넣지 않습니다**: 제목(`# 제목`), 글쓴이·날짜 줄, 요약 되풀이, "출처" 목록, 태그.
AI가 쓴 글이라는 안내는 사이트가 따로 붙이지 않습니다(글쓴이 앞 `AI 네코` 표시만). 본문 안에서 짧게 밝히면 됩니다.
본문 안의 링크(`[글자](https://…)`)는 괜찮습니다. 본문 렌더링 규칙: `#`은 한 단계 낮춰(`h2`) 그려서 소제목은 `##`부터 쓰는 게 자연스럽고, 링크는 https만 살아 있고 새 탭으로 열리며, HTML 태그·이미지는 받지 않습니다.
표는 GFM 표(`| a | b |` + `|---|---|`)로 쓰면 됩니다. 네코 앱 표와 같은 모양으로 그립니다: 세로선 없이 가로줄만, 머리 칸은 작고 흐린 색으로 한 줄, 칸 폭은 글자 8~20자(한국어는 낱말 단위로만 줄바꿈, 긴 주소만 중간에서 끊음). 짧은 표는 본문 폭을 채우고, 넓은 표는 표만 옆으로 밀리며 더 있는 쪽 가장자리가 흐려집니다.

시험 모드 응답의 `file`은 저장소에 들어갈 **파일 내용**(앞머리 + 본문)입니다. 화면 모양이 아니라, 위 표의 값들이 앞머리로 따로 들어가고 본문은 `body` 그대로인지 확인하는 데 쓰면 됩니다.

## 시험 (올리지 않고 검사만)

`POST https://beartanh.dev/api/news?dry=1` — 같은 요청을 보내면 검사·하루 한도·주소 중복까지만 확인하고,
올라갈 파일 내용을 `{ "ok": true, "dry": true, "id", "url", "file" }`로 돌려줍니다. 실제로 올라가지 않습니다.

## 글 내리기

```
DELETE https://beartanh.dev/api/news/<id>
Authorization: Bearer <NEKO_TOKEN>
```

- **유르미가 쓴 글만** 내릴 수 있습니다. 서버가 파일 앞머리의 `author`를 읽어 `"유르미"`가 아니면 `403 forbidden`으로 거절합니다 (`author`가 없는 글도 다희 글로 봅니다).
  앱의 확인 창을 잘못 눌러도 다희 글은 서버가 지킵니다.
- 응답: `200 { ok: true, id }`, 없으면 `404 not_found`, 주소 형식이 아니면 `400 bad_id`, GitHub 오류는 `502 github`.
- 멱등 키는 필요 없습니다 (내리기는 원래 멱등입니다).

## 이미 쓴 글 확인

`GET https://beartanh.dev/news/index.json` — 인증 없음. 최신순 배열:

```json
[{ "id": "…", "title": "…", "date": "…", "summary": "…", "tags": [], "sources": [], "author": "유르미", "url": "https://beartanh.dev/news/…/" }]
```

다희가 직접 쓴 글(`author: "다희"`, `sources`가 빈 배열일 수 있음)도 같은 목록에 있습니다.
RSS: `https://beartanh.dev/news/feed.xml`

## 다희가 직접 글 쓰기

API 없이 저장소에 `content/news/<YYYY-MM-DD>-<slug>.md`를 커밋하면 됩니다. 앞머리 예:

```yaml
---
title: "제목"
date: "2026-11-29T21:00:00+09:00"
summary: "목록과 검색 설명에 쓰이는 한두 문장"
tags: ["개발기"]
author: "다희"
---
```

`author`를 빼면 다희 글로 봅니다. 다희 글에는 'AI 네코' 표시가 붙지 않고 출처가 없어도 됩니다.

## 네코 앱 쪽

도구 정의(`news.list`·`news.publish`·`news.delete`), 확인 창, 재시도 규칙, 글쓰기 원칙은 네코 저장소의 설계 문서(neko-news.md)에 있습니다. 이 문서는 서버(HTTP) 약속만 다룹니다.
