import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../../components/common/Seo';
import EmptyState from '../../components/common/EmptyState';
import { LoadingBlock } from '../../components/common/Loading';
import Pagination from '../../components/common/Pagination';
import { userApi } from '../../api/user.api';
import { bookmarkApi } from '../../api/interaction.api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/formatters';

function SavedNewsList() {
  const [page, setPage] = useState(1);
  const [removing, setRemoving] = useState('');
  const toast = useToast();
  // Private account data must never use the global public list cache.
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState({ items: [], meta: {}, loading: true, error: false });
  const reload = () => setRevision(value => value + 1);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setResult({ items: [], meta: {}, loading: true, error: false });
    userApi.myBookmarks({ page, limit: 15 }, { signal: controller.signal }).then(
      response => { if (active) setResult({ ...response, loading: false, error: false }); },
      () => { if (active) setResult({ items: [], meta: {}, loading: false, error: true }); },
    );
    return () => { active = false; controller.abort(); };
  }, [page, revision]);
  const items = (result.items || []).filter(row => row.contentId?.contentType === 'article' && row.contentId?.slug);
  const remove = async id => {
    if (removing) return;
    setRemoving(id);
    try {
      await bookmarkApi.remove(id);
      toast.success('Đã bỏ lưu bài viết.');
      if (items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch {
      toast.error('Không thể bỏ lưu. Vui lòng thử lại.');
    } finally {
      setRemoving('');
    }
  };
  return (
    <section className="newsroom-account-overview">
      <Seo title="Tin đã lưu" noindex />
      <h1>Tin đã lưu</h1>
      <p><Link to="/tin-tuc">Đọc tin mới nhất</Link></p>
      {result.loading ? <LoadingBlock /> : result.error ? (
        <div role="alert">Không thể tải tin đã lưu. <button type="button" onClick={reload}>Thử lại</button></div>
      ) : items.length ? (
        <>
          {items.map(({ _id, contentId: article }) => (
            <article key={_id} style={{ borderBottom: '1px solid var(--border, #ddd)', paddingBlock: '14px' }}>
              <h2 style={{ fontSize: '1rem' }}><Link to={`/tin-tuc/${encodeURIComponent(article.slug)}`}>{article.title}</Link></h2>
              {article.publishedAt && <small>{formatDateTime(article.publishedAt)}</small>}
              {article.summary && <p>{article.summary}</p>}
              <button type="button" disabled={Boolean(removing)} onClick={() => remove(article._id)}>Bỏ lưu</button>
            </article>
          ))}
          <Pagination meta={result.meta} onPageChange={setPage} />
        </>
      ) : <EmptyState title="Chưa có bài viết đã lưu" />}
    </section>
  );
}

export default function NewsroomBookmarksPage() {
  const { user } = useAuth();
  const accountId = user?._id || user?.id;
  return accountId ? <SavedNewsList key={accountId} /> : <LoadingBlock />;
}
