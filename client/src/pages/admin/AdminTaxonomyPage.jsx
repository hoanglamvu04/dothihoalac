import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CircleOff,
  FolderTree,
  ImagePlus,
  Layers3,
  MapPinned,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tags,
  Trash2,
} from 'lucide-react';

import Seo from '../../components/common/Seo';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import FormField from '../../components/common/FormField';
import { LoadingBlock } from '../../components/common/Loading';
import ContentImage from '../../components/content/ContentImage';
import { taxonomyAdminApi } from '../../api/taxonomy.admin.api';
import { mediaApi } from '../../api/media.api';
import { apiErrorMessage } from '../../api/http';
import {
  invalidateTaxonomyCache,
} from '../../context/TaxonomyContext';
import { useToast } from '../../context/ToastContext';

import './AdminTaxonomyPage.css';
import './AdminTaxonomyAreaImage.css';

const tabs = {
  categories: {
    label: 'Danh mục nội dung',
    shortLabel: 'Danh mục',
    icon: FolderTree,
    description: 'Phân luồng nội dung Tin tức, Cộng đồng, Bất động sản và Việc làm.',
  },
  areas: {
    label: 'Khu vực & địa bàn',
    shortLabel: 'Khu vực',
    icon: MapPinned,
    description: 'Quản lý hệ thống địa bàn, khu chức năng, dự án và quan hệ cha - con.',
  },
  tags: {
    label: 'Thẻ chủ đề',
    shortLabel: 'Thẻ chủ đề',
    icon: Tags,
    description: 'Quản lý các nhãn chủ đề dùng để phân loại và khám phá nội dung.',
  },
};

const areaTypes = {
  district: 'Huyện',
  commune: 'Xã',
  village: 'Thôn',
  urban_area: 'Khu đô thị',
  project: 'Dự án',
  functional_zone: 'Khu chức năng',
};

const scopes = {
  article: 'Tin tức',
  community: 'Cộng đồng',
  property: 'Bất động sản',
  job: 'Việc làm',
  all: 'Dùng chung',
};

const categoryScopeOrder = ['article', 'community', 'property', 'job', 'all'];
const communeStatuses = {ready:'Đã cấu hình',missing:'Chưa có',inactive:'Đang tắt',hidden:'Khu vực cha đang ẩn',ambiguous:'Trùng xã — cần rà soát',conflict:'Xung đột — cần rà soát'};
const statusOptions = {
  all: 'Tất cả trạng thái',
  active: 'Đang hoạt động',
  inactive: 'Đã tắt',
};

function emptyForm(type, categoryScope = 'article') {
  if (type === 'categories') {
    return {
      name: '',
      slug: '',
      contentScope: categoryScope === '*' ? 'article' : categoryScope,
      parentId: '',
      description: '',
      displayOrder: 0,
      isActive: true,
    };
  }

  if (type === 'areas') {
    return {
      name: '',
      slug: '',
      areaType: 'commune',
      parentId: '',
      thumbnailMediaId: null,
      description: '',
      isActive: true,
    };
  }

  return {
    name: '',
    slug: '',
    isActive: true,
  };
}

