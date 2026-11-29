/**
 * Cloudflare Access 로그인 확인 — 글쓰기 페이지(/write/)와 관리 API(/api/admin/*)
 *
 * Cloudflare Access가 이 경로 앞에서 로그인(다희 메일만 허용)을 받고, 통과한 요청에 서명된 토큰(JWT)을
 * Cf-Access-Jwt-Assertion 헤더로 붙여 보냄. 여기서는 그 토큰을 직접 검증함:
 *   서명(RS256, 팀 도메인의 공개 키) · iss(팀 도메인) · aud(이 앱의 AUD 태그) · exp/nbf · 메일이 OWNER_EMAIL인지
 * → Access 설정이 빠지거나 잘못돼도 토큰 없이는 API가 아무것도 하지 않음
 * 설정값: wrangler.jsonc vars의 ACCESS_TEAM_DOMAIN, ACCESS_AUD, OWNER_EMAIL (비밀값 아님)
 *   ACCESS_TEAM_DOMAIN은 쉼표로 여러 개 가능 (팀 이름을 바꾸는 동안 옛 주소로 받은 로그인도 통과시키려고). 토큰의 iss가 이 중 하나여야 하고, 키도 그 주소에서 받음
 */
import { fail, type ApiResult, type Env } from './env';

type Jwk = JsonWebKey & { kid?: string };
let jwks: { team: string; at: number; keys: Jwk[] } | null = null;

const b64url = (s: string) => {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b + '='.repeat((4 - (b.length % 4)) % 4)), (c) => c.charCodeAt(0));
};
const jsonPart = (s: string): Record<string, unknown> => JSON.parse(new TextDecoder().decode(b64url(s)));

async function keyFor(team: string, kid: string): Promise<CryptoKey | null> {
  for (const refresh of [false, true]) {
    // 키는 약 6주마다 바뀜 → 한 시간 동안 기억하고, 모르는 kid가 오면 한 번 새로 받음
    if (refresh || !jwks || jwks.team !== team || Date.now() - jwks.at > 3_600_000) {
      const res = await fetch(`${team}/cdn-cgi/access/certs`);
      if (!res.ok) throw new Error(`Access 공개 키를 받지 못했어요 (${res.status})`);
      jwks = { team, at: Date.now(), keys: ((await res.json()) as { keys: Jwk[] }).keys ?? [] };
    }
    const jwk = jwks.keys.find((k) => k.kid === kid);
    if (jwk) return crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (refresh) return null;
  }
  return null;
}

export async function verifyAccess(req: Request, env: Env): Promise<{ ok: true; email: string } | { ok: false; res: ApiResult }> {
  const teams = (env.ACCESS_TEAM_DOMAIN ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const aud = env.ACCESS_AUD ?? '';
  const owners = (env.OWNER_EMAIL ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!teams.length || !aud || !owners.length) return { ok: false, res: fail(503, 'access_not_configured', 'Cloudflare Access 설정이 아직 없습니다 (ACCESS_TEAM_DOMAIN·ACCESS_AUD·OWNER_EMAIL)') };
  const denied = (why: string) => ({ ok: false as const, res: fail(401, 'unauthorized', why) });

  const token = req.headers.get('cf-access-jwt-assertion') ?? '';
  const parts = token.split('.');
  if (parts.length !== 3) return denied('로그인이 필요합니다');
  try {
    const header = jsonPart(parts[0]!);
    const claims = jsonPart(parts[1]!);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return denied('토큰 형식이 아닙니다');
    // 발급처(iss)가 우리 팀 주소일 때만, 그 주소의 공개 키로 확인
    const team = teams.find((t) => t === claims.iss);
    if (!team) return denied('토큰 발급처가 다릅니다');
    const key = await keyFor(team, header.kid);
    if (!key) return denied('토큰 서명 키를 찾지 못했습니다');
    const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]!), signed))) return denied('토큰 서명이 맞지 않습니다');
    const now = Date.now() / 1000;
    const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!auds.includes(aud)) return denied('이 앱의 토큰이 아닙니다');
    if (typeof claims.exp !== 'number' || claims.exp < now - 30) return denied('로그인이 만료됐습니다');
    if (typeof claims.nbf === 'number' && claims.nbf > now + 30) return denied('아직 쓸 수 없는 토큰입니다');
    const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : '';
    if (!owners.includes(email)) return { ok: false, res: fail(403, 'forbidden', '글을 쓸 수 있는 계정이 아닙니다') };
    return { ok: true, email };
  } catch (e) {
    return denied(e instanceof Error && e.message.startsWith('Access') ? e.message : '토큰을 읽지 못했습니다');
  }
}
