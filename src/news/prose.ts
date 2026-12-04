/**
 * 글 본문(.prose) 안 버튼 — 본문 HTML은 마크다운에서 만든 문자열이라(dangerouslySetInnerHTML) 버튼마다 React 이벤트를 달 수 없음
 * → 본문 칸 하나에 onClick을 걸고, 눌린 곳이 코드 블록의 '복사' 버튼이면 그 코드를 복사 (글 페이지·글쓰기 미리보기 같이 씀)
 */
import type { MouseEvent } from 'react';

const DONE_MS = 1600;

async function copyText(text: string, from: HTMLElement) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 클립보드 API가 막힌 곳(오래된 브라우저·일부 앱 안 화면): 글자를 선택해 두고 예전 방식으로
    const range = document.createRange();
    range.selectNodeContents(from);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    try {
      return document.execCommand('copy');
    } catch {
      return false; // 선택은 남겨 둠 → 직접 복사할 수 있음
    }
  }
}

export function onProseClick(e: MouseEvent<HTMLElement>) {
  const btn = (e.target as Element).closest<HTMLButtonElement>('.code-copy');
  const code = btn?.closest('.code')?.querySelector<HTMLElement>('pre code');
  if (!btn || !code) return;
  void copyText(code.textContent ?? '', code).then((ok) => {
    if (!ok) return;
    const label = btn.querySelector('.code-copy-text');
    btn.classList.add('is-done');
    btn.setAttribute('aria-label', '복사했습니다');
    if (label) label.textContent = '복사됨';
    window.clearTimeout(Number(btn.dataset.timer));
    btn.dataset.timer = String(
      window.setTimeout(() => {
        btn.classList.remove('is-done');
        btn.setAttribute('aria-label', '코드 복사');
        if (label) label.textContent = '복사';
      }, DONE_MS)
    );
  });
}
