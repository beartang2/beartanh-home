/**
 * 글 파일 앞머리 읽기 (Worker용, 의존성 없음)
 * 발행 API·글쓰기 페이지가 쓰는 모양(toNewsFile: 한 줄에 `키: JSON 값`)을 읽음. 'author: 다희'처럼 따옴표 없는 글자도 받음
 * YAML 여러 줄 목록(- 항목) 같은 다른 모양은 unsupported로 알려서, 글쓰기 페이지가 잘못 고쳐 쓰지 않게 함
 */
export interface ParsedNews {
  head: Record<string, unknown>;
  body: string;
  /** 읽지 못한 앞머리 줄이 있음 */
  unsupported: boolean;
}

export function parseNewsFile(text: string): ParsedNews | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!m) return null;
  const head: Record<string, unknown> = {};
  let unsupported = false;
  for (const line of m[1]!.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const kv = /^([A-Za-z_][\w-]*):[ \t]*(.*?)[ \t]*$/.exec(line);
    if (!kv) {
      unsupported = true;
      continue;
    }
    const raw = kv[2]!;
    let value: unknown = raw;
    if (raw === '') unsupported = true; // 다음 줄에 이어지는 YAML 목록·여러 줄 글
    else if (/^["[{]/.test(raw) || /^(?:true|false|null|-?\d)/.test(raw)) {
      try {
        value = JSON.parse(raw);
      } catch {
        unsupported = true;
      }
    } else if (/^'.*'$/.test(raw)) value = raw.slice(1, -1).replace(/''/g, "'");
    head[kv[1]!] = value;
  }
  return { head, body: m[2]!.replace(/^\s*\n/, '').replace(/\s+$/, ''), unsupported };
}