function normalizeText(value) {
  return String(value || '').trim().toLocaleLowerCase('vi');
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function parentName(item) {
  if (!item?.parentId) return 'Cấp gốc';
  if (typeof item.parentId === 'object') return item.parentId.name || 'Không xác định';
  return 'Có mục cha';
}

function mediaId(value) {
  if (!value) return null;
  if (typeof value === 'object') return value._id || value.id || null;
  return value;
}

export default function AdminTaxonomyPage() {
  const toast = useToast();
  const [type, setType] = useState('categories');
  const [scopeFilter, setScopeFilter] = useState('*');
  const [areaTypeFilter, setAreaTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [data, setData] = useState({ categories: [], areas: [], tags: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [communePlan,setCommunePlan]=useState(null);
  const [communeSaving,setCommuneSaving]=useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm('categories', 'article'));
  const areaImageObjectUrlRef = useRef('');
  const [areaImageFile, setAreaImageFile] = useState(null);
  const [areaImagePreview, setAreaImagePreview] = useState('');
  const [areaImageRemoved, setAreaImageRemoved] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [categories, areas, tags, plan] = await Promise.all([
        taxonomyAdminApi.list('categories', { active: 'all' }),
        taxonomyAdminApi.list('areas', { active: 'all' }),
        taxonomyAdminApi.list('tags', { active: 'all' }),
        taxonomyAdminApi.newsroomCommunePlan().catch(()=>null),
      ]);
      setCommunePlan(plan);
      setData({
        categories: Array.isArray(categories) ? categories : [],
        areas: Array.isArray(areas) ? areas : [],
        tags: Array.isArray(tags) ? tags : [],
      });
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Không thể tải dữ liệu phân loại.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setQuery('');
    setStatusFilter('all');
    if (type !== 'categories') setScopeFilter('*');
    if (type !== 'areas') setAreaTypeFilter('all');
  }, [type]);

  useEffect(() => () => {
    if (areaImageObjectUrlRef.current) {
      URL.revokeObjectURL(areaImageObjectUrlRef.current);
    }
  }, []);

  const currentItems = data[type] || [];

  const summary = useMemo(() => {
    const active = currentItems.filter((item) => item.isActive).length;
    const inactive = currentItems.length - active;
    const roots = currentItems.filter((item) => !item.parentId).length;
    const children = currentItems.length - roots;
    const usage = type === 'tags'
      ? currentItems.reduce((total, item) => total + Number(item.usageCount || 0), 0)
      : children;

    return {
      total: currentItems.length,
      active,
      inactive,
      roots,
      usage,
    };
  }, [currentItems, type]);

  const tabCounts = useMemo(() => Object.fromEntries(
    Object.keys(tabs).map((key) => [key, data[key]?.length || 0]),
  ), [data]);

  const scopeCounts = useMemo(() => {
    const counts = Object.fromEntries(categoryScopeOrder.map((scope) => [scope, 0]));
    data.categories.forEach((item) => {
      if (Object.prototype.hasOwnProperty.call(counts, item.contentScope)) {
        counts[item.contentScope] += 1;
      }
    });
    return counts;
  }, [data.categories]);

  const areaTypeCounts = useMemo(() => {
    const counts = Object.fromEntries(Object.keys(areaTypes).map((value) => [value, 0]));
    data.areas.forEach((item) => {
      if (Object.prototype.hasOwnProperty.call(counts, item.areaType)) {
        counts[item.areaType] += 1;
      }
    });
    return counts;
  }, [data.areas]);

  const items = useMemo(() => {
    const term = normalizeText(query);

    return currentItems.filter((item) => {
      if (statusFilter === 'active' && !item.isActive) return false;
      if (statusFilter === 'inactive' && item.isActive) return false;
      if (type === 'categories' && scopeFilter !== '*' && item.contentScope !== scopeFilter) {
        return false;
      }
      if (type === 'areas' && areaTypeFilter !== 'all' && item.areaType !== areaTypeFilter) {
        return false;
      }
      if (!term) return true;

      const haystack = normalizeText([
        item.name,
        item.slug,
        item.description,
        parentName(item),
      ].join(' '));
      return haystack.includes(term);
    });
  }, [areaTypeFilter, currentItems, query, scopeFilter, statusFilter, type]);

  const parentOptions = useMemo(() => {
    if (type === 'categories') {
      return data.categories.filter(
        (item) => item.contentScope === form.contentScope && item.isActive,
      );
    }
    if (type === 'areas') return data.areas.filter((item) => item.isActive);
    return [];
  }, [data.areas, data.categories, form.contentScope, type]);

  const clearTemporaryAreaImage = useCallback(() => {
    if (areaImageObjectUrlRef.current) {
      URL.revokeObjectURL(areaImageObjectUrlRef.current);
      areaImageObjectUrlRef.current = '';
    }
    setAreaImageFile(null);
    setAreaImagePreview('');
  }, []);

  const resetAreaImageDraft = useCallback(() => {
    clearTemporaryAreaImage();
    setAreaImageRemoved(false);
  }, [clearTemporaryAreaImage]);

  const openCreate = () => {
    resetAreaImageDraft();
    setSelected({ mode: 'create' });
    setForm(emptyForm(type, scopeFilter));
  };

  const openEdit = (item) => {
    resetAreaImageDraft();
    setSelected(item);
    setForm({
      ...emptyForm(type, scopeFilter),
      ...item,
      parentId: item.parentId?._id || item.parentId || '',
    });
  };

  const closeEditor = () => {
    if (saving) return;
    resetAreaImageDraft();
    setSelected(null);
  };

  const handleAreaImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!String(file.type || '').startsWith('image/')) {
      toast.error('Vui lòng chọn một tệp ảnh hợp lệ.');
      return;
    }

    clearTemporaryAreaImage();
    const previewUrl = URL.createObjectURL(file);
    areaImageObjectUrlRef.current = previewUrl;
    setAreaImageFile(file);
    setAreaImagePreview(previewUrl);
    setAreaImageRemoved(false);
  };

  const removeAreaImage = () => {
    clearTemporaryAreaImage();
    setAreaImageRemoved(true);
  };

  const afterMutation = async () => {
    invalidateTaxonomyCache();
    await load();
  };

  const addMissingCommunes=async()=>{
    if(communeSaving||!communePlan?.missing)return;
    if(!window.confirm('Chỉ bổ sung các xã còn thiếu? Không đổi ID, dữ liệu hoặc trạng thái của địa bàn hiện có.'))return;
    setCommuneSaving(true);
    try{
      const result=await taxonomyAdminApi.ensureNewsroomCommunes();
      setCommunePlan(result);
      toast.success('Đã thêm '+result.created.length+' xã; sẵn sàng '+result.ready+'/'+result.total+'.');
    }catch(error){
      toast.error(apiErrorMessage(error,'Không thể hoàn tất bổ sung xã. Vui lòng kiểm tra lại danh mục.'));
    }finally{
      await afterMutation();
      setCommuneSaving(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);

    const payload = {
      ...form,
      parentId: form.parentId || null,
    };
    delete payload.slug;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.__v;
    delete payload._id;

    if (type === 'areas') {
      payload.thumbnailMediaId = areaImageRemoved ? null : mediaId(form.thumbnailMediaId);
    }

    let uploadedMedia = null;
    let taxonomySaved = false;

    try {
      if (type === 'areas' && areaImageFile) {
        uploadedMedia = await mediaApi.uploadImage(
          areaImageFile,
          `Ảnh đại diện khu vực ${String(form.name || '').trim()}`,
        );

        if (!uploadedMedia?._id) {
          throw new Error('Media upload did not return an id.');
        }
        payload.thumbnailMediaId = uploadedMedia._id;
      }

      if (selected?.mode === 'create') {
        await taxonomyAdminApi.create(type, payload);
        toast.success(`Đã thêm ${tabs[type].shortLabel.toLowerCase()}.`);
      } else {
        await taxonomyAdminApi.update(type, selected._id, payload);
        toast.success('Đã cập nhật dữ liệu phân loại.');
      }

      taxonomySaved = true;
      resetAreaImageDraft();
      setSelected(null);
      await afterMutation();
    } catch (error) {
      if (!taxonomySaved && uploadedMedia?._id) {
        try {
          await mediaApi.remove(uploadedMedia._id);
        } catch {
          // Không che lỗi lưu taxonomy nếu rollback media thất bại.
        }
      }
      toast.error(apiErrorMessage(error, 'Không thể lưu dữ liệu phân loại.'));
    } finally {
      setSaving(false);
    }
  };

  const setItemActive = async (item, nextActive) => {
    const action = nextActive ? 'bật lại' : 'tắt';
    if (!window.confirm(`${action === 'tắt' ? 'Tắt' : 'Bật lại'} “${item.name}”?`)) return;

    try {
      if (nextActive) {
        await taxonomyAdminApi.update(type, item._id, { isActive: true });
      } else {
        await taxonomyAdminApi.deactivate(type, item._id);
      }
      toast.success(nextActive ? 'Đã bật lại mục này.' : 'Đã tắt mục này khỏi public taxonomy.');
      await afterMutation();
    } catch (error) {
      toast.error(apiErrorMessage(error, `Không thể ${action} mục này.`));
    }
  };

  const currentTab = tabs[type];
  const CurrentIcon = currentTab.icon;
  const currentAreaImage = type === 'areas' && !areaImageRemoved
    ? form.thumbnailMediaId
    : null;

  return (
    <main className="taxonomy-admin-page">
      <Seo title="Danh mục và khu vực" />

      <section className="taxonomy-admin-hero">
        <div className="taxonomy-admin-hero__copy">
          <span className="taxonomy-admin-eyebrow">
            <Layers3 size={16} /> Hệ thống phân loại
          </span>
          <h1>Danh mục, khu vực và chủ đề</h1>
          <p>
            Quản lý taxonomy dùng xuyên suốt Tin tức, Cộng đồng, Bất động sản và Việc làm.
            Mục đã tắt sẽ được loại khỏi giao diện công khai sau khi lưu.
          </p>
        </div>
        <div className="taxonomy-admin-hero__actions">
          <button type="button" className="taxonomy-admin-refresh" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={17} className={loading ? 'is-spinning' : ''} />
            Làm mới
          </button>
          <button type="button" className="taxonomy-admin-add" onClick={openCreate}>
            <Plus size={18} />
            Thêm {currentTab.shortLabel.toLowerCase()}
          </button>
        </div>
      </section>

      <section className="taxonomy-admin-tabs" aria-label="Loại dữ liệu phân loại">
        {Object.entries(tabs).map(([value, config]) => {
          const Icon = config.icon;
          return (
            <button
              type="button"
              key={value}
              className={type === value ? 'is-active' : ''}
              onClick={() => setType(value)}
            >
              <span className="taxonomy-admin-tabs__icon"><Icon size={20} /></span>
              <span>
                <strong>{config.label}</strong>
                <small>{config.description}</small>
              </span>
              <b>{tabCounts[value] || 0}</b>
            </button>
          );
        })}
      </section>

      <section className="taxonomy-admin-summary">
        <article>
          <span className="is-total"><CurrentIcon size={19} /></span>
          <div><small>Tổng {currentTab.shortLabel.toLowerCase()}</small><strong>{summary.total}</strong></div>
        </article>
        <article>
          <span className="is-active"><CheckCircle2 size={19} /></span>
          <div><small>Đang hoạt động</small><strong>{summary.active}</strong></div>
        </article>
        <article>
          <span className="is-inactive"><CircleOff size={19} /></span>
          <div><small>Đã tắt</small><strong>{summary.inactive}</strong></div>
        </article>
        <article>
          <span className="is-structure"><Layers3 size={19} /></span>
          <div>
            <small>{type === 'tags' ? 'Lượt sử dụng' : 'Mục cấp con'}</small>
            <strong>{summary.usage}</strong>
          </div>
        </article>
      </section>

      <section className="taxonomy-admin-workspace">
        <header className="taxonomy-admin-workspace__header">
          <div>
            <span className="taxonomy-admin-workspace__icon"><CurrentIcon size={20} /></span>
            <div>
              <h2>{currentTab.label}</h2>
              <p>{currentTab.description}</p>
            </div>
          </div>
          <span className="taxonomy-admin-public-note">
            Public chỉ hiển thị mục <b>Hoạt động</b>
          </span>
        </header>

        {type==='areas'?<section className="taxonomy-commune-catalog" aria-label="Danh mục 9 xã Newsroom">
          <header>
            <div><h3>9 xã trên trang chủ</h3><p>Địa bàn tin tức riêng với chuyên mục. Chỉ thêm xã còn thiếu, không sửa địa bàn cũ.</p></div>
            <button type="button" className="taxonomy-admin-add" disabled={loading||communeSaving||!communePlan?.missing} onClick={()=>void addMissingCommunes()}>
              <Plus size={16}/>{communeSaving?'Đang bổ sung…':'Bổ sung xã còn thiếu'}
            </button>
          </header>
          {loading&&!communePlan?<p role="status">Đang kiểm tra…</p>:!communePlan?<p role="status">Chưa tải được danh mục chuẩn. Hãy làm mới sau khi backend đã cập nhật.</p>:<>
            <p role="status"><strong>{communePlan.ready}/{communePlan.total} xã sẵn sàng</strong> · {communePlan.missing} thiếu · {communePlan.blocked} cần rà soát</p>
            <div className="taxonomy-commune-catalog__grid">
              {communePlan.items.map(item=><div key={item.key} className="taxonomy-commune-catalog__item">
                <strong>{item.name}</strong><span data-state={item.status}>{communeStatuses[item.status]||item.status}</span>
                {item.area?<small>{item.area.slug}</small>:item.proposedSlug?<small>Dự kiến: {item.proposedSlug}</small>:null}
                {item.legacy?.length?<small>Địa bàn cũ giữ nguyên: {item.legacy.map(row=>row.slug+' ('+(areaTypes[row.areaType]||row.areaType)+')').join(', ')}</small>:null}
                {item.candidates?.length?<small>Cần kiểm tra: {item.candidates.map(row=>row.slug).join(', ')}</small>:null}
              </div>)}
            </div>
            <p>Bài viết gắn huyện/khu chức năng cũ không tự chuyển sang xã mới. Xã đang tắt, trùng hoặc bị ẩn do khu vực cha cần xử lý riêng trong danh sách bên dưới.</p>
          </>}
        </section>:null}

        <div className="taxonomy-admin-toolbar">
          <label className="taxonomy-admin-search">
            <Search size={18} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Tìm ${currentTab.shortLabel.toLowerCase()} theo tên, slug...`}
            />
          </label>

          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            {Object.entries(statusOptions).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>

          {type === 'areas' ? (
            <select value={areaTypeFilter} onChange={(event) => setAreaTypeFilter(event.target.value)}>
              <option value="all">Tất cả loại khu vực</option>
              {Object.entries(areaTypes).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          ) : null}
        </div>

        {type === 'categories' ? (
          <div className="taxonomy-admin-chips" aria-label="Phạm vi nội dung">
            <button type="button" className={scopeFilter === '*' ? 'is-active' : ''} onClick={() => setScopeFilter('*')}>
              Tất cả <b>{data.categories.length}</b>
            </button>
            {categoryScopeOrder.map((scope) => (
              <button
                type="button"
                key={scope}
                className={scopeFilter === scope ? 'is-active' : ''}
                onClick={() => setScopeFilter(scope)}
              >
                {scopes[scope]} <b>{scopeCounts[scope] || 0}</b>
              </button>
            ))}
          </div>
        ) : null}

        {type === 'areas' ? (
          <div className="taxonomy-admin-chips taxonomy-admin-chips--areas" aria-label="Loại khu vực">
            <button type="button" className={areaTypeFilter === 'all' ? 'is-active' : ''} onClick={() => setAreaTypeFilter('all')}>
              Tất cả <b>{data.areas.length}</b>
            </button>
            {Object.entries(areaTypes).map(([value, label]) => (
              <button
                type="button"
                key={value}
                className={areaTypeFilter === value ? 'is-active' : ''}
                onClick={() => setAreaTypeFilter(value)}
              >
                {label} <b>{areaTypeCounts[value] || 0}</b>
              </button>
            ))}
          </div>
        ) : null}

        {loading ? (
          <div className="taxonomy-admin-loading"><LoadingBlock /></div>
        ) : items.length ? (
          <div className="taxonomy-admin-table-wrap">
            <table className="taxonomy-admin-table">
              <thead>
                <tr>
                  <th>Tên & mô tả</th>
                  <th>Cấu trúc</th>
                  <th>{type === 'categories' ? 'Phạm vi' : type === 'areas' ? 'Loại' : 'Sử dụng'}</th>
                  <th>Slug</th>
                  <th>Trạng thái</th>
                  <th>Cập nhật</th>
                  <th aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id} className={item.isActive ? '' : 'is-inactive'}>
                    <td className="taxonomy-admin-table__name">
                      {type === 'areas' ? (
                        <div className="taxonomy-admin-name-row">
                          <span className="taxonomy-admin-area-thumb">
                            {item.thumbnailMediaId ? (
                              <ContentImage
                                media={item.thumbnailMediaId}
                                alt={`Ảnh đại diện ${item.name}`}
                                loading="lazy"
                                fallback={<MapPinned size={18} />}
                              />
                            ) : <MapPinned size={18} />}
                          </span>
                          <div>
                            <strong>{item.name}</strong>
                            <small>{item.description || 'Chưa có mô tả.'}</small>
                          </div>
                        </div>
                      ) : (
                        <>
                          <strong>{item.name}</strong>
                          <small>{item.description || 'Chưa có mô tả.'}</small>
                        </>
                      )}
                    </td>
                    <td>
                      <span className="taxonomy-admin-parent">{parentName(item)}</span>
                    </td>
                    <td>
                      <span className="taxonomy-admin-kind">
                        {type === 'categories'
                          ? scopes[item.contentScope] || item.contentScope
                          : type === 'areas'
                            ? areaTypes[item.areaType] || item.areaType
                            : `${Number(item.usageCount || 0).toLocaleString('vi-VN')} lượt`}
                      </span>
                      {type === 'categories' ? (
                        <small className="taxonomy-admin-order">Thứ tự: {Number(item.displayOrder || 0)}</small>
                      ) : null}
                    </td>
                    <td><code>{item.slug}</code></td>
                    <td>
                      <Badge tone={item.isActive ? 'success' : 'soft'}>
                        {item.isActive ? 'Hoạt động' : 'Đã tắt'}
                      </Badge>
                    </td>
                    <td><span className="taxonomy-admin-date">{formatDate(item.updatedAt)}</span></td>
                    <td>
                      <div className="taxonomy-admin-actions">
                        <button type="button" className="is-edit" onClick={() => openEdit(item)} title="Sửa">
                          <Pencil size={16} /> <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          className={item.isActive ? 'is-disable' : 'is-enable'}
                          onClick={() => void setItemActive(item, !item.isActive)}
                        >
                          {item.isActive ? <CircleOff size={16} /> : <CheckCircle2 size={16} />}
                          <span>{item.isActive ? 'Tắt' : 'Bật lại'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="taxonomy-admin-empty">
            <EmptyState title={`Không có ${currentTab.shortLabel.toLowerCase()} phù hợp bộ lọc`} />
          </div>
        )}
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={closeEditor}
        title={selected?.mode === 'create'
          ? `Thêm ${currentTab.shortLabel.toLowerCase()}`
          : `Sửa ${currentTab.shortLabel.toLowerCase()}`}
      >
        <form className="taxonomy-admin-form stack-form" onSubmit={submit}>
          <div className="taxonomy-admin-form__intro">
            <span><CurrentIcon size={19} /></span>
            <div>
              <strong>{selected?.mode === 'create' ? 'Tạo mục phân loại mới' : form.name || 'Chỉnh sửa mục'}</strong>
              <small>Thay đổi trạng thái sẽ đồng bộ sang các bộ lọc và màn hình public.</small>
            </div>
          </div>

          <div className="form-grid form-grid--2">
            <FormField label="Tên" required>
              <input
                required
                maxLength={type === 'tags' ? 80 : 120}
                value={form.name || ''}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </FormField>
            <FormField label="Slug" hint="Server tự sinh slug khi tạo mới và cập nhật khi đổi tên.">
              <input value={form.slug || 'Tự động tạo từ tên'} readOnly />
            </FormField>
          </div>

          {type === 'categories' ? (
            <>
              <div className="form-grid form-grid--2">
                <FormField label="Phạm vi sử dụng">
                  <select
                    value={form.contentScope || 'article'}
                    onChange={(event) => setForm({ ...form, contentScope: event.target.value, parentId: '' })}
                  >
                    {categoryScopeOrder.map((value) => (
                      <option key={value} value={value}>{scopes[value]}</option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Danh mục cha">
                  <select value={form.parentId || ''} onChange={(event) => setForm({ ...form, parentId: event.target.value })}>
                    <option value="">Không có — cấp gốc</option>
                    {parentOptions.filter((item) => item._id !== selected?._id).map((item) => (
                      <option key={item._id} value={item._id}>{item.name}</option>
                    ))}
                  </select>
                </FormField>
              </div>
              <FormField label="Thứ tự hiển thị" hint="Số nhỏ hơn được ưu tiên đứng trước.">
                <input
                  type="number"
                  min="0"
                  value={Number(form.displayOrder || 0)}
                  onChange={(event) => setForm({ ...form, displayOrder: Number(event.target.value) })}
                />
              </FormField>
            </>
          ) : null}

          {type === 'areas' ? (
            <>
              <div className="form-grid form-grid--2">
                <FormField label="Loại khu vực">
                  <select value={form.areaType || 'commune'} onChange={(event) => setForm({ ...form, areaType: event.target.value })}>
                    {Object.entries(areaTypes).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Khu vực cha">
                  <select value={form.parentId || ''} onChange={(event) => setForm({ ...form, parentId: event.target.value })}>
                    <option value="">Không có — cấp gốc</option>
                    {parentOptions.filter((item) => item._id !== selected?._id).map((item) => (
                      <option key={item._id} value={item._id}>{item.name} · {areaTypes[item.areaType]}</option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField
                label="Ảnh đại diện khu vực"
                hint="Ảnh này được ưu tiên dùng ở Khu vực nổi bật và các giao diện khám phá."
              >
                <div className="taxonomy-admin-area-image-field">
                  <div className="taxonomy-admin-area-image-preview">
                    {areaImagePreview ? (
                      <img src={areaImagePreview} alt="Xem trước ảnh đại diện khu vực" />
                    ) : currentAreaImage ? (
                      <ContentImage
                        media={currentAreaImage}
                        alt={`Ảnh đại diện ${form.name || 'khu vực'}`}
                        fallback={(
                          <span><ImagePlus size={24} />Không tải được ảnh hiện tại</span>
                        )}
                      />
                    ) : (
                      <span><ImagePlus size={24} />Chưa có ảnh đại diện</span>
                    )}
                    {areaImagePreview ? <b>Chưa lưu</b> : currentAreaImage ? <b>Đang dùng</b> : null}
                  </div>

                  <div className="taxonomy-admin-area-image-controls">
                    <label className="taxonomy-admin-area-image-upload">
                      <ImagePlus size={16} />
                      {areaImagePreview || currentAreaImage ? 'Thay ảnh' : 'Chọn ảnh'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        onChange={handleAreaImageChange}
                        disabled={saving}
                      />
                    </label>
                    {areaImagePreview || currentAreaImage ? (
                      <button
                        type="button"
                        className="taxonomy-admin-area-image-remove"
                        onClick={removeAreaImage}
                        disabled={saving}
                      >
                        <Trash2 size={15} /> Bỏ ảnh
                      </button>
                    ) : null}
                    <small>
                      Ảnh vừa chọn chỉ lưu tạm trong trình duyệt. Hệ thống chỉ tải ảnh lên media khi bạn bấm “Lưu thay đổi”.
                    </small>
                  </div>
                </div>
              </FormField>
            </>
          ) : null}

          {type !== 'tags' ? (
            <FormField label="Mô tả" hint="Mô tả dùng cho quản trị và có thể được tận dụng ở các trang khám phá.">
              <textarea
                rows="4"
                value={form.description || ''}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </FormField>
          ) : null}

          <label className="taxonomy-admin-status-switch">
            <input
              type="checkbox"
              checked={Boolean(form.isActive)}
              onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
            />
            <span aria-hidden="true" />
            <div>
              <strong>{form.isActive ? 'Đang hoạt động' : 'Đang tắt'}</strong>
              <small>
                {form.isActive
                  ? 'Mục này được phép xuất hiện ở bộ lọc và giao diện công khai.'
                  : 'Mục này chỉ còn thấy trong quản trị, không xuất hiện ở public taxonomy.'}
              </small>
            </div>
          </label>

          <div className="taxonomy-admin-form__actions">
            <Button type="button" variant="outline" disabled={saving} onClick={closeEditor}>Hủy</Button>
            <Button type="submit" loading={saving}>Lưu thay đổi</Button>
          </div>
        </form>
      </Modal>
    </main>
  );
}