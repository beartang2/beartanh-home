# 글쓰기 페이지 (/write/)

다희가 브라우저에서 블로그 글을 쓰고, 고치고, 내리는 페이지입니다. 썸네일도 여기서 올립니다.

- 주소: `https://beartanh.dev/write/` (메뉴에는 없습니다). 위 도구줄 곰돌이 로고를 2초 길게 누르면 나오는 곰돌이 굴(`/den/`)의 로그인 버튼으로도 들어옵니다
- **글쓰기·편집 버튼** (2026-12-04): 이 페이지에 한 번 로그인한 브라우저에서는 글 목록 위에 '새 글 쓰기', 글 페이지 위에 '편집' 버튼이 보입니다. 누르면 `/write/?new=1`·`/write/?edit=<글 id>`로 바로 그 화면이 열립니다. 버튼은 그 브라우저에 남긴 표시(`localStorage` `beartanh-owner`)로만 보이고, 실제로 쓰고 고치는 건 여전히 Access 로그인과 서버 확인을 거칩니다 (`src/lib/owner.ts`). 다른 계정으로 들어가 403이 나면 표시를 지웁니다.
- 로그인: **Cloudflare Access**가 페이지 앞에서 받습니다. 허용한 메일(dhkim@beartanh.dev)로 받은 일회용 코드를 넣으면 들어갑니다.
- 서버(Worker)도 Access가 붙여 주는 서명 토큰을 직접 다시 확인합니다(`worker/access.ts`). 그래서 Access 설정이 빠져도 토큰 없이는 글을 바꿀 수 없습니다.

## 처음 한 번 설정 (다희가 할 일, 10분쯤)

1. **Zero Trust 켜기** — Cloudflare 대시보드 왼쪽 메뉴 **Zero Trust**. 처음이면 팀 이름을 정합니다(예: `beartanh` → 팀 도메인 `beartanh.cloudflareaccess.com`). 요금제는 **Free**(50명까지 무료)를 고릅니다.
2. **앱 만들기** — Zero Trust → **Access controls → Applications → Add an application → Self-hosted**
   - Application name: `beartanh 글쓰기`
   - Session duration: `24 hours` (원하는 만큼)
   - 보호할 주소(Public hostname / Destinations) 두 개
     - Domain `beartanh.dev`, Path `write`
     - Domain `beartanh.dev`, Path `api/admin`
3. **정책(Policy)** — 이름 `다희만`, Action **Allow**, Include → **Emails** → `dhkim@beartanh.dev`
4. **로그인 방법** — 기본값 **One-time PIN**(메일로 받는 코드)이면 됩니다. GitHub 로그인을 더해도 됩니다(그때는 GitHub 계정의 메일도 정책과 `OWNER_EMAIL`에 넣어야 합니다).
5. 저장한 뒤 앱을 다시 열어 **Application Audience (AUD) Tag**를 복사합니다.
6. **팀 이름**과 **AUD Tag**를 `wrangler.jsonc`의 `ACCESS_TEAM_DOMAIN`(`https://<팀 이름>.cloudflareaccess.com`)과 `ACCESS_AUD`에 넣고 배포합니다. 둘 다 비밀값이 아닙니다.
7. `GITHUB_TOKEN` 비밀값이 있어야 저장소에 커밋할 수 있습니다(유르미 발행 API와 같은 값, `docs/neko-news-api.md`).

## 할 수 있는 일

