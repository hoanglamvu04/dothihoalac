import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Newspaper } from 'lucide-react';
import './AccountPages.css';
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
    <section className="account-page-view nr-account-saved-page">
      <Seo title="Tin đã lưu" noindex />
      <header className="account-page-heading">
        <div><span className="account-page-heading__eyebrow"><Bookmark size={15} aria-hidden="true"/> Thư viện cá nhân</span><h2>Tin đã lưu</h2><p>Đọc lại các bài viết bạn đã lưu.</p></div>
        <Link className="account-page-button account-page-button--soft" to="/tin-tuc"><Newspaper size={16} aria-hidden="true"/> Đọc tin mới nhất</Link>
      </header>
      <div className="account-page-card nr-account-saved-list">
      {result.loading ? <LoadingBlock /> : result.error ? (
        <div role="alert">Không thể tải tin đã lưu. <button type="button" onClick={reload}>Thử lại</button></div>
      ) : items.length ? (
        <>
          {items.map(({ _id, contentId: article }) => (
            <article key={_id} className="nr-account-saved-row">
              <span className="nr-account-saved-icon"><Bookmark size={18} aria-hidden="true"/></span>
              <div className="nr-account-saved-copy">
                <h3><Link to={`/tin-tuc/${encodeURIComponent(article.slug)}`}>{article.title}</Link></h3>
                {article.publishedAt && <small>{formatDateTime(article.publishedAt)}</small>}
                {article.summary && <p>{article.summary}</p>}
              </div>
              <button className="account-page-button account-page-button--soft" type="button" disabled={Boolean(removing)} onClick={() => remove(article._id)}><Bookmark size={16} aria-hidden="true"/>{removing===article._id?'Đang bỏ lưu…':'Bỏ lưu'}</button>
            </article>
          ))}
          <Pagination meta={result.meta} onPageChange={setPage} />
        </>
      ) : <EmptyState title="Chưa có bài viết đã lưu" />}
      </div>
    </section>
  );
}

export default function NewsroomBookmarksPage() {
  const { user } = useAuth();
  const accountId = user?._id || user?.id;
  return accountId ? <SavedNewsList key={accountId} /> : <LoadingBlock />;
}
