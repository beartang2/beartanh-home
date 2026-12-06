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
  // 프로젝트 줄처럼 왼쪽에 그림. 좁은 화면에선 카드로 바뀌며 그림이 위로 (styles.css .rows--posts)
  // 썸네일이 없는 글은 기본 그림: 곰 로고 + 옅은 바탕 (유르미 글 하늘색, 다희 글 베이지). 파일이 아니라 코드로 그려 다크 모드도 따라감
  return (
    <a className="row post-row post-row--thumb" href={newsPath(n)} style={order(i)}>
      {n.thumbnail ? (
        <span className="thumb">
          <img src={asset(n.thumbnail)} alt="" loading="lazy" decoding="async" width={1200} height={630} />
        </span>
      ) : (
        <span className={`thumb thumb--default${n.author === AI_AUTHOR ? '' : ' thumb--devlog'}`}>
          <BearMark size={48} />
        </span>
      )}
      <span className="row-main">{text}</span>
    </a>
  );
}

export function PostsEmpty() {
  return <p className="empty">첫 글을 준비하고 있습니다.</p>;
}
