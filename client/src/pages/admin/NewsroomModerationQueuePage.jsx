import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Eye,
  FileSearch,
  LoaderCircle,
  MapPin,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  UserRound,
  XCircle,
} from 'lucide-react';

import Seo from '../../components/common/Seo';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { LoadingBlock } from '../../components/common/Loading';
import ContentImage from '../../components/content/ContentImage';
import ArticleBody from '../../components/content/ArticleBody';

import { adminApi } from '../../api/admin.api';
import { apiErrorMessage } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { contentTypeLabel } from '../../utils/content';
import { formatDateTime } from '../../utils/formatters';

import './ModerationQueuePage.css';

const ACTIONS = [
  {
    value: 'approve',
    label: 'Duyệt nội dung',
    description: 'Nội dung đạt yêu cầu và có thể chuyển sang bước tiếp theo.',
    icon: CheckCircle2,
    tone: 'approve',
  },
  {
    value: 'request_revision',
    label: 'Yêu cầu chỉnh sửa',
    description: 'Trả lại cho tác giả kèm ghi chú cụ thể.',
    icon: RotateCcw,
    tone: 'revision',
  },
  {
    value: 'reject',
    label: 'Từ chối',
    description: 'Không chấp nhận nội dung ở lần gửi này.',
    icon: XCircle,
    tone: 'reject',
  },
];

const TYPE_OPTIONS = [{value:'article',label:'Tin tức',permissions:['approve_article','publish_article','manage_system']}];

function hasAnyPermission(user, permissions = []) {
  const current = Array.isArray(user?.permissions) ? user.permissions : [];
  return permissions.some((permission) => current.includes(permission));
}

function detailBodyHtml(detail) {
  return detail?.body?.bodyHtml || detail?.bodyHtml || '';
}

