/**
 * 새 글·고친 글·지운 글 주소를 검색엔진에 바로 알림 (IndexNow, 2026-11-30)
 *
 *   node scripts/indexnow.mjs --from <커밋> --to <커밋>   그 사이 content/news/에서 바뀐 글만 (GitHub Actions가 push 때 돌림)
 *   node scripts/indexnow.mjs --all                        지금 사이트맵(beartanh.dev/sitemap.xml)의 모든 주소 (처음 한 번)
 *   --dry                                                  보낼 주소만 출력
 *
 * 흐름: 유르미(API)·다희(/write/)가 글을 올리면 main에 커밋 → Workers Builds가 배포(1~2분)
 *   → .github/workflows/indexnow.yml이 이 스크립트를 돌림 → 배포가 끝날 때까지 기다림(GitHub의 Workers Builds 체크)
 *   → 새 글은 열리는지(200), 지운 글은 없어졌는지(404) 확인한 주소만 보냄.
 * 어디로: api.indexnow.org 한 곳 — IndexNow에 참여한 검색엔진(네이버·Bing·Yandex 등)에 같이 전달됨. 구글은 안 씀(사이트맵으로).
 * 키: public/<KEY>.txt — 검색엔진이 이 파일로 사이트 주인인지 확인함. 공개용이라 비밀값 아님 (바꾸면 파일 이름·내용도 같이).
 * 실패해도 사이트에는 영향 없음 (알림만 못 감).
 */
import { execFileSync } from 'node:child_process';

const SITE = 'https://beartanh.dev';
const KEY = 'cd28ac96e9640305db02860f61891046';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const CHECK = 'Workers Builds: beartanh-home'; // Cloudflare Workers Builds가 GitHub에 남기는 체크 이름
const WAIT_MS = 15 * 60_000;

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();

/** 상태 코드만 (리디렉트는 따라감) */
async function status(url) {
  try {
    const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
    return res.status;
  } catch {
    return 0;
  }
}

/** from..to 사이 content/news/*.md 변경 → [{url, gone}] (이름이 _로 시작하는 견본 글은 뺌) */
function changedPosts(from, to) {
  let base = from;
  try {
    if (!from || /^0+$/.test(from)) throw new Error();
    git('cat-file', '-e', `${from}^{commit}`);
  } catch {
    base = `${to}~1`; // 새 브랜치 첫 push 등 이전 커밋을 모를 때
  }
  const out = [];
  for (const line of git('diff', '--name-status', '--no-renames', base, to, '--', 'content/news').split('\n')) {
    const m = /^([AMD])\s+content\/news\/([^/]+)\.md$/.exec(line);
    if (!m || m[2].startsWith('_')) continue;
    out.push({ url: `${SITE}/news/${m[2]}/`, gone: m[1] === 'D' });
  }
  return out;
}

/** GitHub에 남는 Workers Builds 체크가 끝날 때까지 (끝나면 결론, 시간이 지나면 null) */
async function waitForDeploy(sha) {
  const token = process.env.GH_TOKEN;
  const repo = process.env.REPO;
  if (!token || !repo) return null;
  const until = Date.now() + WAIT_MS;
  while (Date.now() < until) {
    const res = await fetch(`https://api.github.com/repos/${repo}/commits/${sha}/check-runs?check_name=${encodeURIComponent(CHECK)}`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' }
    });
    if (res.ok) {
      const run = (await res.json()).check_runs?.[0];
      if (run?.status === 'completed') return run.conclusion;
    }
    await sleep(15_000);
  }
  return null;
}

async function send(urlList) {
  const body = JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList });
  // 처음 보낼 때는 검색엔진이 키 파일을 확인하는 동안 403(SiteVerificationNotCompleted)이 올 수 있음 → 1분씩 쉬며 몇 번 더
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body });
    const text = await res.text();
    const verifying = res.status === 403 && text.includes('SiteVerificationNotCompleted');
    // 200 = 받음, 202 = 받았고 키 확인 중(처음 보낼 때). 그 밖은 실패
    const note = { 200: '받음', 202: '받음 (키 확인 중 — 처음 보낼 때)', 400: '요청 형식 오류', 403: verifying ? '키 확인이 아직 안 끝남' : '키 확인 실패', 422: '주소나 키가 맞지 않음', 429: '너무 자주 보냄' }[res.status] ?? '';
    console.log(`IndexNow: ${urlList.length}개 → ${res.status} ${note}`);
    if (res.status === 200 || res.status === 202) return;
    if (verifying && attempt < 6) {
      await sleep(60_000);
      continue;
    }
    console.log(text.slice(0, 500));
    process.exitCode = 1;
    return;
  }
}

async function main() {
  let urls;
  if (args.includes('--all')) {
    // 키 파일이 배포돼 있어야 검색엔진이 확인할 수 있음 → 열릴 때까지
    const until = Date.now() + WAIT_MS;
    while ((await status(`${SITE}/${KEY}.txt`)) !== 200 && Date.now() < until) await sleep(15_000);
    const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
    urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  } else {
    const to = opt('--to') ?? 'HEAD';
    const posts = changedPosts(opt('--from'), to);
    if (!posts.length) return console.log('IndexNow: 바뀐 글 없음');
    if (!args.includes('--dry')) {
      const done = await waitForDeploy(git('rev-parse', to));
      console.log(`IndexNow: 배포 ${done ?? '확인 못 함(시간 초과)'}`);
    }
    // 새·고친 글은 열려야(200), 지운 글은 없어져야(404) 보냄 — 배포가 아직이면 그 주소는 다음 기회에
    urls = [];
    for (const p of posts) {
      const s = args.includes('--dry') ? (p.gone ? 404 : 200) : await status(p.url);
      if (p.gone ? s === 404 : s === 200) urls.push(p.url);
      else console.log(`IndexNow: 건너뜀 ${p.url} (${s})`);
    }
    if (urls.length) urls.push(`${SITE}/news/`); // 목록 페이지도 바뀜
  }
  if (!urls.length) return console.log('IndexNow: 보낼 주소 없음');
  console.log(urls.join('\n'));
  if (!args.includes('--dry')) await send(urls);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