| | |
|---|---|
| 목록 | 저장소의 글 전부(다희·유르미). 사이트에 이미 있는지, 배포를 기다리는지 표시 |
| 새 글 | 제목·요약·주소 꼬리·태그·썸네일·본문(마크다운)·출처(선택). 넓은 화면은 오른쪽, 좁은 화면은 탭으로 글 페이지 모양 미리보기 |
| 본문 도구 막대 | 굵게·기울임·취소선·형광펜·글자색(핵심·긍정·경고)·글자 크기(작게·크게·아주 크게)·위 첨자·아래 첨자 / 인라인 코드·키 표기·링크 / 소제목·작은 소제목·인용·목록·번호 목록 / 코드 블록·표·구분선·알림 상자(다섯 가지)·그림·각주. 색·크기는 정해 둔 것만 고름(색 피커 없음 — 다크 모드에서도 읽히게), 같은 걸 다시 고르면 풀림. 단축키 Ctrl/⌘ + B(굵게)·I(기울임)·K(링크)·E(코드). 되돌리기(Ctrl/⌘+Z) 됨 (`src/write/Toolbar.tsx`, 규칙은 `mdEdit.ts`). 문법은 `docs/neko-news-api.md`의 '글 꾸미기 문법' |
| 본문 그림 | 그림 버튼·붙여 넣기·끌어다 놓기 → 브라우저가 가로 1600px 이하 WebP로 줄이고(사진 속 위치 정보 같은 메타데이터는 빠짐) `![그림 설명](/news-images/img-<해시>-<가로>x<세로>.webp)`를 넣음. **그림 설명이 캡션**. 올리기 전까지는 미리보기에서만 보이고, 올리면 글과 같은 커밋으로 저장소에 들어감 |
| 수정 | 주소는 그대로. 고친 날(`updated`)이 글 페이지에 표시됨. 유르미 글은 출처가 1개 이상 필요 |
| 삭제 | 글과 썸네일을 함께 지움 (목록 줄 오른쪽 아이콘: 보기·수정·삭제, 삭제는 한 번 더 확인) |
| 썸네일 | 그림을 고르거나 끌어다 놓거나 붙여 넣으면 브라우저가 1200×630으로 가운데를 맞춰 잘라 WebP로 줄임(Safari는 JPEG). 목록·글 맨 위·공유 이미지(og:image)에 쓰임 |
| 임시 저장 | 쓰는 중인 내용은 그 브라우저에 자동 저장. 다시 열면 이어 쓸지 물음 |

- 글과 썸네일은 **커밋 하나**로 올라갑니다(`public/news-images/<글 id>-<해시>.webp` + `content/news/<id>.md`) → 배포도 한 번, 1~2분 뒤 사이트에 보입니다.
- 다른 곳(유르미, 다른 기기)에서 그사이 같은 글을 바꿨으면 `409`로 막고 다시 열라고 안내합니다.
- 본문 그림은 직접 올린 그림만 넣을 수 있습니다(다른 사이트 그림 주소는 안 됨, 유르미 글과 같은 규칙 — `worker/images.ts`). 글을 고치며 본문에서 뺀 그림 파일은 지우지 않고 남겨 둡니다(다른 글이 같은 그림을 쓸 수 있어서).
- 앞머리를 YAML 여러 줄 목록처럼 손으로 쓴 글은 편집기가 잘못 고쳐 쓰지 않도록 열지 않습니다. 저장소에서 직접 고치십시오.

## API (Worker, `worker/admin.ts`)

모두 Access 토큰(`Cf-Access-Jwt-Assertion`)과 `OWNER_EMAIL` 확인을 거칩니다.

| 요청 | 하는 일 |
|---|---|
| `GET /api/admin/me` | 로그인한 메일 |
| `GET /api/admin/posts` | 글 목록 |
| `GET /api/admin/posts/<id>` | 글 하나 (앞머리 값 + 본문 + `sha`) |
| `POST /api/admin/posts` | 새 글. `thumbnail: { data: <base64> }` 또는 `null`, 본문 그림 `images: [{ path, data }]` |
| `PUT /api/admin/posts/<id>` | 수정. `sha` 필수. `thumbnail`: 지금 주소(그대로) · `{ data }`(바꿈) · `null`(뺌), `images`는 새로 넣은 그림만 |
| `DELETE /api/admin/posts/<id>` | 삭제 (썸네일도) |

실패하면 `{ ok: false, code, errors }`. `code`: `unauthorized`(401) · `forbidden`(403) · `access_not_configured`(503) · `invalid`/`bad_image`/`unsupported_format`(422) · `duplicate`/`changed`(409) · `not_found`(404) · `too_large`(413)
