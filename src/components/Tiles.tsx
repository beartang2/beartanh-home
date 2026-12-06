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

/**
 * 글 카드 — 찜할까 '구매 각' 카드처럼 그림이 위, 글이 아래 (2026-12-06)
 * 썸네일이 없는 글은 옅은 바탕에 아이콘 (유르미 글은 신문, 다희 글은 곰). 글 목록·홈이 같이 씀 (줄 배치는 styles.css .post-grid)
 */
export function PostCard({ n, headingLevel = 3, i }: { n: NewsMeta; headingLevel?: 2 | 3; i?: number }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <a className="post-card" href={newsPath(n)} style={order(i)}>
      <span className="post-cover">
        {n.thumbnail ? (
          <img src={asset(n.thumbnail)} alt="" loading="lazy" decoding="async" width={1200} height={630} />
        ) : (
          <span className="post-cover-mark">{n.author === AI_AUTHOR ? <Icon.paper /> : <BearMark size={44} />}</span>
        )}
      </span>
      <span className="post-card-body">
        <span className="post-card-top">
          <AuthorLabel author={n.author} />
        </span>
        <H className="post-card-title">{n.title}</H>
        <span className="post-card-sum">{n.summary}</span>
        <time className="post-card-date mono" dateTime={n.date}>
          {newsDateTimeLabel(n.date)}
        </time>
      </span>
    </a>
  );
}

export function PostsEmpty() {
  return <p className="empty">첫 글을 준비하고 있습니다.</p>;
}
