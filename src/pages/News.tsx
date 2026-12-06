/**
 * 글 목록(/news/)과 글 하나(/news/<id>/) — 화면 이름은 '글', 주소는 /news/ 그대로
 *  - 다희가 직접 쓴 글(저장소에 마크다운으로)과 AI 비서 네코가 발행 API로 올린 글이 함께 나옴
 *  - 네코 글에만 'AI 비서' 표시와 AI 안내가 붙음. 출처는 있는 글에만
 *  - 글 본문 HTML은 빌드 때 마크다운에서 만든 것 (src/news/load.ts, HTML 태그 끔). 글 페이지에만 들어감
 */
import newsIndex from 'virtual:news-index';
import { AuthorLabel, PostRow, PostsEmpty } from '../components/Tiles';
import { AI_AUTHOR, asset } from '../data/site';
import { newsDateTimeLabel, type NewsArticle, type NewsMeta } from '../news/types';
import { countBy, ListTools, NoMatch, type FilterGroup } from '../components/ListTools';
import { matches, pass, useListQuery } from '../lib/listQuery';
import { useOwner, writeHref } from '../lib/owner';
import { onProseClick } from '../news/prose';
import { Icon } from '../components/Chrome';
import { LikeFab, useArticleStats, ViewCount } from '../components/ArticleStats';

/** 종류: 다희 글은 Devlog, 유르미(AI 네코) 글은 News */
const kindOf = (n: NewsMeta) => (n.author === AI_AUTHOR ? 'news' : 'devlog');

export function NewsPage() {
  const L = useListQuery(['type', 'tag']);
  const list = newsIndex.filter(
    (n) => matches(L.q, n.title, n.summary, n.tags, n.author) && pass(L.sel, 'type', kindOf(n)) && pass(L.sel, 'tag', n.tags)
  );
  const kinds = new Map(countBy(newsIndex, kindOf));
  const groups: FilterGroup[] = [
    {
      key: 'type',
      label: '종류',
      options: (['devlog', 'news'] as const).filter((k) => kinds.has(k)).map((k) => ({ value: k, label: k === 'news' ? 'News' : 'Devlog', count: kinds.get(k)! }))
    },
    { key: 'tag', label: '태그', options: countBy(newsIndex, (n) => n.tags).map(([v, c]) => ({ value: v, label: v, count: c })) }
  ];
  const owner = useOwner();
  return (
    <main className="wrap page">
      <header className="page-head">
        {/* 제목 줄 오른쪽에 (다희 브라우저에서만) 새 글 쓰기 — 화면이 붙은 뒤 나타나도 제목은 그대로 */}
        <div className="page-head-row">
          <h1>Devlog &amp; News</h1>
          {owner && (
            <a className="btn btn--primary btn--sm owner-btn new-btn" href={writeHref()}>
              <Icon.squarePen />
              <span className="new-btn-long">새 글 쓰기</span>
              <span className="new-btn-short">새 글</span>
            </a>
          )}
        </div>
        <p className="lead">만들면서 배운 것을 적는 개발기와, AI 네코 유르미가 고른 게임·IT 소식입니다.</p>
      </header>
      {newsIndex.length ? (
        <>
          <ListTools {...L} groups={groups} placeholder="제목·요약·태그로 찾기" total={newsIndex.length} shown={list.length} unit="글" />
          {list.length ? (
            // 넓은 화면은 줄 목록, 좁은 화면(폰 세로)은 카드 (styles.css .rows--posts)
            <div className="rows rows--posts">
              {list.map((n, i) => (
                <PostRow key={n.id} n={n} headingLevel={2} i={i} />
              ))}
            </div>
          ) : (
            <NoMatch reset={L.reset} />
          )}
        </>
      ) : (
        <PostsEmpty />
      )}
    </main>
  );
}

export function ArticlePage({ article }: { article: NewsArticle | null }) {
  // 조회수·좋아요: 브라우저에서 불러온 뒤에 나타남 (src/components/ArticleStats.tsx)
  const stats = useArticleStats(article?.id ?? null);
  if (!article) {
    return (
      <main className="wrap page">
        <h1>글을 찾을 수 없습니다</h1>
        <p>
          <a href="/news/">글 목록으로</a>
        </p>
      </main>
    );
  }
  const i = newsIndex.findIndex((n) => n.id === article.id);
  const newer = i > 0 ? newsIndex[i - 1] : undefined;
  const older = i >= 0 ? newsIndex[i + 1] : undefined;
  return (
    <main className="wrap page page--narrow page--article">
      <ArticleTop id={article.id} />
      <article className="article">
        <header>
          <p className="post-meta">
            <time className="mono" dateTime={article.date}>
              {newsDateTimeLabel(article.date)}
            </time>{' '}
            · <AuthorLabel author={article.author} />
            {/* 올린 시각과 분까지 같으면 고친 시각은 숨김 */}
            {article.updated && newsDateTimeLabel(article.updated) !== newsDateTimeLabel(article.date) && (
              <>
                {' '}
                · 고친 시각{' '}
                <time className="mono" dateTime={article.updated}>
                  {newsDateTimeLabel(article.updated)}
                </time>
              </>
            )}
            <ViewCount s={stats} />
          </p>
          <h1>{article.title}</h1>
          <p className="lead">{article.summary}</p>
        </header>
        {article.thumbnail && <img className="article-cover" src={asset(article.thumbnail)} alt="" width={1200} height={630} decoding="async" />}
        <div className="prose" onClick={onProseClick} dangerouslySetInnerHTML={{ __html: article.html }} />
        {article.sources.length > 0 && (
          <section className="sources" aria-labelledby="sources">
            <h2 id="sources">출처</h2>
            <ol>
              {article.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="nofollow noopener noreferrer">
                    {s.title}
                  </a>
                  <span className="mono src-host"> {new URL(s.url).host}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
        {article.tags.length > 0 && (
          <ul className="chips" aria-label="태그">
            {article.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
      </article>
      <LikeFab s={stats} />
      {(newer || older) && (
        <nav className="pager" aria-label="다른 글">
          {older && (
            <a href={`/news/${older.id}/`}>
              <span className="pager-label">Previous</span>
              <span>{older.title}</span>
            </a>
          )}
          {newer && (
            <a className="pager-next" href={`/news/${newer.id}/`}>
              <span className="pager-label">Next</span>
              <span>{newer.title}</span>
            </a>
          )}
        </nav>
      )}
    </main>
  );
}

/** 글 맨 위: 목록으로 + (다희 브라우저에서만) 편집 */
function ArticleTop({ id }: { id: string }) {
  const owner = useOwner();
  return (
    <div className="article-top">
      <p className="back">
        <a href="/news/">← Devlog &amp; News</a>
      </p>
      {owner && (
        <a className="btn glass btn--sm owner-btn" href={writeHref(id)}>
          <Icon.pencil /> 편집
        </a>
      )}
    </div>
  );
}