export default function NewsroomModerationQueuePage() {
  const toast = useToast();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [form, setForm] = useState({
    action: 'approve',
    note: '',
    reasonCode: '',
    publishNow: false,
  });

  const canPublishArticle = hasAnyPermission(user, ['publish_article', 'manage_system']);
  const availableTypes = useMemo(
    () => TYPE_OPTIONS.filter((option) => hasAnyPermission(user, option.permissions)),
    [user],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminApi.moderationQueue({
        page,
        limit: 15,
        type: 'article',
      });
      setItems((result?.items||[]).filter(item=>item.contentType==='article'));
      setMeta(result?.meta || {});
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page, toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (type && !availableTypes.some((option) => option.value === type)) {
      setType('');
      setPage(1);
    }
  }, [availableTypes, type]);

  const counts = useMemo(() => {
    const total = Number(meta?.total ?? meta?.totalItems ?? items.length ?? 0);
    return { total, pageCount:items.length, remaining:Math.max(0,total-items.length) };
  }, [items, meta]);

  const closeReview = useCallback(() => {
    if (actionLoading) return;
    setSelected(null);
    setDetail(null);
    setDetailLoading(false);
  }, [actionLoading]);

  const openReview = useCallback(async (item) => {
    setSelected(item);
    setDetail(null);
    setDetailLoading(true);
    setForm({
      action: 'approve',
      note: '',
      reasonCode: '',
      publishNow: false,
    });

    try {
      const result = await adminApi.articleDetail(item._id);
      setDetail(result);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Không thể tải chi tiết nội dung.'));
    } finally {
      setDetailLoading(false);
    }
  }, [canPublishArticle, toast]);

  const submit = async (event) => {
    event.preventDefault();
    if (!selected || selected.contentType!=='article' || actionLoading || detailLoading || !detail) return;

    if (
      ['request_revision', 'reject'].includes(form.action) &&
      form.note.trim().length < 3
    ) {
      toast.error('Vui lòng ghi rõ lý do để tác giả biết cần xử lý gì.');
      return;
    }

    const publishNow = form.action === 'approve'
      ? canPublishArticle && form.publishNow
      : false;

    setActionLoading(true);
    try {
      const route = form.action === 'request_revision' ? 'request-revision' : form.action;
      await adminApi.moderate(selected._id, route, {
        note: form.note.trim(),
        reasonCode: form.reasonCode.trim(),
        publishNow,
      });

      const message = form.action === 'approve'
        ? (publishNow ? 'Đã duyệt và xuất bản nội dung.' : 'Đã duyệt nội dung.')
        : form.action === 'request_revision'
          ? 'Đã gửi yêu cầu chỉnh sửa cho tác giả.'
          : 'Đã từ chối nội dung.';

      toast.success(message);
      setSelected(null);
      setDetail(null);
      await load();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const reviewItem = detail || selected;
  const selectedAction = ACTIONS.find((item) => item.value === form.action) || ACTIONS[0];
  const SelectedActionIcon = selectedAction.icon;
  const selectedCanPublishImmediately =
    canPublishArticle;

  return (
    <div className="moderation-queue-page">
      <Seo title="Kiểm duyệt nội dung" />

      <header className="moderation-hero">
        <div>
          <span className="moderation-eyebrow">
            <ShieldCheck size={16} />
            Trung tâm kiểm duyệt
          </span>
          <h2>Hàng chờ kiểm duyệt</h2>
          <p>
            Hệ thống chỉ hiển thị nhóm nội dung nằm trong phạm vi quyền của tài khoản đang đăng nhập.
          </p>
        </div>

        <div className="moderation-hero__actions">
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            aria-label="Lọc loại nội dung"
          >
            <option value="">Mọi loại được phép</option>
            {availableTypes.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button type="button" onClick={load} disabled={loading}>
            <RefreshCw size={17} className={loading ? 'is-spinning' : ''} />
            Làm mới
          </button>
        </div>
      </header>

      <section className="moderation-stats" aria-label="Thống kê hàng chờ">
        <article>
          <span><FileSearch size={19} /></span>
          <div><small>Đang chờ</small><strong>{counts.total}</strong></div>
        </article>
        <article>
          <span><MapPin size={19} /></span>
          <div><small>Bài trên trang</small><strong>{counts.pageCount}</strong></div>
        </article>
        <article>
          <span><UserRound size={19} /></span>
          <div><small>Bài ngoài trang</small><strong>{counts.remaining}</strong></div>
        </article>
        <article>
          <span><Clock3 size={19} /></span>
          <div><small>Phạm vi</small><strong>Tin tức</strong></div>
        </article>
      </section>

      <section className="moderation-list-card">
        <div className="moderation-list-card__heading">
          <div>
            <h3>Nội dung cần xử lý</h3>
            <p>Nhấn trực tiếp vào tiêu đề để mở bản xem nhanh đầy đủ.</p>
          </div>
          <Badge tone="soft">{counts.total} nội dung</Badge>
        </div>

        {loading ? (
          <LoadingBlock />
        ) : items.length ? (
          <div className="moderation-table-wrap">
            <table className="moderation-table">
              <thead>
                <tr>
                  <th>Nội dung</th>
                  <th>Loại</th>
                  <th>Tác giả</th>
                  <th>Gửi lúc</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <button
                        type="button"
                        className="moderation-title-link"
                        onClick={() => openReview(item)}
                      >
                        <strong>{item.title}</strong>
                        <small>{item.summary || 'Không có mô tả ngắn.'}</small>
                        {Number.isFinite(item.moderationRisk?.qualityScore) ? (
                          <span className="moderation-quality-inline">
                            Điểm đầy đủ: {item.moderationRisk.qualityScore}/100
                          </span>
                        ) : null}
                        {item.moderationRisk?.level !== 'clear' && item.moderationRisk?.flags?.length ? (
                          <span className="moderation-risk-inline"><TriangleAlert size={14} /> Cần kiểm tra ({item.moderationRisk.flags.length})</span>
                        ) : null}
                        <span><Eye size={14} /> Xem nhanh chi tiết</span>
                      </button>
                    </td>
                    <td><Badge tone="soft">{contentTypeLabel(item.contentType)}</Badge></td>
                    <td>
                      <div className="moderation-author">
                        <strong>{item.authorId?.displayName || '—'}</strong>
                        <small>@{item.authorId?.username || 'unknown'}</small>
                      </div>
                    </td>
                    <td>{formatDateTime(item.updatedAt || item.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="moderation-review-button"
                        onClick={() => openReview(item)}
                      >
                        <FileSearch size={16} />
                        Xem & duyệt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Không có nội dung chờ duyệt"
            description="Hàng chờ trong phạm vi quyền hiện đã được xử lý hết."
          />
        )}

        <Pagination meta={meta} onPageChange={setPage} />
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={closeReview}
        title="Xem nhanh & kiểm duyệt"
        size="xl"
      >
        <div className="moderation-review-layout">
          <section className="moderation-review-content">
            {detailLoading ? (
              <LoadingBlock />
            ) : (
              <>
                <div className="moderation-review-kicker">
                  <Badge tone="soft">{contentTypeLabel(reviewItem?.contentType)}</Badge>
                  <span><Clock3 size={14} /> {formatDateTime(reviewItem?.updatedAt || reviewItem?.createdAt)}</span>
                </div>

                <h2>{reviewItem?.title}</h2>
                {Number.isFinite(selected?.moderationRisk?.qualityScore) ? (
                  <p className="moderation-quality-note">
                    Mức độ đầy đủ thông tin: <strong>{selected.moderationRisk.qualityScore}/100</strong>.
                    Điểm gợi ý để rà soát, không phải xác minh pháp lý hay đánh giá độ tin cậy của người bán.
                  </p>
                ) : null}
                {selected?.moderationRisk?.flags?.length ? (
                  <div className="moderation-risk-panel" role="status">
                    <strong><TriangleAlert size={18} /> Cảnh báo hỗ trợ kiểm duyệt</strong>
                    <ul>{selected.moderationRisk.flags.map((flag) => <li key={flag}>{flag}</li>)}</ul>
                    {selected.moderationRisk.duplicate ? (
                      <>
                        <p>Có thể gần trùng: “{selected.moderationRisk.duplicate.title}” ({Math.round(selected.moderationRisk.duplicate.score * 100)}%).</p>
                        {selected.moderationRisk.duplicate.signals?.length ? (
                          <p>Cơ sở gợi ý: {selected.moderationRisk.duplicate.signals.join(' · ')}.</p>
                        ) : null}
                      </>
                    ) : null}
                    <small>Chỉ là tín hiệu tự động. Hãy đối chiếu nguồn và nội dung thực tế trước khi quyết định.</small>
                  </div>
                ) : null}
                {reviewItem?.summary ? <p className="moderation-review-summary">{reviewItem.summary}</p> : null}

                <div className="moderation-review-meta">
                  <span><UserRound size={16} /> {reviewItem?.authorId?.displayName || '—'} @{reviewItem?.authorId?.username || ''}</span>
                  {reviewItem?.primaryAreaId?.name ? (
                    <span><MapPin size={16} /> {reviewItem.primaryAreaId.name}</span>
                  ) : null}
                </div>

                {reviewItem?.thumbnailMediaId ? (
                  <div className="moderation-review-cover">
                    <ContentImage media={reviewItem.thumbnailMediaId} alt={reviewItem.title || 'Ảnh nội dung'} ratio="hero" />
                  </div>
                ) : null}

                {detailBodyHtml(reviewItem) ? (
                  <div className="moderation-review-body">
                    <div className="moderation-section-heading">
                      <div>
                        <strong>Nội dung đầy đủ</strong>
                        <small>Đọc trực tiếp trước khi đưa ra quyết định.</small>
                      </div>
                    </div>
                    <ArticleBody html={detailBodyHtml(reviewItem)} />
                  </div>
                ) : (
                  <div className="moderation-empty-body">
                    <TriangleAlert size={18} />
                    Chưa có phần nội dung chi tiết để hiển thị.
                  </div>
                )}
              </>
            )}
          </section>

          <aside className="moderation-decision-panel">
            <div className="moderation-decision-panel__head">
              <span><ShieldCheck size={19} /></span>
              <div>
                <strong>Quyết định kiểm duyệt</strong>
                <small>Chọn một hành động rồi ghi chú khi cần.</small>
              </div>
            </div>

            <form onSubmit={submit}>
              <div className="moderation-action-grid">
                {ACTIONS.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.value}
                      type="button"
                      data-tone={action.tone}
                      className={form.action === action.value ? 'is-selected' : ''}
                      onClick={() => setForm((current) => ({ ...current, action: action.value }))}
                    >
                      <span><Icon size={18} /></span>
                      <div>
                        <strong>{action.label}</strong>
                        <small>{action.description}</small>
                      </div>
                    </button>
                  );
                })}
              </div>

              {form.action === 'approve' && selectedCanPublishImmediately ? (
                <label className="moderation-publish-toggle">
                  <input
                    type="checkbox"
                    checked={form.publishNow}
                    onChange={(event) => setForm((current) => ({ ...current, publishNow: event.target.checked }))}
                  />
                  <span>
                    <strong>Xuất bản ngay sau khi duyệt</strong>
                    <small>Tắt lựa chọn này nếu chỉ muốn đánh dấu “Đã duyệt”.</small>
                  </span>
                </label>
              ) : null}

              {form.action === 'approve' && reviewItem?.contentType === 'article' && !canPublishArticle ? (
                <div className="moderation-empty-body">
                  <ShieldCheck size={17} />
                  Bạn có quyền duyệt bài. Bài sẽ ở trạng thái Đã duyệt và chờ Trưởng ban biên tập xuất bản.
                </div>
              ) : null}

              <label className="moderation-field">
                <span>Mã lý do <small>(không bắt buộc)</small></span>
                <input
                  value={form.reasonCode}
                  onChange={(event) => setForm((current) => ({ ...current, reasonCode: event.target.value }))}
                  placeholder="Ví dụ: INFO_INCOMPLETE"
                />
              </label>

              <label className="moderation-field">
                <span>
                  Ghi chú gửi tác giả
                  {['request_revision', 'reject'].includes(form.action) ? <em>*</em> : null}
                </span>
                <textarea
                  rows="6"
                  value={form.note}
                  onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                  placeholder={
                    form.action === 'approve'
                      ? 'Ghi chú nội bộ hoặc lời nhắn cho tác giả nếu cần...'
                      : 'Nêu rõ phần cần sửa hoặc lý do từ chối để tác giả xử lý nhanh...'
                  }
                />
              </label>

              <div className={`moderation-decision-summary is-${selectedAction.tone}`}>
                <SelectedActionIcon size={18} />
                <div>
                  <strong>{selectedAction.label}</strong>
                  <small>
                    {form.action === 'approve' && selectedCanPublishImmediately && form.publishNow
                      ? 'Nội dung sẽ chuyển sang Đã xuất bản ngay sau khi xác nhận.'
                      : selectedAction.description}
                  </small>
                </div>
              </div>

              <button
                type="submit"
                className={`moderation-submit-action is-${selectedAction.tone}`}
                disabled={actionLoading || detailLoading || !detail}
              >
                {actionLoading ? <LoaderCircle size={18} className="is-spinning" /> : <SelectedActionIcon size={18} />}
                {actionLoading ? 'Đang xử lý...' : 'Xác nhận xử lý'}
              </button>
            </form>
          </aside>
        </div>
      </Modal>
    </div>
  );
}
