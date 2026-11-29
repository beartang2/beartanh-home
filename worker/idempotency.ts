/**
 * Idempotency-Key — IETF 초안 draft-ietf-httpapi-idempotency-key-header-07을 따름
 *  - 값은 Structured Field(RFC 8941/9651)의 String: 따옴표로 감싼 글자 (예: "8e03978e-40d5-43e8-bc93-6894a57f9324")
 *  - 키 + 요청 지문(fingerprint)으로 같은 요청인지 가림. 지문은 검사를 통과한 글 내용의 SHA-256
 */
import type { NewsInput } from '../src/news/schema';

const MAX_KEY = 255;

/**
 * sf-string = DQUOTE *( unescaped / "\" ( DQUOTE / "\" ) ) DQUOTE, 글자는 0x20~0x7E
 * 뒤에 붙는 ;파라미터는 받아 주되 쓰지 않음
 */
export function parseIdempotencyKey(header: string | null): { ok: true; key: string } | { ok: false; reason: 'missing' | 'invalid' } {
  if (header === null || !header.trim()) return { ok: false, reason: 'missing' };
  const s = header.trim();
  if (s[0] !== '"') return { ok: false, reason: 'invalid' };
  let key = '';
  let i = 1;
  for (; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 0x5c) {
      const next = s[i + 1];
      if (next !== '"' && next !== '\\') return { ok: false, reason: 'invalid' };
      key += next;
      i++;
    } else if (c === 0x22) break;
    else if (c < 0x20 || c > 0x7e) return { ok: false, reason: 'invalid' };
    else key += s[i];
  }
  if (i >= s.length) return { ok: false, reason: 'invalid' }; // 닫는 따옴표 없음
  const rest = s.slice(i + 1).trim();
  if (rest && !rest.startsWith(';')) return { ok: false, reason: 'invalid' };
  if (!key || key.length > MAX_KEY) return { ok: false, reason: 'invalid' };
  return { ok: true, key };
}

export async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 같은 글인지: 검사·정리를 마친 값으로 (앞뒤 공백 차이 같은 건 같은 글로 봄) */
export const fingerprint = (v: NewsInput) => sha256Hex(JSON.stringify([v.title, v.summary, v.body, v.tags, v.sources, v.slug ?? null]));
