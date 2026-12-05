/**
 * 글쓰기 페이지(/write/) — 다희 전용. Cloudflare Access가 앞에서 로그인을 받고(다희 메일만), 관리 API가 토큰을 다시 확인함
 *  - 목록: 저장소에 있는 글 전부(다희·유르미) → 보기 · 수정 · 삭제 (줄 오른쪽 아이콘 버튼, 2026-12-05)
 *  - 편집기: 제목 · 요약 · 주소 · 태그 · 썸네일(1200×630으로 맞춤) · 본문(마크다운) · 출처 → 오른쪽(좁으면 탭)에 글 페이지 모양 미리보기
 *  - 쓰는 중인 내용은 이 브라우저에 임시 저장 (올리면 지움)
 * 미리 그린 HTML은 '불러오는 중' 화면까지만 (로그인·글 목록은 브라우저에서) → 검색 제외(noindex)
 * 문구: 안내라 합쇼체
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent, type CSSProperties, type DragEvent, type ReactNode } from 'react';
import { Icon } from '../components/Chrome';
import { AuthorLabel } from '../components/Tiles';
import { AI_AUTHOR, asset } from '../data/site';
import { kstDate, LIMITS, validateNews, type NewsSource } from '../news/schema';
import { newsDateTimeLabel } from '../news/types';
import { ApiError, realApi, type Post, type PostPayload, type PostSummary, type WriteApi } from '../write/api';
import { fakeApi } from '../write/fake';
import { makeThumbnail } from '../write/image';
import { makeBodyImage } from '../write/bodyImage';
import { applyEdits, handleShortcut, Toolbar } from '../write/Toolbar';
import { image as imageEdit } from '../write/mdEdit';
import { onProseClick } from '../news/prose';
import type { RenderEnv } from '../news/markdown';
import { countBy, ListTools, NoMatch, type FilterGroup } from '../components/ListTools';
import { matches, pass, useListQuery } from '../lib/listQuery';
import { clearWriteRequest, markOwner, writeRequest } from '../lib/owner';

const api: WriteApi = import.meta.env.MODE === 'preview' ? fakeApi : realApi;

type Thumb = { kind: 'none' } | { kind: 'keep'; url: string } | { kind: 'new'; dataUrl: string; base64: string };
interface Form {
  title: string;
  summary: string;
  slug: string;
  tags: string;
  body: string;
  sources: NewsSource[];
}
interface Draft extends Form {
  thumb: Thumb;
  savedAt: number;
  /** 아직 안 올린 본문 그림 (주소 → data: 주소). 저장 공간이 모자라면 빼고 저장 */
  images?: Record<string, string>;
}
/** 아직 안 올린 본문 그림 */
type Pending = Record<string, { dataUrl: string; base64: string }>;

