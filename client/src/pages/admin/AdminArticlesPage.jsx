import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  FilePenLine,
  FilePlus2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';

import Seo from '../../components/common/Seo';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import { LoadingBlock } from '../../components/common/Loading';
import { adminApi } from '../../api/admin.api';
import { importArticleDocument } from '../../api/articleImport.api';
import { apiErrorMessage } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CONTENT_STATUS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';
import { newsroomPublishedTime } from '../../utils/newsroomEditorial.mjs';
import { editorialPermissions } from '../../utils/newsroomWorkflow.mjs';
import ArticleUrlImportButton from './ArticleUrlImportButton';

import './AdminArticlesPage.css';

const statuses = [
  ['', 'Tất cả'],
  ['draft', 'Nháp'],
  ['pending_review', 'Chờ duyệt'],
  ['needs_revision', 'Cần sửa'],
  ['rejected', 'Từ chối'],
  ['approved', 'Đã duyệt'],
  ['scheduled', 'Lên lịch'],
  ['published', 'Đã xuất bản'],
];

const newTabProps = {
  target: '_blank',
  rel: 'noopener noreferrer',
};

const allowedImportExtensions = new Set([
  'pdf',
  'doc',
  'docx',
]);

const MAX_IMPORT_SIZE = 25 * 1024 * 1024;

function coverUrl(item) {
  const media = item?.thumbnailMediaId;
  if (!media || typeof media === 'string') return '';
  return media.secureUrl || media.url || '';
}

function openPublicUrl(path) {
  if (!path) return;
  const url = new URL(path, window.location.origin).toString();
  const tab = window.open(url, '_blank', 'noopener,noreferrer');
  if (tab) tab.opener = null;
}

function importExtension(filename = '') {
  return String(filename || '')
    .trim()
    .toLowerCase()
    .split('.')
    .pop() || '';
}

