/**
 * '쓰는 기술' — 분야 탭(유리 도구) + 로고·이름 목록(플랫)
 * 분야를 모두 HTML에 두고 지금 탭이 아닌 건 hidden → 검색로봇·JS 꺼진 화면도 전부 읽을 수 있음
 * 키보드: ←/→로 탭 이동 (WAI-ARIA 탭 패턴)
 * 폰에선 탭이 한 줄에 다 안 들어가 옆으로 밀림 → 더 있는 쪽 끝에 흐림 + 화살표(누르면 그쪽으로 넘김, 2026-12-02).
 *   화살표는 처음 보일 때 살짝 두 번 움직여 밀 수 있다는 걸 알려 줌. 고른 탭은 늘 보이는 자리로 끌어옴
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

const reduceMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={dir === "right" ? "m9 18 6-6-6-6" : "m15 18-6-6 6-6"} />
  </svg>
);
import { stackGroups } from "../data/stack";
import Glyph from "./Glyph";

export default function StackTabs() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const strip = useRef<HTMLDivElement>(null);
  // 양쪽에 더 있는지 (첫 화면은 서버와 같게 둘 다 false → 브라우저에서 잼)
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const update = () =>
      setMore({
        left: el.scrollLeft > 4,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const select = (i: number) => {
    setActive(i);
    tabs.current[i]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: reduceMotion() ? "auto" : "smooth",
    });
  };

  const page = (dir: 1 | -1) => {
    const el = strip.current;
    if (el)
      el.scrollBy({
        left: dir * el.clientWidth * 0.7,
        behavior: reduceMotion() ? "auto" : "smooth",
      });
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = stackGroups.length;
    const next = (active + (e.key === "ArrowRight" ? 1 : n - 1)) % n;
    select(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="stack">
      <div className="seg-wrap">
        <div
          ref={strip}
          className="glass seg"
          role="tablist"
          aria-label="분야"
          onKeyDown={onKey}
        >
          {stackGroups.map((g, i) => (
            <button
              key={g.key}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`stack-tab-${g.key}`}
              aria-selected={i === active}
              aria-controls={`stack-panel-${g.key}`}
              tabIndex={i === active ? 0 : -1}
              className={i === active ? "seg-btn is-active" : "seg-btn"}
              onClick={() => select(i)}
            >
              {g.title}
            </button>
          ))}
        </div>
        {/* 화면 읽기 프로그램은 탭 목록을 그대로 읽으니 화살표는 숨김, Tab으로도 안 멈춤 */}
        {(["left", "right"] as const).map((dir) => (
          <button
            key={dir}
            type="button"
            className={
              more[dir]
                ? `seg-more seg-more--${dir} is-on`
                : `seg-more seg-more--${dir}`
            }
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => page(dir === "right" ? 1 : -1)}
          >
            <Chevron dir={dir} />
          </button>
        ))}
      </div>
      {stackGroups.map((g, i) => (
        <ul
          key={g.key}
          id={`stack-panel-${g.key}`}
          role="tabpanel"
          aria-labelledby={`stack-tab-${g.key}`}
          className="stack-grid"
          hidden={i !== active}
        >
          {g.items.map((it) => (
            <li key={it.name}>
              <Glyph icon={it.icon} size={30} />
              <span>{it.name}</span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
