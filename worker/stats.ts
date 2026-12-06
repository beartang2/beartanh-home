/**
 * 글 조회수·좋아요 — 로그인 없이 누구나 쓰는 공개 API (/api/stats/*)
 *
 * POST /api/stats/<글 id>/view   {}               조회 한 번 세고 { views, likes, liked } (같은 사람은 하루에 한 번만 셈)
 * POST /api/stats/<글 id>/like   { "like": true }  좋아요 켜기·끄기 → { views, likes, liked }
 *
 * 같은 사람 구분 — 로그인이 없어서 완벽하게 막을 수는 없고, 흔한 방법(쿠키 지우기·스크립트)까지 막는 수준
 *  1) 처음 오면 무작위 방문자 번호를 쿠키(bt_v, HttpOnly, 1년, /api/stats/에만 전송)로 줌. 저장하는 건 번호의 해시뿐
 *  2) 쿠키를 지우고 다시 누르는 것도 막으려고 IP를 봄. IP는 그날(한국 시간)만 쓰는 무작위 소금과 섞은 해시로만 다루고,
 *     날짜가 바뀌면 소금과 IP 해시를 지움 (어제의 IP 해시는 다시 맞춰 볼 수 없음)
 *     → 같은 IP에서 하루에 한 글에 좋아요 LIKE_PER_IP명·조회 VIEW_PER_IP명까지만 셈 (회사·학교·통신사처럼 IP를 같이 쓰는 경우가 있어 1명이 아님)
 *  3) 다른 사이트가 방문자 몰래 누르게 하는 요청은 Origin·Sec-Fetch-Site 확인 + JSON 본문만 받아서 막음
 *  4) 검색로봇(User-Agent)은 조회수에 안 셈
 * 저장: Durable Object 하나(SQLite)에 모든 글 — 개인 사이트 규모라 하나로 충분하고, 나중에 목록에 숫자를 붙일 때 한 번에 읽을 수 있음
 * 개인정보 처리방침(src/pages/Privacy.tsx)의 '조회수·좋아요' 내용과 같이 고침
 */
import { DurableObject } from 'cloudflare:workers';
import { kstDate } from '../src/news/schema';
import { fail, type Env } from './env';
import { sha256Hex } from './idempotency';

/** 같은 IP(그날)에서 한 글에 셀 수 있는 사람 수 */
const LIKE_PER_IP = 3;
const VIEW_PER_IP = 5;

