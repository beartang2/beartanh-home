/**
 * 길게 누르기 (2026-12-05) — 위 도구줄 곰돌이 로고를 2초 누르고 있으면 곰돌이 굴(/den/, 글쓰기 로그인 입구)로
 *  - 0.35초까지는 그냥 누르기로 봄(아무 표시 없음) → 그 뒤부터 곰돌이가 점점 세게 흔들림(.is-holding, CSS) → 2초에 펑
 *  - 다 누르기 전에 손을 떼거나·밖으로 나가거나·스크롤하면 취소. 흔들리기 시작한 뒤(0.35초~)엔 손을 떼도 홈으로 가지 않음
 *    (길게 누르다 그만둔 것 → 링크 눌림을 막음). 다 누른 뒤의 눌림도 막음
 *  - 휴대폰 길게 누르기 메뉴(링크 미리보기·복사)는 CSS(-webkit-touch-callout)와 contextmenu 막기로 끔
 *  - 이벤트만 다루므로 미리 그린 화면과 첫 화면이 같음 (hydrate)
 */
import { useEffect, useRef, type RefObject } from 'react';

export const HOLD_MS = 2000;
const QUIET_MS = 350;

export function useLongPress(ref: RefObject<HTMLElement | null>, onDone: () => void, ms = HOLD_MS) {
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    let quiet = 0;
    let fired = false;
    let held = false; // 0.35초를 넘겨 누름 (흔들리기 시작함)
    let startX = 0;
    let startY = 0;

    const reset = () => {
      window.clearTimeout(timer);
      window.clearTimeout(quiet);
      el.classList.remove('is-holding');
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return; // 왼쪽 버튼·손가락만
      fired = false;
      held = false;
      startX = e.clientX;
      startY = e.clientY;
      reset();
      quiet = window.setTimeout(() => {
        held = true;
        el.classList.add('is-holding');
      }, QUIET_MS);
      timer = window.setTimeout(() => {
        fired = true;
        reset();
        el.classList.add('is-popped');
        window.setTimeout(() => el.classList.remove('is-popped'), 400);
        try {
          navigator.vibrate?.(18);
        } catch {
          /* 진동 없는 기기 */
        }
        done.current();
      }, ms);
    };
    const move = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) reset(); // 끌거나 스크롤하면 취소
    };
    const click = (e: MouseEvent) => {
      if (!fired && !held) return;
      fired = held = false;
      e.preventDefault(); // 길게 누른 뒤 손을 뗄 때 생기는 눌림 → 홈으로 가지 않게
      e.stopPropagation();
    };
    const menu = (e: Event) => {
      if (held || fired) e.preventDefault();
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', reset);
    el.addEventListener('pointercancel', reset);
    el.addEventListener('pointerleave', reset);
    el.addEventListener('click', click, true);
    el.addEventListener('contextmenu', menu);
    return () => {
      reset();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', reset);
      el.removeEventListener('pointercancel', reset);
      el.removeEventListener('pointerleave', reset);
      el.removeEventListener('click', click, true);
      el.removeEventListener('contextmenu', menu);
    };
  }, [ref, ms]);
}

/** 페이지 이동 — 진짜 링크를 눌러서 (미리보기 한 파일에서는 main.tsx가 링크 눌림을 받아 화면을 바꿈) */
export function go(path: string) {
  const a = document.createElement('a');
  a.href = path;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
