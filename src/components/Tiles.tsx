/**
 * 목록 한 줄: 프로젝트(그림 · 이름 · 한 줄 · 상태 · 날짜)와 글(날짜 · 글쓴이 · 제목 · 요약)
 * 카드 대신 가는 선으로만 나눠서 본문을 플랫하게. 줄 전체가 링크
 */
import type { CSSProperties } from 'react';
import { projectPath, statusLabel, type Project } from '../data/projects';
import { AI_AUTHOR, asset } from '../data/site';
import { newsDateTimeLabel, newsPath, type NewsMeta } from '../news/types';
import { BearMark, Icon } from './Chrome';

export function ProjectThumb({ p, large = false }: { p: Project; large?: boolean }) {
  return (
    <span className={large ? 'thumb thumb--large' : 'thumb'} style={{ background: p.tint }}>
      {p.image ? (
        <img src={asset(p.image)} alt="" loading={large ? 'eager' : 'lazy'} decoding="async" width={1200} height={630} />
      ) : p.mark === 'bear' ? (
        <BearMark size={large ? 120 : 48} />
      ) : (
        <span className="thumb-mark">
          <Icon.gamepad />
        </span>
      )}
    </span>
  );
}

export function StatusDot({ p }: { p: Project }) {
  return (
    <span className={`status status--${p.status}`}>
      <i className="dot" aria-hidden="true" />
      {statusLabel[p.status]}
    </span>
  );
}

/** 목록에서 몇 번째인지 → 나타나는 순서(styles.css .rows > .row) */
const order = (i?: number) => (i === undefined ? undefined : ({ '--i': i } as CSSProperties));

export function ProjectRow({ p, headingLevel = 3, i }: { p: Project; headingLevel?: 2 | 3; i?: number }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <a className="row project-row" href={projectPath(p)} style={order(i)}>
      <ProjectThumb p={p} />
      <span className="row-main">
        <H className="row-title">{p.title}</H>
        <span className="row-sub">{p.tagline}</span>
      </span>
      <StatusDot p={p} />
      <span className="row-date mono">{p.date}</span>
      <span className="row-arrow">
        <Icon.arrowUpRight />
      </span>
    </a>
  );
}

export function AuthorLabel({ author }: { author: string }) {
  return (
    // 'AI 네코 유르미'가 줄 끝에서 반으로 갈리지 않게 한 덩어리로 (폰 글쓰기 목록에서 뱃지가 잘렸음, 2026-12-05)
    <span className="author-label">
      {/* 유르미 글: 'AI 네코 유르미' — 네코는 종류, 유르미는 이름 */}
      {author === AI_AUTHOR && <span className="ai-badge">AI 네코</span>}
      {author}
    </span>
  );
}

export function PostRow({ n, headingLevel = 3, i }: { n: NewsMeta; headingLevel?: 2 | 3; i?: number }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const text = (
    <>
      <span className="post-meta">
        <time className="mono" dateTime={n.date}>
          {newsDateTimeLabel(n.date)}
        </time>{' '}
        · <AuthorLabel author={n.author} />
      </span>
      <H className="row-title">{n.title}</H>
      <span className="row-sub">{n.summary}</span>
    </>
  );
  // 썸네일이 있는 글: 넓은 화면은 글 오른쪽, 좁은 화면은 글 위에 화면 폭만큼 (styles.css .post-row--thumb)
  // 글을 먼저 두어 화면 읽기 프로그램은 제목부터 읽고, 그림 위치는 CSS 순서로만 바꿈
  if (n.thumbnail)
    return (
      <a className="row post-row post-row--thumb" href={newsPath(n)} style={order(i)}>
        <span className="row-main">{text}</span>
        <span className="thumb post-thumb">
          <img src={asset(n.thumbnail)} alt="" loading="lazy" decoding="async" width={1200} height={630} />
        </span>
      </a>
    );
  return (
    <a className="row post-row" href={newsPath(n)} style={order(i)}>
      {text}
    </a>
  );
}

export function PostsEmpty() {
  return <p className="empty">첫 글을 준비하고 있습니다.</p>;
}