const ID_RE = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,80}$/;
const COOKIE = 'bt_v';
const COOKIE_RE = new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{32})(?:;|$)`);
const BOT_RE = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|curl|wget|python|httpclient|okhttp|axios|node-fetch/i;

export type Stats = { views: number; likes: number; liked: boolean };
type LikeResult = Stats & { limited?: true };

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

export class NewsStats extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS counts (id TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, likes INTEGER NOT NULL DEFAULT 0)');
    // 오늘 조회한 사람 (날짜가 바뀌면 전부 지움)
    sql.exec('CREATE TABLE IF NOT EXISTS seen (id TEXT NOT NULL, who TEXT NOT NULL, ip TEXT NOT NULL, PRIMARY KEY (id, who))');
    sql.exec('CREATE INDEX IF NOT EXISTS seen_ip ON seen (id, ip)');
    // 좋아요 (취소하면 지움). ip는 누른 날만 남고 날짜가 바뀌면 NULL
    sql.exec('CREATE TABLE IF NOT EXISTS likes (id TEXT NOT NULL, who TEXT NOT NULL, ip TEXT, created INTEGER NOT NULL, PRIMARY KEY (id, who))');
    sql.exec('CREATE INDEX IF NOT EXISTS likes_ip ON likes (id, ip)');
    sql.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  }

  /** 오늘(한국 시간)의 소금. 날짜가 바뀐 뒤 첫 요청에서 새 소금을 만들고 어제까지의 조회 기록·IP 해시를 지움 */
  private salt(): string {
    const sql = this.ctx.storage.sql;
    const day = kstDate();
    const meta = Object.fromEntries(sql.exec<{ k: string; v: string }>('SELECT k, v FROM meta').toArray().map((r) => [r.k, r.v]));
    if (meta.day === day && meta.salt) return meta.salt;
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    sql.exec('DELETE FROM seen');
    sql.exec('UPDATE likes SET ip = NULL WHERE ip IS NOT NULL');
    sql.exec("INSERT INTO meta (k, v) VALUES ('day', ?), ('salt', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", day, salt);
    return salt;
  }

  private ipHash(ip: string) {
    return sha256Hex(`${this.salt()}|${ip}`).then((h) => h.slice(0, 32));
  }

  private stats(id: string, who: string): Stats {
    const sql = this.ctx.storage.sql;
    const c = sql.exec<{ views: number; likes: number }>('SELECT views, likes FROM counts WHERE id = ?', id).toArray()[0];
    const liked = sql.exec('SELECT 1 FROM likes WHERE id = ? AND who = ?', id, who).toArray().length > 0;
    return { views: c?.views ?? 0, likes: c?.likes ?? 0, liked };
  }

  /** 조회 (count가 false면 세지 않고 숫자만). 해시를 만든 뒤에는 await 없이 읽고 써서 요청끼리 끼어들지 않음 */
  async view(id: string, who: string, ip: string, count: boolean): Promise<Stats> {
    if (count) {
      const h = await this.ipHash(ip);
      const sql = this.ctx.storage.sql;
      const seen = sql.exec('SELECT 1 FROM seen WHERE id = ? AND who = ?', id, who).toArray().length > 0;
      if (!seen) {
        const n = sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM seen WHERE id = ? AND ip = ?', id, h).one().n;
        sql.exec('INSERT INTO seen (id, who, ip) VALUES (?, ?, ?)', id, who, h);
        if (n < VIEW_PER_IP) sql.exec('INSERT INTO counts (id, views) VALUES (?, 1) ON CONFLICT(id) DO UPDATE SET views = views + 1', id);
      }
    }
    return this.stats(id, who);
  }

  /** 좋아요 켜기(on)·끄기. 이미 그 상태면 그대로 (여러 번 보내도 한 번만 셈) */
  async like(id: string, who: string, ip: string, on: boolean): Promise<LikeResult> {
    const h = await this.ipHash(ip);
    const sql = this.ctx.storage.sql;
    const has = sql.exec('SELECT 1 FROM likes WHERE id = ? AND who = ?', id, who).toArray().length > 0;
    if (on && !has) {
      const n = sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM likes WHERE id = ? AND ip = ?', id, h).one().n;
      if (n >= LIKE_PER_IP) return { ...this.stats(id, who), limited: true };
      sql.exec('INSERT INTO likes (id, who, ip, created) VALUES (?, ?, ?, ?)', id, who, h, Date.now());
      sql.exec('INSERT INTO counts (id, likes) VALUES (?, 1) ON CONFLICT(id) DO UPDATE SET likes = likes + 1', id);
    } else if (!on && has) {
      sql.exec('DELETE FROM likes WHERE id = ? AND who = ?', id, who);
      sql.exec('UPDATE counts SET likes = MAX(likes - 1, 0) WHERE id = ?', id);
    }
    return this.stats(id, who);
  }
}

/** 이 isolate에서 있다고 확인한 글 (없는 글은 매번 확인 — 새 글이 막 배포됐을 수 있어서) */
const known = new Set<string>();

async function articleExists(env: Env, origin: string, id: string): Promise<boolean> {
  if (known.has(id)) return true;
  const res = await env.ASSETS.fetch(new Request(`${origin}/news/${id}/`, { method: 'HEAD' }));
  if (res.ok) known.add(id);
  return res.ok;
}

export async function stats(req: Request, env: Env, url: URL): Promise<Response> {
  let newCookie: string | null = null;
  const reply = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        ...(newCookie ? { 'set-cookie': `${COOKIE}=${newCookie}; Path=/api/stats/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } : {})
      }
    });
  const failWith = (status: number, code: string, msg: string) => reply(status, fail(status, code, msg).body);

  const m = /^\/api\/stats\/([^/]+)\/(view|like)$/.exec(url.pathname);
  if (!m) return failWith(404, 'not_found', '없는 API입니다');
  if (req.method !== 'POST') return failWith(405, 'method', 'POST로만 보낼 수 있습니다');

  // 이 사이트 화면에서 보낸 요청만 (다른 사이트의 폼·스크립트가 방문자 몰래 누르지 못하게)
  const origin = req.headers.get('origin');
  const site = req.headers.get('sec-fetch-site');
  if ((origin && origin !== url.origin) || (site && site !== 'same-origin')) return failWith(403, 'cross_site', '이 사이트에서만 누를 수 있습니다');
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return failWith(415, 'json_only', 'JSON으로 보내 주십시오');

  const id = decodeURIComponent(m[1]!);
  if (!ID_RE.test(id)) return failWith(400, 'bad_id', '글 주소 형식이 아닙니다');
  if (!(await articleExists(env, url.origin, id))) return failWith(404, 'no_article', '없는 글입니다');

  let body: unknown = {};
  const text = await req.text();
  if (text.length > 1024) return failWith(413, 'too_large', '요청이 너무 큽니다');
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      return failWith(400, 'bad_json', 'JSON이 아닙니다');
    }
  }

  let vid = COOKIE_RE.exec(req.headers.get('cookie') ?? '')?.[1];
  if (!vid) vid = newCookie = hex(crypto.getRandomValues(new Uint8Array(16)));
  const who = (await sha256Hex(`v|${vid}`)).slice(0, 32);
  const ip = req.headers.get('cf-connecting-ip') ?? '';
  const box = env.NEWS_STATS.getByName('all');

  if (m[2] === 'view') {
    const ua = req.headers.get('user-agent') ?? '';
    const s = await box.view(id, who, ip, ua !== '' && !BOT_RE.test(ua));
    return reply(200, { ok: true, ...s });
  }

  const on = (body as { like?: unknown } | null)?.like;
  if (typeof on !== 'boolean') return failWith(400, 'bad_like', 'like는 true나 false여야 합니다');
  const { limited, ...s } = await box.like(id, who, ip, on);
  if (limited) return reply(429, { ...fail(429, 'too_many', '같은 곳에서 오늘 이 글에 좋아요가 너무 많이 눌렸습니다. 내일 다시 눌러 주십시오').body, ...s });
  return reply(200, { ok: true, ...s });
}