export default function AdminArticlesPage() {
  const toast = useToast();
  const { user } = useAuth();
  const importInputRef = useRef(null);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState('');
  const [publishingId, setPublishingId] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleting, setDeleting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const permission=editorialPermissions(user);
  const canCreate=permission.create;
  const canEdit=permission.metadata;
  const canSync=permission.sync;
  const canPublish=permission.publish&&permission.sync;
  const canDelete=permission.publish;
  const [desk,setDesk]=useState({loading:true,data:null,error:false});
  const [deskRevision,setDeskRevision]=useState(0);
  useEffect(()=>{
    let active=true;
    setDesk(previous=>({...previous,loading:true,error:false}));
    adminApi.newsroomOverview().then(data=>{if(active)setDesk({loading:false,data,error:false});},()=>{if(active)setDesk({loading:false,data:null,error:true});});
    const refresh=()=>setDeskRevision(value=>value+1);
    window.addEventListener('focus',refresh);
    return()=>{active=false;window.removeEventListener('focus',refresh);};
  },[reloadKey,deskRevision]);

  useEffect(() => {
    let active=true;
    setLoading(true);

    adminApi
      .articles({
        page,
        limit: 20,
        status: status || undefined,
        q: appliedQuery || undefined,
      })
      .then((result) => {
        if(!active)return;
        setItems(result.items);
        setMeta(result.meta);
        setSelectedIds([]);
      })
      .catch((error) => {if(active){setItems([]);setMeta({});setSelectedIds([]);toast.error(apiErrorMessage(error));}})
      .finally(() => {if(active)setLoading(false);});
    return()=>{active=false;};
  }, [appliedQuery, page, reloadKey, status, toast]);

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedQuery(query.trim());
  };

  const replaceItem = (nextItem) => {
    const id = String(nextItem?._id || '');
    if (!id) return;
    setItems((current) => current.map((item) => (
      String(item._id) === id ? nextItem : item
    )));
  };

  const pageIds = items.map((item) => String(item._id));
  const allPageSelected =
    canDelete &&
    pageIds.length > 0 &&
    pageIds.every((id) => selectedIds.includes(id));

  const toggleSelected = (id) => {
    const normalizedId = String(id || '');
    if (!canDelete || !normalizedId || deleting) return;
    setSelectedIds((current) => (
      current.includes(normalizedId)
        ? current.filter((value) => value !== normalizedId)
        : [...current, normalizedId]
    ));
  };

  const togglePageSelection = () => {
    if (!canDelete || deleting || !pageIds.length) return;
    setSelectedIds(allPageSelected ? [] : pageIds);
  };

  const deleteSelected = async () => {
    if (
      !canDelete ||
      !selectedIds.length ||
      deleting ||
      syncingId ||
      publishingId ||
      importing
    ) {
      return;
    }

    const selectedSet = new Set(selectedIds);
    const publishedCount = items.filter(
      (item) => selectedSet.has(String(item._id)) && item.status === 'published',
    ).length;

    const warning = publishedCount
      ? `\n\nCó ${publishedCount} bài đang xuất bản. Các bài này sẽ biến mất khỏi website ngay.`
      : '';

    const accepted = window.confirm(
      `Xóa ${selectedIds.length} bài viết đã chọn?${warning}\n\nThao tác sẽ ẩn các bài khỏi website và danh sách quản trị hiện tại.`,
    );
    if (!accepted) return;

    setDeleting(true);
    try {
      const result = await adminApi.bulkDeleteArticles(selectedIds);
      const deletedCount = Number(result?.deletedCount || 0);
      toast.success(`Đã xóa ${deletedCount} bài viết.`);
      setDeskRevision(value=>value+1);
      const removedWholePage = selectedIds.length >= items.length;
      setSelectedIds([]);

      if (removedWholePage && page > 1) {
        setPage((current) => Math.max(1, current - 1));
      } else {
        setReloadKey((current) => current + 1);
      }
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const syncArticle = async (item) => {
    const id = String(item?._id || '');
    if (
      !canSync ||
      !id ||
      !item?.article?.googleDocId ||
      syncingId ||
      publishingId ||
      deleting ||
      importing
    ) {
      return;
    }

    setSyncingId(id);
    try {
      const synced = await adminApi.syncGoogleDoc(id);
      replaceItem(synced);
      toast.success(
        `Đã đồng bộ Google Docs: ${synced?.title || item.title}. Ảnh đầu tiên đã được dùng làm ảnh bìa.`,
      );
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setSyncingId('');
    }
  };

  const publishArticle = async (item) => {
    const id = String(item?._id || '');
    if (
      !canPublish ||
      !id ||
      !item?.article?.googleDocId ||
      syncingId ||
      publishingId ||
      deleting ||
      importing
    ) {
      return;
    }

    const isPublished = item.status === 'published';
    const accepted = window.confirm(
      isPublished
        ? 'Đồng bộ Google Docs mới nhất và cập nhật bài đang xuất bản?'
        : 'Xuất bản bài này? Hệ thống sẽ tự đồng bộ Google Docs mới nhất, nhận ảnh về Cloudinary rồi mới đăng.',
    );
    if (!accepted) return;

    setPublishingId(id);
    try {
      const result = await adminApi.publishGoogleDoc(id);
      if (result?.item) replaceItem(result.item);
      setReloadKey(value=>value+1);

      toast.success(
        isPublished
          ? 'Đã đồng bộ và cập nhật bài viết.'
          : 'Đã đồng bộ và xuất bản bài viết.',
      );

      const shouldOpen = window.confirm(
        `${isPublished ? 'Đã cập nhật' : 'Đã xuất bản'} bài viết.\n\nTiêu đề: ${result?.item?.title || item.title}\n\nMở bài ngoài website ngay?`,
      );
      if (shouldOpen && result?.previewUrl) openPublicUrl(result.previewUrl);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setPublishingId('');
    }
  };

  const importDocument = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file || !canCreate || importing) return;

    if (!allowedImportExtensions.has(importExtension(file.name))) {
      toast.error('Chỉ hỗ trợ file PDF, DOC hoặc DOCX.');
      return;
    }

    if (file.size > MAX_IMPORT_SIZE) {
      toast.error('Tài liệu không được vượt quá 25 MB.');
      return;
    }

    setImporting(true);

    try {
      const imported = await importArticleDocument(file);
      const postId = String(imported?.postId || '');

      if (!postId) {
        throw new Error('Backend chưa trả về ID bài viết vừa nhập.');
      }

      toast.success('Đã chuyển tài liệu sang Google Docs và tạo bài nháp. Đang đồng bộ nội dung…');

      try {
        await adminApi.syncGoogleDoc(postId);
        toast.success('Đã đồng bộ nội dung tài liệu về CMS.');
      } catch {
        toast.success('Google Docs đã được tạo. Nếu nội dung chưa kịp đồng bộ, mở bài và bấm “Đồng bộ”.');
      }

      window.location.assign(
        `/quan-tri/bai-viet/${encodeURIComponent(postId)}`,
      );
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div>
      <Seo title="Quản lý bài viết" />

      <header className="admin-page-head">
        <div>
          <p className="admin-kicker">Newsroom CMS</p>
          <h1>Bàn biên tập</h1>
          <p>
            Google Docs là phòng soạn chính. Có thể tạo bài trống, nhập Word/PDF hoặc lấy bài từ URL rồi đồng bộ nội dung và ảnh về CMS.
          </p>
        </div>

        <div className="admin-row-actions admin-article-create-actions">
          {canCreate ? (
            <>
              <button
                type="button"
                className="admin-secondary admin-article-import-button"
                disabled={importing}
                onClick={() => importInputRef.current?.click()}
              >
                <Upload size={15} />
                {importing ? 'Đang nhập…' : 'Nhập Word / PDF'}
              </button>

              <input
                ref={importInputRef}
                type="file"
                hidden
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={importDocument}
                disabled={importing}
              />

              <ArticleUrlImportButton
                disabled={Boolean(
                  importing || deleting || syncingId || publishingId,
                )}
              />

              <Link
                className="admin-primary"
                to="/quan-tri/bai-viet/moi"
                {...newTabProps}
              >
                <FilePlus2 size={15} />
                Bài mới trên Google Docs ↗
              </Link>
            </>
          ) : null}
        </div>
      </header>

      <section className="newsroom-admin-desk" aria-label="Hàng đợi biên tập">
        <header><div><h2>Tiến độ xuất bản</h2><p>Thống kê trực tiếp tất cả bài viết chưa bị xóa trong CMS.</p></div><button type="button" className="admin-secondary" onClick={()=>setDeskRevision(value=>value+1)} disabled={desk.loading}>Làm mới</button></header>
        {desk.loading&&!desk.data?<p role="status">Đang tải thống kê…</p>:desk.error?<p role="alert">Chưa tải được thống kê. Hãy thử làm mới.</p>:desk.data?<><div className="newsroom-admin-metrics">{statuses.filter(([value])=>value).map(([value,label])=><button type="button" key={value} aria-pressed={status===value} onClick={()=>{setStatus(value);setPage(1);}}><span>{label}</span><strong>{Number(desk.data.counts?.[value]||0).toLocaleString('vi-VN')}</strong></button>)}</div>
        <div className="newsroom-admin-schedule"><div><strong>Đã ghim công khai: {desk.data.pinned}</strong><span>Đến hạn chưa đăng: {desk.data.due}</span><span>Cấu hình scheduler: {desk.data.schedulerConfigured?'Đã bật':'Đang tắt'} (chưa xác minh tiến trình thực tế)</span></div><div><strong>Lịch đăng kế tiếp · giờ Việt Nam</strong>{desk.data.upcoming?.length?<ul>{desk.data.upcoming.map(row=><li key={row._id}><Link to={'/quan-tri/bai-viet/'+row._id}>{row.title}</Link><time dateTime={row.scheduledAt}>{newsroomPublishedTime({publishedAt:row.scheduledAt})?.label}</time></li>)}</ul>:<p>Chưa có bài đặt lịch trong tương lai.</p>}</div></div></>:null}
      </section>
      <div className="admin-toolbar">
        <div className="filter-tabs">
          {statuses.map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={status === value ? 'is-active' : ''}
              onClick={() => {
                setStatus(value);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <form className="admin-search" onSubmit={submitSearch}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm tiêu đề hoặc mô tả…"
          />
          <button className="admin-secondary" type="submit">
            <Search size={14} /> Tìm
          </button>
        </form>
      </div>

      {!loading && items.length && canDelete ? (
        <div className="admin-article-bulk-toolbar">
          <label className="admin-article-select-page">
            <input
              type="checkbox"
              checked={allPageSelected}
              onChange={togglePageSelection}
              disabled={deleting}
            />
            <span>
              {selectedIds.length
                ? `${selectedIds.length} bài đã chọn`
                : `Chọn ${items.length} bài trên trang`}
            </span>
          </label>

          <button
            type="button"
            className="admin-article-bulk-delete"
            disabled={
              !selectedIds.length ||
              deleting ||
              importing ||
              Boolean(syncingId) ||
              Boolean(publishingId)
            }
            onClick={deleteSelected}
          >
            <Trash2 size={14} />
            {deleting
              ? 'Đang xóa…'
              : `Xóa đã chọn${selectedIds.length ? ` (${selectedIds.length})` : ''}`}
          </button>
        </div>
      ) : null}

      {loading ? (
        <LoadingBlock />
      ) : items.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table admin-article-list-table">
            <thead>
              <tr>
                {canDelete ? (
                  <th className="admin-article-select-col">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={togglePageSelection}
                      disabled={deleting}
                      aria-label="Chọn tất cả bài trên trang"
                    />
                  </th>
                ) : null}
                <th>Ảnh bìa</th>
                <th>Tiêu đề</th>
                <th>Danh mục</th>
                <th>Google Docs</th>
                {canSync ? <th>Đồng bộ</th> : null}
                <th>Trạng thái</th>
                {canPublish ? <th>Xuất bản</th> : null}
                <th>Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {items.map((item) => {
                const itemId = String(item._id);
                const docUrl = item?.article?.googleDocUrl || '';
                const hasDocs = Boolean(item?.article?.googleDocId);
                const imageUrl = coverUrl(item);
                const syncing = syncingId === itemId;
                const publishing = publishingId === itemId;
                const busy = Boolean(syncingId || publishingId || deleting || importing);
                const selected = selectedIds.includes(itemId);

                return (
                  <tr key={item._id} className={selected ? 'is-selected' : ''}>
                    {canDelete ? (
                      <td className="admin-article-select-col">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSelected(itemId)}
                          disabled={deleting}
                          aria-label={`Chọn bài ${item.title}`}
                        />
                      </td>
                    ) : null}

                    <td>
                      <div className="admin-article-cover-cell">
                        {imageUrl ? (
                          <img src={imageUrl} alt="" loading="lazy" />
                        ) : (
                          <span className="admin-article-cover-placeholder">▧</span>
                        )}
                      </div>
                    </td>

                    <td className="admin-article-title-cell">
                      <strong>{item.title}</strong>
                      {item.isFeatured?<small>Đã ghim tiêu điểm</small>:null}
                      {item.status==='scheduled'&&item.scheduledAt?<small>Lịch đăng: {newsroomPublishedTime({publishedAt:item.scheduledAt})?.label}</small>:null}
                      <small>{item.summary || 'Chưa có mô tả ngắn'}</small>
                    </td>

                    <td>{item.primaryCategoryId?.name || '—'}</td>

                    <td>
                      {docUrl ? (
                        <a
                          className="admin-article-doc-link"
                          href={docUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Mở Docs ↗
                        </a>
                      ) : (
                        <span className="admin-table-muted">Tạo khi mở</span>
                      )}
                    </td>

                    {canSync ? (
                      <td>
                        {hasDocs ? (
                          <button
                            type="button"
                            className="admin-doc-sync"
                            disabled={busy}
                            onClick={() => syncArticle(item)}
                            title="Lấy tiêu đề, mô tả, ảnh bìa và nội dung mới nhất từ Google Docs"
                          >
                            <RefreshCw size={13} />
                            {syncing ? 'Đang đồng bộ…' : 'Đồng bộ'}
                          </button>
                        ) : '—'}
                      </td>
                    ) : null}

                    <td>
                      <Badge
                        tone={
                          item.status === 'published'
                            ? 'success'
                            : item.status === 'pending_review'
                              ? 'warning'
                              : 'soft'
                        }
                      >
                        {CONTENT_STATUS[item.status] || item.status}
                      </Badge>

                      {item?.article?.googleDocSyncedAt ? (
                        <small className="admin-article-sync-time">
                          Docs: {formatDateTime(item.article.googleDocSyncedAt)}
                        </small>
                      ) : null}
                    </td>

                    {canPublish ? (
                      <td>
                        {hasDocs ? (
                          <button
                            type="button"
                            className={`admin-doc-publish ${item.status === 'published' ? 'is-update' : ''}`}
                            disabled={busy}
                            onClick={() => publishArticle(item)}
                          >
                            {publishing
                              ? 'Đang xử lý…'
                              : item.status === 'published'
                                ? 'Cập nhật ↗'
                                : 'Xuất bản ↗'}
                          </button>
                        ) : '—'}
                      </td>
                    ) : null}

                    <td>
                      <div className="admin-row-actions">
                        {permission.read ? (
                          <Link to={`/quan-tri/bai-viet/${item._id}/sua`} {...newTabProps}>
                            <FilePenLine size={13} /> {canEdit?'Biên tập':'Xem'} ↗
                          </Link>
                        ) : null}

                        {item.status === 'published' ? (
                          <Link to={`/tin-tuc/${item.slug}`} {...newTabProps}>
                            <ExternalLink size={13} /> Xem ↗
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Chưa có bài viết phù hợp" />
      )}

      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