const imgSrc = (url: string) => (url.startsWith('data:') ? url : asset(url));
const draftKey = (id: string | null) => `beartanh-write:${id ?? 'new'}`;
const readDraft = (id: string | null): Draft | null => {
  try {
    const raw = localStorage.getItem(draftKey(id));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
};
const writeDraft = (id: string | null, d: Draft | null) => {
  try {
    if (!d) return localStorage.removeItem(draftKey(id));
    try {
      localStorage.setItem(draftKey(id), JSON.stringify(d));
    } catch {
      // 그림까지 넣으면 저장 공간(보통 5MB)을 넘을 수 있음 → 글만이라도
      const { images: _i, ...rest } = d;
      localStorage.setItem(draftKey(id), JSON.stringify(rest));
    }
  } catch {
    /* 저장 공간이 없거나 막혀 있으면 임시 저장만 못 함 */
  }
};
const timeLabel = (ms: number) => {
  const d = new Date(ms);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const splitTags = (s: string) => [...new Set(s.split(',').map((t) => t.trim()).filter(Boolean))];

type Phase = { kind: 'loading' } | { kind: 'error'; err: ApiError } | { kind: 'list' } | { kind: 'edit'; post: Post | null };

export default function WritePage() {
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [email, setEmail] = useState<string | null>(null);
  const [posts, setPosts] = useState<PostSummary[] | null>(null);
  const [notice, setNotice] = useState<{ text: string; url?: string; bad?: boolean } | null>(null);
  /** 글 목록·글 페이지의 버튼으로 들어온 요청(?edit=<id>·?new=1)은 처음 한 번만 */
  const asked = useRef(false);

  const load = useCallback(async () => {
    try {
      const [me, list] = await Promise.all([api.me(), api.list()]);
      setEmail(me);
      setPosts(list);
      markOwner(true); // 이 브라우저의 글 목록·글 페이지에 글쓰기·편집 버튼이 보이게 (src/lib/owner.ts)
      const req = asked.current ? null : writeRequest();
      asked.current = true;
      if (req) {
        clearWriteRequest();
        if ('edit' in req) {
          try {
            setPhase({ kind: 'edit', post: await api.get(req.edit) });
          } catch (e) {
            setNotice({ text: e instanceof ApiError ? e.errors.join(' ') : '글을 열지 못했습니다', bad: true });
            setPhase({ kind: 'list' });
          }
        } else setPhase({ kind: 'edit', post: null });
        return;
      }
      setPhase((p) => (p.kind === 'edit' ? p : { kind: 'list' }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) markOwner(false); // 다른 계정 → 버튼도 숨김
      setPhase({ kind: 'error', err: e instanceof ApiError ? e : new ApiError(0, 'unknown', ['알 수 없는 오류가 났습니다']) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const open = async (id: string | null) => {
    setNotice(null);
    if (!id) return setPhase({ kind: 'edit', post: null });
    try {
      setPhase({ kind: 'edit', post: await api.get(id) });
    } catch (e) {
      setNotice({ text: e instanceof ApiError ? e.errors.join(' ') : '글을 열지 못했습니다', bad: true });
    }
    window.scrollTo(0, 0);
  };

  const done = (text: string, url?: string) => {
    setNotice({ text, url });
    setPhase({ kind: 'list' });
    window.scrollTo(0, 0);
    void load();
  };

  return (
    <main className={phase.kind === 'edit' ? 'wrap page write write--edit' : 'wrap page page--narrow write'}>
      <header className="page-head write-head">
        <p className="kicker mono">beartanh.dev · write</p>
        <h1>Write</h1>
        <p className="lead">
          <span className="sent">블로그 글을 쓰고 고치는 곳입니다.</span> <span className="sent">올린 글은 1~2분 뒤 사이트에 보입니다.</span>
        </p>
        {email && <p className="write-who mono">{email}</p>}
      </header>

      {phase.kind === 'loading' && <p className="write-state">불러오는 중입니다…</p>}

      {phase.kind === 'error' && <ErrorBox err={phase.err} retry={() => (setPhase({ kind: 'loading' }), void load())} />}

      {phase.kind === 'list' && (
        <PostList
          posts={posts ?? []}
          notice={notice}
          onNew={() => void open(null)}
          onEdit={(id) => void open(id)}
          onRemoved={(id) => done(`글을 삭제했습니다 (${id}). 1~2분 뒤 사이트에서 사라집니다.`)}
        />
      )}

      {phase.kind === 'edit' && (
        <Editor
          key={phase.post?.id ?? 'new'}
          post={phase.post}
          onCancel={() => (setPhase({ kind: 'list' }), window.scrollTo(0, 0))}
          onSaved={(r, isNew) => done(isNew ? '글을 올렸습니다. 1~2분 뒤 사이트에 보입니다.' : '고친 내용을 올렸습니다. 1~2분 뒤 사이트에 반영됩니다.', r.url)}
        />
      )}
    </main>
  );
}

function ErrorBox({ err, retry }: { err: ApiError; retry: () => void }) {
  const login = err.status === 401 || err.status === 403;
  const setup = err.code === 'access_not_configured';
  const github = err.code === 'github_auth';
  return (
    <div className="write-error">
      <p className="write-error-title">{login ? '로그인이 필요합니다' : setup ? '로그인 설정이 아직 없습니다' : github ? 'GitHub 연결 설정이 필요합니다' : '불러오지 못했습니다'}</p>
      <p>
        {login
          ? err.status === 403
            ? '이 계정으로는 글을 쓸 수 없습니다. 다른 계정으로 다시 로그인해 주십시오.'
            : 'Cloudflare Access 로그인이 만료됐거나 아직 로그인하지 않았습니다.'
          : setup
            ? 'Cloudflare Access 설정을 마쳐야 글쓰기 페이지를 쓸 수 있습니다. 순서는 저장소의 docs/write.md에 있습니다.'
            : err.errors.join(' ')}
      </p>
      <p className="cta">
        {login ? (
          // 401: 페이지를 다시 열면 Access가 로그인 화면을 보여 줌 · 403: 다른 계정이라 먼저 로그아웃
          <a className="btn btn--primary" href={err.status === 403 ? '/cdn-cgi/access/logout' : '/write/'}>
            {err.status === 403 ? '로그아웃' : '다시 로그인'}
          </a>
        ) : (
          <button type="button" className="btn btn--primary" onClick={retry}>
            다시 시도
          </button>
        )}
      </p>
    </div>
  );
}

function PostList({
  posts,
  notice,
  onNew,
  onEdit,
  onRemoved
}: {
  posts: PostSummary[];
  notice: { text: string; url?: string; bad?: boolean } | null;
  onNew: () => void;
  onEdit: (id: string) => void;
  onRemoved: (id: string) => void;
}) {
  const [confirm, setConfirm] = useState<string | null>(null);
  const L = useListQuery(['author', 'state']);
  const stateOf = (p: PostSummary) => (p.live ? 'live' : 'wait');
  const shown = posts.filter(
    (p) => matches(L.q, p.title, p.summary, p.id) && pass(L.sel, 'author', p.author ?? '') && pass(L.sel, 'state', stateOf(p))
  );
  const groups: FilterGroup[] = [
    { key: 'author', label: '글쓴이', options: countBy(posts, (p) => p.author ?? '').filter(([v]) => v).map(([v, c]) => ({ value: v, label: v, count: c })) },
    { key: 'state', label: '상태', options: countBy(posts, stateOf).map(([v, c]) => ({ value: v, label: v === 'live' ? '사이트에 있음' : '배포 기다림', count: c })) }
  ];
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const remove = async (id: string) => {
    setBusy(id);
    setErr(null);
    try {
      await api.remove(id);
      setConfirm(null);
      onRemoved(id);
    } catch (e) {
      setErr(e instanceof ApiError ? e.errors.join(' ') : '삭제하지 못했습니다');
    } finally {
      setBusy(null);
    }
  };
  return (
    <section aria-label="글 목록">
      {notice && (
        <p className={notice.bad ? 'write-notice write-notice--bad' : 'write-notice'} role="status">
          {notice.text}
          {notice.url && (
            <a href={notice.url} target="_blank" rel="noopener noreferrer">
              글 보기 <Icon.arrowUpRight />
            </a>
          )}
        </p>
      )}
      <div className="write-listbar">
        <p className="write-count">
          글 <b>{posts.length}</b>
        </p>
        <button type="button" className="btn btn--primary btn--sm new-btn" onClick={onNew}>
          <Icon.squarePen />
          <span className="new-btn-long">새 글 쓰기</span>
          <span className="new-btn-short">새 글</span>
        </button>
      </div>
      {err && <p className="write-notice write-notice--bad">{err}</p>}
      {posts.length > 0 && <ListTools {...L} groups={groups} placeholder="제목·요약·주소로 찾기" total={posts.length} shown={shown.length} unit="글" />}
      {posts.length === 0 ? (
        <p className="write-state">아직 글이 없습니다. 첫 글을 써 보십시오.</p>
      ) : shown.length === 0 ? (
        <NoMatch reset={L.reset} />
      ) : (
        <ul className="write-list">
          {shown.map((p, i) => (
            <li key={p.id} className="write-item" style={{ '--i': i } as CSSProperties}>
              <span className="thumb write-thumb">
                {p.thumbnail && p.live ? <img src={imgSrc(p.thumbnail)} alt="" loading="lazy" /> : p.thumbnail ? <Icon.image /> : <Icon.paper />}
              </span>
              <div className="write-item-main">
                <p className="post-meta">
                  {p.date ? newsDateTimeLabel(p.date) : p.id.slice(0, 10)}
                  {p.author && (
                    <>
                      {' '}
                      · <AuthorLabel author={p.author} />
                    </>
                  )}
                  <span className={p.live ? 'write-chip' : 'write-chip write-chip--wait'}>{p.live ? '사이트에 있음' : '배포 기다림'}</span>
                </p>
                <p className="write-item-title">{p.title ?? p.id}</p>
                <p className="write-item-id mono">/news/{p.id}/</p>
              </div>
              {/* 줄 오른쪽 아이콘 버튼: 보기(사이트에 있을 때만, 새 탭) · 수정 · 삭제 — 글자는 aria-label·말풍선(title)으로 */}
              <div className="write-actions">
                {p.live && (
                  <a className="act-btn" href={`/news/${p.id}/`} target="_blank" rel="noopener noreferrer" aria-label={`보기: ${p.title ?? p.id}`} title="사이트에서 보기">
                    <Icon.external />
                  </a>
                )}
                <button type="button" className="act-btn" onClick={() => onEdit(p.id)} aria-label={`수정: ${p.title ?? p.id}`} title="수정">
                  <Icon.pencil />
                </button>
                <button
                  type="button"
                  className={confirm === p.id ? 'act-btn act-btn--danger is-on' : 'act-btn act-btn--danger'}
                  onClick={() => setConfirm(confirm === p.id ? null : p.id)}
                  aria-label={`삭제: ${p.title ?? p.id}`}
                  aria-expanded={confirm === p.id}
                  title="삭제"
                >
                  <Icon.trash />
                </button>
              </div>
              {confirm === p.id && (
                <div className="write-confirm" role="alert">
                  <span>이 글을 삭제할까요? 썸네일도 함께 지웁니다.</span>
                  <div className="write-confirm-btns">
                    <button type="button" className="btn glass btn--sm" onClick={() => setConfirm(null)}>
                      취소
                    </button>
                    <button type="button" className="btn btn--danger btn--sm" disabled={busy === p.id} onClick={() => void remove(p.id)}>
                      {busy === p.id ? '삭제하는 중…' : '삭제'}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Field({ label, hint, count, children }: { label: string; hint?: ReactNode; count?: [number, number]; children: ReactNode }) {
  return (
    <div className="wf">
      <div className="wf-head">
        <span className="wf-label">{label}</span>
        {count && <span className={count[0] > count[1] ? 'wf-count wf-count--over mono' : 'wf-count mono'}>{`${count[0]}/${count[1]}`}</span>}
      </div>
      {children}
      {hint && <p className="wf-hint">{hint}</p>}
    </div>
  );
}

function Editor({ post, onCancel, onSaved }: { post: Post | null; onCancel: () => void; onSaved: (r: { id: string; url: string }, isNew: boolean) => void }) {
  const id = post?.id ?? null;
  const author = post?.author ?? '다희';
  const initial: Form = useMemo(
    () => ({
      title: post?.title ?? '',
      summary: post?.summary ?? '',
      slug: '',
      tags: (post?.tags ?? []).join(', '),
      body: post?.body ?? '',
      sources: post?.sources ?? []
    }),
    [post]
  );
  const initialThumb: Thumb = post?.thumbnail ? { kind: 'keep', url: post.thumbnail } : { kind: 'none' };
  const [form, setForm] = useState<Form>(initial);
  const [thumb, setThumb] = useState<Thumb>(initialThumb);
  const [dirty, setDirty] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [render, setRender] = useState<((md: string, env?: RenderEnv) => string) | null>(null);
  const [thumbBusy, setThumbBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // 본문 그림 (2026-12-04): 넣은 그림은 올리기 전까지 여기(data: 주소)에 두고 미리보기에 씀
  const [pending, setPending] = useState<Pending>({});
  const [imgBusy, setImgBusy] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const bodyFileRef = useRef<HTMLInputElement>(null);

  // 마크다운 변환기는 이 페이지에서만 필요해서 따로 받음 (다른 페이지 번들을 키우지 않게)
  useEffect(() => {
    let live = true;
    void import('../news/markdown').then((m) => live && setRender(() => m.renderMarkdown));
    return () => {
      live = false;
    };
  }, []);

  // 이 글의 임시 저장본이 있으면 이어 쓸지 묻기
  useEffect(() => {
    const d = readDraft(id);
    if (d) setDraft(d);
  }, [id]);

  // 고칠 때마다 0.6초 뒤 임시 저장
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      const at = Date.now();
      // 본문에 아직 남아 있는 그림만 같이 저장
      const images = Object.fromEntries(Object.entries(pending).filter(([p]) => form.body.includes(p)).map(([p, v]) => [p, v.dataUrl]));
      writeDraft(id, { ...form, thumb, savedAt: at, ...(Object.keys(images).length ? { images } : {}) });
      setSavedAt(at);
    }, 600);
    return () => clearTimeout(t);
  }, [form, thumb, pending, dirty, id]);

  // 저장 안 한 내용이 있으면 페이지를 떠나기 전에 브라우저가 물어봄
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setDirty(true);
  };

  const pickImage = async (file: Blob | null | undefined) => {
    if (!file) return;
    setThumbBusy(true);
    try {
      const t = await makeThumbnail(file);
      setThumb({ kind: 'new', dataUrl: t.dataUrl, base64: t.base64 });
      setDirty(true);
      setErrors([]);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : '그림을 읽지 못했습니다']);
    } finally {
      setThumbBusy(false);
    }
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    void pickImage(e.dataTransfer.files[0]);
  };

  // 본문 그림: 줄이고 이름(내용 해시)을 붙여 커서 자리에 ![그림 설명](주소)를 넣고 설명 자리를 선택
  const addBodyImages = async (files: Blob[]) => {
    const ta = bodyRef.current;
    if (!ta || !files.length) return;
    setImgBusy(true);
    setErrors([]);
    try {
      for (const f of files) {
        const img = await makeBodyImage(f);
        setPending((p) => ({ ...p, [img.path]: { dataUrl: img.dataUrl, base64: img.base64 } }));
        applyEdits(ta, [imageEdit({ value: ta.value, start: ta.selectionStart, end: ta.selectionEnd }, img.path)], (v) => set('body', v));
      }
    } catch (e) {
      setErrors([e instanceof Error ? e.message : '그림을 넣지 못했습니다']);
    } finally {
      setImgBusy(false);
    }
  };
  const imageFiles = (list: FileList | null | undefined) => [...(list ?? [])].filter((f) => f.type.startsWith('image/'));
  // 글자 칸 밖에서 붙여 넣은 그림은 썸네일로 (스크린샷을 바로 붙이기 쉽게)
  const onPaste = (e: ClipboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT') return;
    const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/'));
    if (f) {
      e.preventDefault();
      void pickImage(f);
    }
  };

  const payload = (): PostPayload => ({
    images: Object.entries(pending)
      .filter(([path]) => form.body.includes(path))
      .map(([path, v]) => ({ path, data: v.base64 })),
    title: form.title,
    summary: form.summary,
    body: form.body,
    tags: splitTags(form.tags),
    sources: form.sources.filter((s) => s.title.trim() || s.url.trim()),
    ...(id ? {} : form.slug.trim() ? { slug: form.slug.trim() } : {}),
    thumbnail: thumb.kind === 'none' ? null : thumb.kind === 'keep' ? thumb.url : { data: thumb.base64 }
  });

  const submit = async () => {
    const p = payload();
    const check = validateNews({ ...p, thumbnail: undefined, images: undefined }, { requireSources: author === AI_AUTHOR });
    if (!check.ok) return setErrors(check.errors);
    setSaving(true);
    setErrors([]);
    try {
      const r = id && post ? await api.update(id, post.sha, p) : await api.create(p);
      writeDraft(id, null);
      setDirty(false);
      onSaved(r, !id);
    } catch (e) {
      setErrors(e instanceof ApiError ? e.errors : ['올리지 못했습니다']);
    } finally {
      setSaving(false);
    }
  };

  const restore = () => {
    if (!draft) return;
    const { thumb: t, savedAt: _s, images, ...f } = draft;
    setForm(f);
    setThumb(t);
    if (images) setPending(Object.fromEntries(Object.entries(images).map(([p, dataUrl]) => [p, { dataUrl, base64: dataUrl.slice(dataUrl.indexOf(',') + 1) }])));
    setDraft(null);
    setDirty(true);
  };
  const discard = () => {
    writeDraft(id, null);
    setDraft(null);
  };

  const tags = splitTags(form.tags);
  const today = kstDate();
  const thumbUrl = thumb.kind === 'keep' ? imgSrc(thumb.url) : thumb.kind === 'new' ? thumb.dataUrl : null;
  const pendingUrls = useMemo(
    () => ({ ...(api.uploadedImages?.() ?? {}), ...Object.fromEntries(Object.entries(pending).map(([p, v]) => [p, v.dataUrl])) }),
    [pending]
  );
  const html = render ? render(form.body, { imageBase: import.meta.env.BASE_URL, pendingImages: pendingUrls }) : '';
  const sources = form.sources.filter((s) => s.title.trim() && s.url.trim());
  const needSources = author === AI_AUTHOR;

  return (
    <div className="editor" onPaste={onPaste}>
      <div className="editor-top">
        <button type="button" className="back-btn" onClick={onCancel}>
          ← 글 목록
        </button>
        <p className="editor-title">{id ? '글 수정' : '새 글'}</p>
        <div className="seg glass editor-tabs" role="tablist" aria-label="쓰기와 미리보기">
          <button type="button" role="tab" aria-selected={tab === 'write'} className={tab === 'write' ? 'seg-btn is-active' : 'seg-btn'} onClick={() => setTab('write')}>
            쓰기
          </button>
          <button type="button" role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'seg-btn is-active' : 'seg-btn'} onClick={() => setTab('preview')}>
            미리보기
          </button>
        </div>
      </div>

      {draft && (
        <p className="write-notice">
          {timeLabel(draft.savedAt)}에 임시 저장한 내용이 있습니다.
          <button type="button" className="link-btn" onClick={restore}>
            이어서 쓰기
          </button>
          <button type="button" className="link-btn link-btn--quiet" onClick={discard}>
            버리기
          </button>
        </p>
      )}

      <div className={`editor-grid editor-grid--${tab}`}>
        <form
          className="editor-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Field label="제목" count={[[...form.title.trim()].length, LIMITS.title[1]]}>
            <input className="wi wi--title" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="제목" />
          </Field>
          <Field label="요약" count={[[...form.summary.trim()].length, LIMITS.summary[1]]} hint="목록과 검색 결과에 보이는 한두 문장입니다.">
            <textarea className="wi" rows={2} value={form.summary} onChange={(e) => set('summary', e.target.value)} />
          </Field>
          <Field
            label="주소"
            hint={id ? '이미 올린 글의 주소는 바꾸지 않습니다.' : '영문 소문자·숫자·하이픈. 비워 두면 자동으로 정합니다.'}
          >
            {id ? (
              <p className="wi wi--fixed mono">/news/{id}/</p>
            ) : (
              <div className="wi wi--slug mono">
                <span>/news/{today}-</span>
                <input value={form.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} placeholder="my-post" spellCheck={false} />
                <span>/</span>
              </div>
            )}
          </Field>
          <Field label="태그" hint="쉼표로 나눕니다. 5개까지.">
            <input className="wi" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="개발기, 보안" />
            {tags.length > 0 && (
              <ul className="chips wf-chips">
                {tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </Field>
          <Field label="썸네일" hint="목록과 글 맨 위, 공유 이미지에 쓰입니다. 1200×630으로 가운데를 맞춰 자릅니다. 그림을 붙여 넣어도 됩니다.">
            {thumbUrl ? (
              <div className="thumb-set">
                {/* 방금 올린 글의 그림은 배포가 끝나야 열림 → 그 전엔 안내 */}
                <img
                  src={thumbUrl}
                  alt="썸네일 미리보기"
                  onError={(e) => {
                    e.currentTarget.alt = '배포가 끝나면 보입니다';
                    e.currentTarget.classList.add('is-broken');
                  }}
                />
                <div className="thumb-set-actions">
                  <button type="button" className="btn glass btn--sm" onClick={() => fileRef.current?.click()}>
                    바꾸기
                  </button>
                  <button
                    type="button"
                    className="btn glass btn--sm btn--quiet"
                    onClick={() => {
                      setThumb({ kind: 'none' });
                      setDirty(true);
                    }}
                  >
                    빼기
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="thumb-drop" onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
                <Icon.image />
                <span>{thumbBusy ? '그림을 줄이는 중입니다…' : '그림을 끌어다 놓거나 눌러서 고르십시오'}</span>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void pickImage(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </Field>
          <Field
            label="본문"
            count={[[...form.body.trim()].length, LIMITS.body[1]]}
            hint={
              <>
                마크다운으로 씁니다. 위 버튼이나 단축키(굵게 B·기울임 I·링크 K·코드 E)로 꾸밀 수 있습니다. 그림은 붙여 넣거나 끌어다 놓아도 들어가고, 그림 설명이 캡션이 됩니다. 쓰는 법은{' '}
                <a href="https://github.com/beartang2/beartanh-home/blob/main/docs/write.md" target="_blank" rel="noopener noreferrer">
                  글쓰기 안내
                </a>
                에 있습니다.
              </>
            }
          >
            <div className={imgBusy ? 'md-editor is-busy' : 'md-editor'}>
              <Toolbar target={bodyRef} onChange={(v) => set('body', v)} onPickImage={() => bodyFileRef.current?.click()} busy={imgBusy} />
              <textarea
                ref={bodyRef}
                className="wi wi--body"
                value={form.body}
                onChange={(e) => set('body', e.target.value)}
                onKeyDown={(e) => void handleShortcut(e, (v) => set('body', v))}
                onPaste={(e) => {
                  const files = imageFiles(e.clipboardData.files);
                  if (!files.length) return;
                  e.preventDefault();
                  void addBodyImages(files);
                }}
                onDragOver={(e) => {
                  if ([...e.dataTransfer.items].some((it) => it.kind === 'file')) e.preventDefault();
                }}
                onDrop={(e) => {
                  const files = imageFiles(e.dataTransfer.files);
                  if (!files.length) return;
                  e.preventDefault();
                  // 놓은 자리에 넣으려고 커서를 먼저 옮김 (지원하는 브라우저만)
                  const ta = e.currentTarget;
                  const pos = (document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offset: number } | null }).caretPositionFromPoint?.(e.clientX, e.clientY);
                  if (pos && pos.offset >= 0) ta.setSelectionRange(pos.offset, pos.offset);
                  void addBodyImages(files);
                }}
                spellCheck={false}
              />
              {imgBusy && <p className="md-busy" role="status">그림을 줄이는 중입니다…</p>}
              <input
                ref={bodyFileRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  void addBodyImages(imageFiles(e.target.files));
                  e.target.value = '';
                }}
              />
            </div>
          </Field>
          <Field label={needSources ? '출처' : '출처 (선택)'} hint={needSources ? '유르미 글은 출처가 1개 이상 있어야 합니다.' : 'https 주소만 넣을 수 있습니다.'}>
            <div className="src-rows">
              {form.sources.map((s, i) => (
                <div className="src-row" key={i}>
                  <input
                    className="wi"
                    value={s.title}
                    placeholder="출처 이름"
                    onChange={(e) => set('sources', form.sources.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  />
                  <input
                    className="wi mono"
                    value={s.url}
                    placeholder="https://"
                    spellCheck={false}
                    onChange={(e) => set('sources', form.sources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                  />
                  <button type="button" className="icon-btn icon-btn--soft" aria-label="이 출처 빼기" onClick={() => set('sources', form.sources.filter((_, j) => j !== i))}>
                    <Icon.close />
                  </button>
                </div>
              ))}
              {form.sources.length < LIMITS.sources[1] && (
                <button type="button" className="link-btn" onClick={() => set('sources', [...form.sources, { title: '', url: '' }])}>
                  + 출처 추가
                </button>
              )}
            </div>
          </Field>

          {errors.length > 0 && (
            <ul className="write-errors" role="alert">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}

          <div className="editor-bar glass">
            <span className="editor-status">{savedAt ? `${timeLabel(savedAt)} 임시 저장됨` : dirty ? '고치는 중' : id ? '고친 내용 없음' : '새 글'}</span>
            <button type="button" className="btn btn--sm btn--quiet" onClick={onCancel}>
              취소
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? '올리는 중…' : id ? '수정한 내용 올리기' : '올리기'}
            </button>
          </div>
        </form>

        <div className="editor-preview" aria-label="미리보기">
          <p className="wf-label editor-preview-label">미리보기</p>
          <article className="article">
            <header>
              <p className="post-meta">
                <span className="mono">{newsDateTimeLabel(post?.date ?? new Date().toISOString())}</span> · <AuthorLabel author={author} />
              </p>
              <h1>{form.title.trim() || '제목'}</h1>
              {form.summary.trim() && <p className="lead">{form.summary}</p>}
            </header>
            {thumbUrl && <img className="article-cover" src={thumbUrl} alt="" />}
            {form.body.trim() ? (
              <div className="prose" onClick={onProseClick} dangerouslySetInnerHTML={{ __html: html }} />
            ) : (
              <p className="write-state">본문을 쓰면 여기에 글 모양으로 보입니다.</p>
            )}
            {sources.length > 0 && (
              <section className="sources">
                <h2>출처</h2>
                <ol>
                  {sources.map((s, i) => (
                    <li key={i}>
                      {s.title}
                      <span className="mono src-host"> {s.url}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {tags.length > 0 && (
              <ul className="chips" aria-label="태그">
                {tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
