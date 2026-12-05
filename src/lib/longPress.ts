/**
 * 길게 누르기 (2026-12-05) — 위 도구줄 곰돌이 로고를 2초 누르고 있으면 곰돌이 굴(/den/, 글쓰기 로그인 입구)로
 *  - 0.35초까지는 그냥 누르기로 봄(아무 표시 없음) → 그 뒤부터 곰돌이가 점점 세게 흔들림(.is-holding, CSS) → 2초에 펑
 *  - 다 누르기 전에 손을 떼거나·밖으로 나가거나·끌면 취소. 흔들리기 시작한 뒤(0.35초~)엔 손을 떼도 홈으로 가지 않음
 *  - 터치: 휴대폰 브라우저는 길게 누르면 글자 선택·링크 미리보기·끌기를 먼저 시작해서 누르기가 끊겼음 (2026-12-05 다희 폰)
 *    → touchstart에서 기본 동작을 막고(passive: false), 짧게 누른 건 직접 링크로 이동. CSS로도 선택·메뉴를 끔
 *  - 마우스·펜: pointer 이벤트로 같은 동작, 다 누르거나 길게 누르다 그만둔 뒤 생기는 눌림(click)은 막음
 *  - 이벤트만 다루므로 미리 그린 화면과 첫 화면이 같음 (hydrate)
 */
import { useEffect, useRef, type RefObject } from 'react';

export const HOLD_MS = 2000;
const QUIET_MS = 350;
const SLOP = 12; // 이만큼 넘게 움직이면 누르기가 아니라 끌기로 봄 (px)

export function useLongPress(ref: RefObject<HTMLElement | null>, onDone: () => void, ms = HOLD_MS) {
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    let quiet = 0;
    let fired = false; // 2초를 다 채움
    let held = false; // 0.35초를 넘겨 누름 (흔들리기 시작함)
    let moved = false;
    let startX = 0;
    let startY = 0;

    const reset = () => {
      window.clearTimeout(timer);
      window.clearTimeout(quiet);
      el.classList.remove('is-holding');
    };
    const start = (x: number, y: number) => {
      fired = held = moved = false;
      startX = x;
      startY = y;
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
    const track = (x: number, y: number) => {
      if (Math.hypot(x - startX, y - startY) > SLOP) {
        moved = true;
        reset();
      }
    };

    // ── 터치 ──
    const touchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return reset();
      e.preventDefault(); // 글자 선택·링크 미리보기·끌기를 시작하지 않게 (그래서 click도 안 생김 → 짧게 누른 건 touchEnd에서 이동)
      const t = e.touches[0]!;
      start(t.clientX, t.clientY);
    };
    const touchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) track(t.clientX, t.clientY);
    };
    const touchEnd = () => {
      const tap = !fired && !held && !moved;
      reset();
      if (tap) go(el.getAttribute('href') ?? '/'); // 짧게 누름 → 원래 링크(홈)
    };

    // ── 마우스·펜 ──
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0) return; // 터치는 위에서
      start(e.clientX, e.clientY);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') track(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') reset();
    };
    const click = (e: MouseEvent) => {
      if (!fired && !held && !moved) return;
      fired = held = moved = false;
      e.preventDefault(); // 길게 누른 뒤 손을 뗄 때 생기는 눌림 → 홈으로 가지 않게
      e.stopPropagation();
    };
    const block = (e: Event) => e.preventDefault(); // 길게 누르기 메뉴·글자 선택·끌기

    el.addEventListener('touchstart', touchStart, { passive: false });
    el.addEventListener('touchmove', touchMove, { passive: true });
    el.addEventListener('touchend', touchEnd);
    el.addEventListener('touchcancel', reset);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('click', click, true);
    el.addEventListener('contextmenu', block);
    el.addEventListener('selectstart', block);
    el.addEventListener('dragstart', block);
    return () => {
      reset();
      el.removeEventListener('touchstart', touchStart);
      el.removeEventListener('touchmove', touchMove);
      el.removeEventListener('touchend', touchEnd);
      el.removeEventListener('touchcancel', reset);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('pointerleave', up);
      el.removeEventListener('click', click, true);
      el.removeEventListener('contextmenu', block);
      el.removeEventListener('selectstart', block);
      el.removeEventListener('dragstart', block);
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
