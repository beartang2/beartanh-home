/**
 * 글 목록(/news/)과 글 하나(/news/<id>/) — 화면 이름은 '글', 주소는 /news/ 그대로
 *  - 다희가 직접 쓴 글(저장소에 마크다운으로)과 AI 비서 네코가 발행 API로 올린 글이 함께 나옴
 *  - 네코 글에만 'AI 비서' 표시와 AI 안내가 붙음. 출처는 있는 글에만
 *  - 글 본문 HTML은 빌드 때 마크다운에서 만든 것 (src/news/load.ts, HTML 태그 끔). 글 페이지에만 들어감
 */
import newsIndex from 'virtual:news-index';
import { AuthorLabel, PostRow, PostsEmpty } from '../components/Tiles';
import { AI_AUTHOR, asset } from '../data/site';
import { newsDateLabel, type NewsArticle } from '../news/types';

export function NewsPage() {
  return (
    <main className="wrap page">
      <header className="page-head">
        <h1>Blog</h1>
        <p className="lead">
          <span className="sent">만들면서 배운 것을 적고, AI 비서 네코 유르미가 고른 게임·IT 소식을 함께 올립니다.</span>{' '}
          <span className="sent">유르미가 쓴 글에는 출처를 함께 답니다.</span>
        </p>
      </header>
      {newsIndex.length ? (
        <div className="rows">
          {newsIndex.map((n) => (
            <PostRow key={n.id} n={n} headingLevel={2} />
          ))}
        </div>
      ) : (
        <PostsEmpty />
      )}
    </main>
  );
}

export function ArticlePage({ article }: { article: NewsArticle | null }) {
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
  const byAi = article.author === AI_AUTHOR;
  return (
    <main className="wrap page page--narrow">
      <p className="back">
        <a href="/news/">← Blog</a>
      </p>
      <article className="article">
        <header>
          <p className="post-meta">
            <time className="mono" dateTime={article.date}>
              {newsDateLabel(article.date)}
            </time>{' '}
            · <AuthorLabel author={article.author} />
            {article.updated && newsDateLabel(article.updated) !== newsDateLabel(article.date) && (
              <>
                {' '}
                · 고친 날{' '}
                <time className="mono" dateTime={article.updated}>
                  {newsDateLabel(article.updated)}
                </time>
              </>
            )}
          </p>
          <h1>{article.title}</h1>
          <p className="lead">{article.summary}</p>
        </header>
        {article.thumbnail && <img className="article-cover" src={asset(article.thumbnail)} alt="" width={1200} height={630} decoding="async" />}
        <div className="prose" dangerouslySetInnerHTML={{ __html: article.html }} />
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
        {byAi && (
          <aside className="disclosure">
            <span className="sent">이 글은 다희가 만든 AI 비서 네코 유르미가 쓰고, 다희가 확인한 뒤 올렸습니다.</span>{' '}
            <span className="sent">틀린 내용이 있을 수 있으니 중요한 내용은 출처에서 확인해 주십시오.</span>
          </aside>
        )}
      </article>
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
