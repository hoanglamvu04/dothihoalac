import {
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  History,
  RefreshCw,
  Save,
  Send,
  Settings2,
  ShieldCheck,
} from 'lucide-react';

import Seo from '../../components/common/Seo';
import Badge from '../../components/common/Badge';
import FormField from '../../components/common/FormField';
import TaxonomyFields from '../../components/forms/TaxonomyFields';
import MediaUploader from '../../components/forms/MediaUploader';
import ArticleBody from '../../components/content/ArticleBody';
import ArticleQualityPanel from './ArticleQualityPanel';
import ArticleRevisionPanel from './ArticleRevisionPanel';
import EditorialRecordsPanel from './EditorialRecordsPanel';
import ContentImage from '../../components/content/ContentImage';
import { LoadingBlock } from '../../components/common/Loading';
import { adminApi } from '../../api/admin.api';
import { importArticleUrl } from '../../api/articleImport.api';
import { apiErrorMessage } from '../../api/http';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { parseArticleQuickMetadata,articleCommuneMembership } from '../../utils/articleQuickMetadata.mjs';
import { editorialPermissions,editorialStatusAllowed,vietnamScheduleInput,vietnamScheduleIso } from '../../utils/newsroomWorkflow.mjs';
import { CONTENT_STATUS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';
import { PRESENTATION_OPTIONS,canonicalEditorialVideo } from '../../utils/newsroomPresentation.mjs';

import './ArticleWorkspacePage.css';
import './ArticleEditorPanels.css';

const ARTICLE_TYPES = [
  ['news', 'Tin tức'],
  ['analysis', 'Phân tích'],
  ['guide', 'Hướng dẫn'],
  ['interview', 'Phỏng vấn'],
  ['photo', 'Bài ảnh'],
  ['sponsored', 'Nội dung tài trợ'],
];

const WORKFLOW_STATUSES = [
  ['draft', 'Bản nháp'],
  ['pending_review', 'Chờ duyệt'],
  ['needs_revision', 'Yêu cầu sửa'],
  ['rejected', 'Từ chối'],
  ['approved', 'Đã duyệt'],
  ['scheduled', 'Lên lịch'],
];

const TABS = [
  ['content', 'Nội dung', FileText],
  ['taxonomy', 'Phân loại & SEO', Settings2],
  ['publish', 'Xuất bản', ShieldCheck],
  ['sources', 'Nguồn & đính chính', ShieldCheck],
  ['history', 'Phiên bản', History],
];

function idOf(value) {
  return value?._id || value?.id || value || null;
}

function formFromItem(item) {
  return {
    articleType: item?.article?.articleType || 'news',
    presentation: {format:item?.article?.presentation?.format||'standard',credit:item?.article?.presentation?.credit||'',rightsConfirmed:item?.article?.presentation?.rightsConfirmed===true,videoUrl:item?.article?.presentation?.videoUrl||''},
    primaryCategoryId: idOf(item?.primaryCategoryId),
    primaryAreaId: idOf(item?.primaryAreaId),
    tagIds: Array.isArray(item?.tagIds) ? item.tagIds.map(idOf).filter(Boolean) : [],
    visibility: item?.visibility || 'public',
    allowComments: item?.allowComments !== false,
    isFeatured: Boolean(item?.isFeatured),
    isSponsored: Boolean(item?.isSponsored),
    status: item?.status || 'draft',
    scheduledAt: vietnamScheduleInput(item?.scheduledAt),
    sourceNote: item?.article?.sourceNote || '',
    coverMode: item?.article?.coverMode || 'first_doc_image',
    thumbnailMediaId: idOf(item?.thumbnailMediaId),
  };
}

export default function ArticleWorkspacePage() {
  const { id } = useParams();
  const {user}=useAuth();
  const permission=editorialPermissions(user);
  const taxonomy=useTaxonomy();
  const [quickText,setQuickText]=useState('');
  const [quickError,setQuickError]=useState('');
  const toast = useToast();
  const [item, setItem] = useState(null);
  const [form, setForm] = useState(null);
  const [coverMedia, setCoverMedia] = useState(null);
  const [tab, setTab] = useState('content');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

  const load = async ({ quiet = false } = {}) => {
    if (!quiet) setLoading(true);
    try {
      const result = await adminApi.articleDetail(id);
      setItem(result);
      setForm(formFromItem(result));
      setCoverMedia(result?.thumbnailMediaId || null);
      return result;
    } catch (error) {
      toast.error(apiErrorMessage(error));
      return null;
    } finally {
      if (!quiet) setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const apply = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const docUrl = item?.article?.googleDocUrl || '';
  const importedSourceUrl = item?.article?.sourceCanonicalUrl || item?.article?.sourceUrl || '';
  const publicUrl = item?.slug ? `/tin-tuc/${encodeURIComponent(item.slug)}` : '';
  const published = item?.status === 'published';
  const live=['scheduled','published'].includes(item?.status);
  const dirty=Boolean(item&&form&&JSON.stringify(form)!==JSON.stringify(formFromItem(item)));
  const mayPublish=permission.publish&&permission.sync;
  const mayChangeLive=!live||permission.publish;
  const statusAllowed=value=>editorialStatusAllowed(value,item?.status,permission);
  const customCoverId = form?.coverMode === 'custom' ? idOf(coverMedia) || form?.thumbnailMediaId : null;

  const restoreCustomCover = async (nextItem) => {
    if (!customCoverId || form?.coverMode !== 'custom') return nextItem;

    return adminApi.updateArticleMetadata(id, {
      thumbnailMediaId: customCoverId,
      coverMode: 'custom',
      changeNote: 'Khôi phục ảnh đại diện tùy chọn sau đồng bộ Google Docs',
    });
  };

  const ensureDocs = async () => {
    if (busy||!permission.sync) return;
    setBusy('ensure');
    try {
      const result = await adminApi.ensureGoogleDoc(id);
      await load({ quiet: true });
      toast.success('Google Docs đã sẵn sàng.');
      if (result?.docUrl) window.open(result.docUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy('');
    }
  };

  const syncDocs = async () => {
    if (busy||!permission.sync) return;
    if(dirty){toast.error('Hãy lưu thiết lập đang sửa trước khi đồng bộ.');return;}
    setBusy('sync');
    try {
      const synced = await adminApi.syncGoogleDoc(id);
      const finalItem = await restoreCustomCover(synced);
      setItem(finalItem);
      setForm(formFromItem(finalItem));
      setCoverMedia(finalItem?.thumbnailMediaId || coverMedia);
      const syncInfo = synced?.imageSyncInfo;
      toast.success(syncInfo
        ? `Đã đồng bộ nội dung và ${syncInfo.saved}/${syncInfo.detected} ảnh từ Google Docs.`
        : 'Đã đồng bộ tiêu đề, sapo, nội dung và hình ảnh từ Google Docs.');
      if (syncInfo?.recoveredFromSource) {
        toast.info(`Đã khôi phục ${syncInfo.recoveredFromSource} ảnh từ Media Library gốc khi Google Docs không cho tải ảnh.`);
      }
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy('');
    }
  };

  const recreateCleanImport = async () => {
    if (busy || !importedSourceUrl || !permission.create) return;
    const accepted = window.confirm(
      'Tạo một bản nháp mới từ URL nguồn và thử tải lại ảnh? Bài viết cùng Google Docs hiện tại sẽ được GIỮ NGUYÊN. Hãy soát nội dung, ảnh và quyền sử dụng trước khi xuất bản bản mới.',
    );
    if (!accepted) return;

    setBusy('reimport');
    try {
      const imported = await importArticleUrl({
        url: importedSourceUrl,
        includeImages: true,
        force: true,
      });
      const newId = String(imported?.postId || '');
      if (!newId) {
        throw new Error('Máy chủ không trả về ID bản nháp mới.');
      }

      const uploaded = Number(imported?.imageCount || 0);
      const skipped = Number(imported?.skippedImageCount || 0);
      toast.success(`Đã tạo bản nháp mới. Lấy được ${uploaded} ảnh.`);
      if (skipped) {
        toast.error(`Có ${skipped} ảnh nguồn không tải được. Hãy thêm ảnh trực tiếp trong Media Library và kiểm tra quyền sử dụng.`);
      }

      try {
        await adminApi.syncGoogleDoc(newId);
      } catch (error) {
        toast.info(`Bản nháp mới đã tạo nhưng chưa đồng bộ xong: ${apiErrorMessage(error)}`);
      }

      window.location.assign(`/quan-tri/bai-viet/${encodeURIComponent(newId)}`);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Không thể tái nhập bài viết từ nguồn.'));
      setBusy('');
    }
  };

  const saveMetadata = async (event, nextForm=form, publishAfter=false) => {
    event?.preventDefault?.();
    if (!nextForm || busy || !permission.metadata) return;
    if(publishAfter&&(!mayPublish||!docUrl||nextForm.visibility!=='public')){toast.error('Cần quyền xuất bản, Google Docs đã liên kết và quyền xem công khai.');return;}
    if(publishAfter&&!window.confirm('Lưu phân loại, đồng bộ Google Docs và xuất bản bài này ngay?'))return;
    const changedStatus=nextForm.status!==item.status;
    const changedSchedule=nextForm.status==='scheduled'&&nextForm.scheduledAt!==vietnamScheduleInput(item.scheduledAt);
    if(!statusAllowed(nextForm.status)){toast.error('Bạn không có quyền đổi trạng thái này.');return;}
    const schedule=vietnamScheduleIso(nextForm.scheduledAt);
    if ((changedStatus||changedSchedule)&&nextForm.status==='scheduled'&&(!permission.publish||!schedule||Date.parse(schedule)<=Date.now())) {
      toast.error('Hãy chọn thời gian đăng trong tương lai theo giờ Việt Nam bằng tài khoản có quyền xuất bản.');return;
    }

    if (nextForm.coverMode === 'custom' && !customCoverId) {
      toast.error('Hãy chọn ảnh đại diện tùy chọn hoặc chuyển về ảnh đầu tiên từ Google Docs.');
      return;
    }

    const presentation=nextForm.presentation;
    if (['photo','video'].includes(presentation.format)&&(!presentation.credit.trim()||!presentation.rightsConfirmed)) {
      toast.error('Hãy ghi nguồn và xác nhận quyền sử dụng ảnh/video.');return;
    }
    if (presentation.format==='video'&&!canonicalEditorialVideo(presentation.videoUrl)) {
      toast.error('Hãy nhập liên kết video YouTube hoặc Vimeo hợp lệ.');return;
    }
    setBusy('save');
    try {
      const updated = await adminApi.updateArticleMetadata(id, {
        articleType: nextForm.articleType,
        presentation:{...presentation,videoUrl:presentation.format==='video'?canonicalEditorialVideo(presentation.videoUrl):''},
        primaryCategoryId: idOf(nextForm.primaryCategoryId),
        primaryAreaId: idOf(nextForm.primaryAreaId),
        tagIds: nextForm.tagIds.map(idOf).filter(Boolean),
        visibility: nextForm.visibility,
        allowComments: Boolean(nextForm.allowComments),
        isFeatured: Boolean(nextForm.isFeatured),
        isSponsored: Boolean(nextForm.isSponsored),
        ...((changedStatus||changedSchedule)&&!published?{status:nextForm.status,...(nextForm.status==='scheduled'?{scheduledAt:schedule}:{})}:{}),
        sourceNote: nextForm.sourceNote.trim(),
        coverMode: nextForm.coverMode,
        ...(nextForm.coverMode === 'custom' ? { thumbnailMediaId: customCoverId } : {}),
        changeNote: 'Cập nhật Article Workspace',
      });
      setItem(updated);
      setForm(formFromItem(updated));
      setCoverMedia(updated?.thumbnailMediaId || coverMedia);
      if(publishAfter){
        try{
          const result=await adminApi.publishGoogleDoc(id);
          const finalItem=await restoreCustomCover(result?.item||updated);
          setItem(finalItem);setForm(formFromItem(finalItem));setCoverMedia(finalItem?.thumbnailMediaId||coverMedia);
          toast.success('Đã lưu phân loại và xuất bản bài viết.');
        }catch(error){
          await load({quiet:true});
          toast.error('Đã lưu phân loại; chưa xác nhận xuất bản: '+apiErrorMessage(error));
        }
      }else toast.success('Đã lưu thuộc tính bài viết.');
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy('');
    }
  };

  const publish = async () => {
    if (busy||!mayPublish) return;
    if(dirty){toast.error('Hãy lưu thiết lập đang sửa trước khi xuất bản.');return;}

    const accepted = window.confirm(
      published
        ? 'Đồng bộ Google Docs mới nhất và cập nhật bài đang xuất bản?'
        : 'Đồng bộ Google Docs mới nhất và xuất bản bài này?',
    );
    if (!accepted) return;

    setBusy('publish');
    try {
      const result = await adminApi.publishGoogleDoc(id);
      const finalItem = await restoreCustomCover(result?.item || item);
      setItem(finalItem);
      setForm(formFromItem(finalItem));
      setCoverMedia(finalItem?.thumbnailMediaId || coverMedia);
      const syncInfo = result?.imageSyncInfo;
      toast.success(syncInfo
        ? `${published ? 'Đã cập nhật' : 'Đã xuất bản'} bài với ${syncInfo.saved}/${syncInfo.detected} ảnh.`
        : published ? 'Đã cập nhật bài đang xuất bản.' : 'Đã xuất bản bài viết.');
      if (syncInfo?.recoveredFromSource) {
        toast.info(`Đã phục hồi ${syncInfo.recoveredFromSource} ảnh nguồn vào bài viết.`);
      }
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy('');
    }
  };

  const applyQuickMetadata = (publishAfter=false) => {
    setQuickError('');
    if(busy||!permission.metadata)return;
    try{
      const patch=parseArticleQuickMetadata(quickText,taxonomy);
      const next={...form,...patch};
      if(!mayChangeLive&&(next.visibility!==form.visibility||next.isFeatured!==form.isFeatured))throw Error('Không có quyền thay đổi hiển thị bài đang phát hành.');
      if(publishAfter)void saveMetadata(undefined,next,true);
      else {setForm(next);toast.success('Đã điền dữ liệu JSON. Kiểm tra và lưu để áp dụng.');}
    }catch(error){setQuickError(error.message);}
  };
  const coverPreview = useMemo(() => item?.thumbnailMediaId || null, [item]);

  if (loading) return <LoadingBlock />;

  if (!item || !form) {
    return <div className="admin-alert error">Không tải được Article Workspace.</div>;
  }

  const membership=articleCommuneMembership(form.primaryAreaId,taxonomy.areas);
  const savedMembership=articleCommuneMembership(idOf(item.primaryAreaId),taxonomy.areas);
  const areaChanged=String(form.primaryAreaId||'')!==String(idOf(item.primaryAreaId)||'');
  const quickTemplate=JSON.stringify({articleType:form.articleType,...(taxonomy.categories.find(row=>String(row._id)===String(form.primaryCategoryId))?.slug?{category:taxonomy.categories.find(row=>String(row._id)===String(form.primaryCategoryId)).slug}:{}),...(membership.selected?.slug?{area:membership.selected.slug}:{}),sourceNote:form.sourceNote,visibility:form.visibility,allowComments:form.allowComments},null,2);
  return (
    <main className="article-workspace-page">
      <Seo title={`Content Studio · ${item.title}`} />

      <header className="article-workspace-hero">
        <div className="article-workspace-hero__main">
          <div className="article-workspace-badges">
            <Badge tone={published ? 'success' : 'soft'}>{CONTENT_STATUS[item.status] || item.status}</Badge>
            <span>{item?.article?.documentCode || 'Chưa có mã Docs'}</span>
          </div>
          <h1>{item.title}</h1>
          <p>{item.summary || 'Chưa có sapo. Website sẽ đi thẳng vào thân bài.'}</p>
          <small>
            {item?.article?.googleDocSyncedAt
              ? `Đồng bộ Docs lần cuối ${formatDateTime(item.article.googleDocSyncedAt)}`
              : 'Chưa đồng bộ Google Docs'}
          </small>
        </div>

        <div className="article-workspace-hero__actions">
          <Link to="/quan-tri/bai-viet" className="admin-secondary">Danh sách bài</Link>
          {docUrl ? (
            <a href={docUrl} target="_blank" rel="noopener noreferrer" className="admin-secondary">
              <FileText size={15} /> Mở Google Docs ↗
            </a>
          ) : (
            <button type="button" className="admin-secondary" disabled={Boolean(busy)} onClick={ensureDocs}>
              <FileText size={15} /> Tạo Google Docs
            </button>
          )}
          {published && publicUrl ? (
            <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="admin-secondary">
              <ExternalLink size={15} /> Xem bài ↗
            </a>
          ) : null}
          {mayPublish?<button type="button" className="admin-primary" disabled={Boolean(busy)||dirty} onClick={publish}>
            <Send size={15} />
            {busy === 'publish' ? 'Đang xử lý…' : published ? 'Đồng bộ & cập nhật' : 'Đồng bộ & xuất bản'}
          </button>:null}
        </div>
      </header>

      <div className="newsroom-editorial-notice" role="status">{dirty?"Có thiết lập chưa lưu. Lưu trước khi đồng bộ/xuất bản.":mayPublish?"Bạn có quyền xuất bản; kiểm tra chất lượng và nguồn trước khi đăng.":permission.approve?"Bạn có quyền duyệt và trả bài, không có quyền xuất bản.":permission.metadata?"Bạn có quyền biên tập và gửi bài chờ duyệt.":"Chế độ xem; không có quyền sửa metadata."}</div>
      <nav className="article-workspace-tabs" aria-label="Khu vực Article Workspace">
        {TABS.map(([value, label, Icon]) => (
          <button
            type="button"
            key={value}
            className={tab === value ? 'is-active' : ''}
            onClick={() => setTab(value)}
          >
            <Icon size={17} /> {label}
          </button>
        ))}
      </nav>

      {tab === 'content' ? (
        <section className="article-workspace-grid">
          <article className="article-workspace-card article-workspace-card--wide">
            <div className="article-workspace-card__head">
              <FileText size={19} />
              <div>
                <h2>Google Docs là phòng soạn</h2>
                <p>DTHL CMS giữ quyền phân loại, ảnh đại diện, kiểm duyệt và xuất bản.</p>
              </div>
            </div>

            <div className="article-doc-panel">
              <div>
                <strong>{item?.article?.googleDocFileName || 'Chưa tạo tài liệu Google Docs'}</strong>
                <span>{docUrl ? 'Tài liệu đã liên kết với bài viết này.' : 'Tạo tài liệu để bắt đầu soạn.'}</span>
              </div>
              <div>
                {docUrl ? (
                  <a href={docUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={16} /> Mở Docs
                  </a>
                ) : (
                  <button type="button" onClick={ensureDocs} disabled={Boolean(busy)}>Tạo Docs</button>
                )}
                {docUrl ? (
                  <button type="button" onClick={syncDocs} disabled={Boolean(busy)}>
                    <RefreshCw size={16} /> {busy === 'sync' ? 'Đang đồng bộ…' : importedSourceUrl ? 'Đồng bộ & lọc nội dung' : 'Đồng bộ ngay'}
                  </button>
                ) : null}
              </div>
            </div>

            {importedSourceUrl ? (
              <div className="article-url-repair-panel">
                <strong>Nội dung nhập từ URL nguồn</strong>
                <p>
                  Bấm <b>Đồng bộ & lọc nội dung</b> để bỏ các phần thừa khỏi bản CMS hiện tại.
                  Google Docs gốc không bị sửa và ảnh không có trong Docs không thể tự phục hồi bằng thao tác này.
                </p>
                <div className="article-url-repair-panel__actions">
                  <button type="button" onClick={recreateCleanImport} disabled={Boolean(busy)}>
                    <RefreshCw size={15} />
                    {busy === 'reimport' ? 'Đang tái nhập từ nguồn…' : 'Tạo bản nháp sạch mới & tải lại ảnh'}
                  </button>
                  <a href={importedSourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={15} /> Mở bài nguồn
                  </a>
                </div>
                <small>Bài viết này và Google Docs hiện tại sẽ không bị ghi đè. Soát bản mới trước khi xuất bản.</small>
              </div>
            ) : null}

            <div className="article-workspace-preview">
              <div className="article-workspace-preview__label"><Eye size={16} /> Bản xem nội dung đã đồng bộ</div>
              <h2>{item.title}</h2>
              {item.summary ? <p className="article-workspace-preview__summary">{item.summary}</p> : null}
              <ArticleBody html={item?.body?.bodyHtml || ''} />
            </div>
          </article>

          <aside className="article-workspace-card">
            <div className="article-workspace-card__head">
              <ImageIcon size={19} />
              <div>
                <h2>Ảnh đại diện hiện tại</h2>
                <p>Ảnh dùng cho thẻ bài và SEO.</p>
              </div>
            </div>
            {coverPreview ? (
              <ContentImage media={coverPreview} alt={item.title} ratio="card" />
            ) : (
              <div className="article-cover-empty">Chưa có ảnh đại diện</div>
            )}
            <small className="article-workspace-note">
              Ảnh trong thân bài vẫn nằm đúng vị trí trong Google Docs; ảnh đại diện không bị chèn thêm lên đầu bài chi tiết.
            </small>
          </aside>
        </section>
      ) : null}

      {tab === 'taxonomy' ? (
        <form className="article-workspace-grid" onSubmit={saveMetadata}>
          <section className="article-workspace-card article-workspace-card--wide">
            <div className="article-workspace-card__head">
              <Settings2 size={19} />
              <div>
                <h2>Phân loại nội dung</h2>
                <p>Những trường này thuộc CMS và không lấy từ Google Docs.</p>
              </div>
            </div>
            {permission.metadata?<details className="article-quick-json">
              <summary>Nhập dữ liệu nhanh (JSON)</summary>
              <p>Dán JSON từ ChatGPT để điền loại tin, chuyên mục, khu vực, thẻ, nguồn và quyền xem. Nội dung, ảnh và xác nhận bản quyền vẫn giữ theo Google Docs/CMS.</p>
              <button type="button" className="admin-secondary" disabled={Boolean(busy)} onClick={()=>{setQuickText(quickTemplate);setQuickError('');}}>Dùng JSON mẫu từ bài này</button>
              <FormField label="Dán JSON"><textarea rows={8} value={quickText} maxLength={30000} onChange={event=>{setQuickText(event.target.value);setQuickError('');}} placeholder={'{"articleType":"news","area":"Hòa Lạc","visibility":"public"}'} spellCheck={false}/></FormField>
              <p>category, area, tags dùng slug hoặc tên đang có trong CMS; nếu trùng tên, hãy dùng slug. Các trường không có trong JSON giữ nguyên.</p>
              {quickError?<p role="alert" className="admin-alert error">{quickError}</p>:null}
              <div className="article-quick-json-actions">
                <button type="button" className="admin-secondary" disabled={Boolean(busy)||!quickText.trim()||!taxonomy.initialized} onClick={()=>applyQuickMetadata(false)}>Điền vào biểu mẫu</button>
                {mayPublish&&docUrl?<button type="button" className="admin-primary" disabled={Boolean(busy)||!quickText.trim()||!taxonomy.initialized} onClick={()=>applyQuickMetadata(true)}>Lưu & xuất bản ngay</button>:null}
              </div>
            </details>:null}

            <div className="form-grid form-grid--2">
              <FormField label="Loại tin">
                <select value={form.articleType} onChange={(event) => apply('articleType', event.target.value)}>
                  {ARTICLE_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </FormField>
              <FormField label="Quyền xem">
                <select disabled={!mayChangeLive||!permission.metadata} value={form.visibility} onChange={(event) => apply('visibility', event.target.value)}>
                  <option value="public">Công khai</option>
                  <option value="members">Chỉ thành viên</option>
                  <option value="private">Riêng tư</option>
                </select>
              </FormField>
            </div>

            <fieldset className="editorial-presentation-fields"><legend>Trình bày ảnh, video & longform</legend>
              <FormField label="Định dạng trình bày"><select value={form.presentation.format} onChange={event=>apply('presentation',{...form.presentation,format:event.target.value})}>{PRESENTATION_OPTIONS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></FormField>
              {form.presentation.format==='video'?<FormField label="Liên kết video YouTube/Vimeo (công khai)"><input type="url" maxLength={2000} value={form.presentation.videoUrl} onChange={event=>apply('presentation',{...form.presentation,videoUrl:event.target.value})}/></FormField>:null}
              <FormField label="Nguồn / credit ảnh, video"><textarea rows={2} maxLength={500} value={form.presentation.credit} onChange={event=>apply('presentation',{...form.presentation,credit:event.target.value})}/></FormField>
              <label><input type="checkbox" checked={form.presentation.rightsConfirmed} onChange={event=>apply('presentation',{...form.presentation,rightsConfirmed:event.target.checked})}/> Tôi đã kiểm tra quyền sử dụng media và ghi nguồn chính xác.</label>
              <p>Giữ ảnh và chú thích trong Google Docs; video là liên kết mở tại nguồn, không tự tải trình phát bên thứ ba. Longform tạo mục lục từ Heading 2–3 thực tế.</p>
            </fieldset>
            <TaxonomyFields
              scope="article"
              categoryId={form.primaryCategoryId}
              areaId={form.primaryAreaId}
              tagIds={form.tagIds}
              onChange={apply}
            />
            <div className="article-area-check" role="status">
              <strong>Kiểm tra tin theo xã</strong>
              {membership.commune?<p>Đã chọn xã {membership.commune.name} đúng danh mục Newsroom ({membership.commune.slug}).</p>:<p>{membership.selected?'Địa bàn '+membership.selected.name+' ('+membership.selected.slug+') không thuộc 9 xã Newsroom. Hãy chọn đúng nhóm 9 xã nếu muốn hiện tại mục tin xã.':'Chưa chọn khu vực. Chuyên mục nội dung không thay thế khu vực.'}</p>}
              {areaChanged?<p>Khu vực mới chưa lưu. Bấm Lưu phân loại & SEO trước khi kiểm tra trang chủ.</p>:null}
              {item.status!=='published'||item.visibility!=='public'?<p>Bài chưa được xuất bản công khai nên không xuất hiện trong tin xã.</p>:!item.publishedAt?<p>Bài thiếu ngày xuất bản. Kiểm tra lại bằng luồng xuất bản hiện có.</p>:null}
              {savedMembership.commune&&item.status==='published'&&item.visibility==='public'?<a href={'/khu-vuc/'+encodeURIComponent(savedMembership.commune.slug)} target="_blank" rel="noopener noreferrer">Mở trang tin xã đã lưu ↗</a>:null}
            </div>
          </section>

          <aside className="article-workspace-card">
            <div className="article-workspace-card__head">
              <ImageIcon size={19} />
              <div>
                <h2>Quy tắc ảnh đại diện</h2>
                <p>Không còn cơ chế ngầm mà người biên tập không nhìn thấy.</p>
              </div>
            </div>

            <label className="article-cover-mode">
              <input
                type="radio"
                name="coverMode"
                checked={form.coverMode === 'first_doc_image'}
                onChange={() => apply('coverMode', 'first_doc_image')}
              />
              <span><strong>Dùng ảnh đầu tiên trong Google Docs</strong><small>Tự cập nhật sau mỗi lần đồng bộ.</small></span>
            </label>
            <label className="article-cover-mode">
              <input
                type="radio"
                name="coverMode"
                checked={form.coverMode === 'custom'}
                onChange={() => apply('coverMode', 'custom')}
              />
              <span><strong>Chọn ảnh đại diện riêng</strong><small>Giữ ảnh này kể cả khi đồng bộ Docs.</small></span>
            </label>

            {form.coverMode === 'custom' ? (
              <MediaUploader
                value={coverMedia}
                onChange={(media) => {
                  setCoverMedia(media);
                  apply('thumbnailMediaId', idOf(media));
                }}
                label="Ảnh đại diện tùy chọn"
                required
              />
            ) : null}
          </aside>

          <footer className="article-workspace-savebar">
            <button type="submit" className="admin-primary" disabled={Boolean(busy)||!permission.metadata}>
              <Save size={15} /> {busy === 'save' ? 'Đang lưu…' : 'Lưu phân loại & SEO'}
            </button>
          </footer>
        </form>
      ) : null}

      {tab === 'publish' ? (
        <>
          <ArticleQualityPanel articleId={id} refreshKey={item?.updatedAt} />
          <form className="article-workspace-grid" onSubmit={saveMetadata}>
          <section className="article-workspace-card article-workspace-card--wide">
            <div className="article-workspace-card__head">
              <ShieldCheck size={19} />
              <div>
                <h2>Quy trình xuất bản</h2>
                <p>Chọn trạng thái, lịch đăng và thiết lập hiển thị trước khi xuất bản.</p>
              </div>
            </div>

            <FormField label="Trạng thái">
              {published ? (
                <select disabled value="published"><option value="published">Đã xuất bản</option></select>
              ) : (
                <select disabled={!permission.metadata||!mayChangeLive} value={form.status} onChange={(event) => apply('status', event.target.value)}>
                  {WORKFLOW_STATUSES.filter(([value])=>statusAllowed(value)).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  {!WORKFLOW_STATUSES.some(([value])=>value===form.status)?<option value={form.status}>{CONTENT_STATUS[form.status]||form.status}</option>:null}
                </select>
              )}
            </FormField>

            {form.status === 'scheduled' ? (
              <FormField label="Thời gian đăng (UTC+07, giờ Việt Nam)" required>
                <input type="datetime-local" disabled={!permission.publish} value={form.scheduledAt} onChange={(event) => apply('scheduledAt', event.target.value)} />
              </FormField>
            ) : null}

            <div className="article-workspace-checks">
              <label><input type="checkbox" checked={form.allowComments} onChange={(event) => apply('allowComments', event.target.checked)} /> Cho phép bình luận</label>
              <label><input type="checkbox" disabled={!mayChangeLive||!permission.metadata} checked={form.isFeatured} onChange={(event) => apply('isFeatured', event.target.checked)} /> Bài nổi bật</label>
              <label><input type="checkbox" checked={form.isSponsored} onChange={(event) => apply('isSponsored', event.target.checked)} /> Nội dung tài trợ</label>
            </div>
          </section>

          <aside className="article-workspace-card">
            <div className="article-workspace-card__head">
              <CheckCircle2 size={19} />
              <div>
                <h2>Nguồn & ghi chú</h2>
                <p>Nguồn và ghi chú công khai ở cuối bài; không nhập thông tin nội bộ hoặc bí mật.</p>
              </div>
            </div>
            <FormField label="Nguồn / ghi chú biên tập">
              <textarea rows={10} maxLength={2000} value={form.sourceNote} onChange={(event) => apply('sourceNote', event.target.value)} />
            </FormField>
          </aside>

          <footer className="article-workspace-savebar">
            <button type="submit" className="admin-secondary" disabled={Boolean(busy)||!permission.metadata}>
              <Save size={15} /> {busy === 'save' ? 'Đang lưu…' : 'Lưu thiết lập'}
            </button>
            {mayPublish?<button type="button" className="admin-primary" disabled={Boolean(busy)||dirty} onClick={publish}>
              <Send size={15} /> {published ? 'Đồng bộ & cập nhật' : 'Đồng bộ & xuất bản'}
            </button>:null}
          </footer>
          </form>
        </>
      ) : null}

      {tab === 'sources'?<EditorialRecordsPanel key={id} id={id} published={published&&item.visibility==='public'} permission={permission}/>:null}
      {tab === 'history' ? (
        <ArticleRevisionPanel
          articleId={id}
          canRestore={!docUrl && ['draft', 'needs_revision', 'rejected', 'approved'].includes(item.status)}
          onRestored={() => load({ quiet: true })}
        />
      ) : null}
    </main>
  );
}
