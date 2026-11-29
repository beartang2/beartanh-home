/**
 * 스크롤해서 화면에 닿은 덩어리를 부드럽게 보이기 — [data-reveal]이 붙은 요소 (styles.css)
 *  - 미리 그린 HTML에는 숨김이 없음(검색로봇·JS 없는 환경은 늘 보임). 브라우저가 이어 붙인 뒤에만 html.reveal-ready
 *  - 처음부터 화면에 보이는 건 바로 data-in → 깜빡이지 않음
 *  - 움직임 줄이기 설정이면 하지 않음
 */
import { useEffect } from 'react';

export function useReveal(key: unknown) {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = [...document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-in])')];
    const fold = window.innerHeight * 0.92;
    const later = els.filter((el) => {
      if (el.getBoundingClientRect().top < fold) {
        el.setAttribute('data-in', '');
        return false;
      }
      return true;
    });
    document.documentElement.classList.add('reveal-ready');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.setAttribute('data-in', '');
            io.unobserve(e.target);
          }
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    later.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
}
