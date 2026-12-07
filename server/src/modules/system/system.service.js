import SystemSetting from './systemSetting.model.js';
import StaticPage from './staticPage.model.js';
import Banner from './banner.model.js';
import AdminActivityLog from './adminActivityLog.model.js';
import { createUniqueSlug } from '../../services/slug.service.js';
import { cleanHtml } from '../../utils/sanitizeHtml.js';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination.js';
import ApiError from '../../utils/ApiError.js';
import { NEWSROOM_AD_SLOTS, isNewsroomBanner } from '../../utils/newsroomPublicPolicy.js';

function text(value = '') {
  return String(value ?? '').trim();
}

function dateOrNull(value, fieldName) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(422, `${fieldName} không hợp lệ.`, 'INVALID_AD_DATE');
  }
  return date;
}

function normalizeAdPayload(data = {}) {
  const imageMediaId = data.imageMediaId?._id || data.imageMediaId || null;
  const slotKey = text(data.slotKey || data.position);
  const creativeType = ['image', 'text', 'image_text'].includes(data.creativeType)
    ? data.creativeType
    : imageMediaId
      ? 'image'
      : 'text';

  const payload = {
    title: text(data.title),
    headline: text(data.headline),
    description: text(data.description),
    ctaLabel: text(data.ctaLabel),
    creativeType,
    imageMediaId,
    targetUrl: text(data.targetUrl),
    slotKey,
    device: ['all', 'desktop', 'mobile'].includes(data.device)
      ? data.device
      : 'all',
    startAt: dateOrNull(data.startAt, 'Thời gian bắt đầu'),
    endAt: dateOrNull(data.endAt, 'Thời gian kết thúc'),
    isActive: data.isActive !== false,
    displayOrder: Number.isFinite(Number(data.displayOrder))
      ? Number(data.displayOrder)
      : 0,
    priority: Number.isFinite(Number(data.priority))
      ? Number(data.priority)
      : 0,
  };

  if (!payload.title) {
    throw new ApiError(422, 'Tên chiến dịch quảng cáo không được để trống.', 'AD_TITLE_REQUIRED');
  }

  if (!payload.slotKey) {
    throw new ApiError(422, 'Bạn chưa chọn vị trí hiển thị quảng cáo.', 'AD_SLOT_REQUIRED');
  }

  const hasTextCreative = Boolean(payload.headline || payload.description);

  if (payload.creativeType === 'image' && !payload.imageMediaId) {
    throw new ApiError(422, 'Quảng cáo dạng ảnh cần có ảnh.', 'AD_IMAGE_REQUIRED');
  }

  if (payload.creativeType === 'text' && !hasTextCreative) {
    throw new ApiError(422, 'Quảng cáo dạng chữ cần có tiêu đề hoặc mô tả.', 'AD_TEXT_REQUIRED');
  }

  if (
    payload.creativeType === 'image_text' &&
    (!payload.imageMediaId || !hasTextCreative)
  ) {
    throw new ApiError(
      422,
      'Quảng cáo ảnh + chữ cần có cả ảnh và nội dung chữ.',
      'AD_CREATIVE_REQUIRED',
    );
  }

  if (payload.startAt && payload.endAt && payload.startAt > payload.endAt) {
    throw new ApiError(
      422,
      'Thời gian kết thúc phải sau thời gian bắt đầu.',
      'INVALID_AD_SCHEDULE',
    );
  }

  return payload;
}

async function writeAdAudit(adminId, action, targetId, oldData = null, newData = null) {
  if (!adminId || !targetId) return;

  await AdminActivityLog.create({
    adminId,
    action,
    targetType: 'banner',
    targetId,
    oldData,
    newData,
  });
}

export async function page(slug) {
  const p = await StaticPage.findOne({ slug, status: 'published' }).lean();
  if (!p) throw new ApiError(404, 'Không tìm thấy trang.', 'PAGE_NOT_FOUND');
  return p;
}

export async function banners(query = {}, { newsroomPublic = false } = {}) {
  const now = new Date();
  const slotKey = text(query.slotKey || query.position);
  if (newsroomPublic && slotKey && !NEWSROOM_AD_SLOTS.includes(slotKey)) return [];
  const device = ['desktop', 'mobile'].includes(query.device)
    ? query.device
    : null;
  const limit = Math.min(10, Math.max(1, Number(query.limit) || 4));

  const filter = {
    deletedAt: null,
    isActive: true,
    $and: [
      { $or: [{ startAt: null }, { startAt: { $lte: now } }] },
      { $or: [{ endAt: null }, { endAt: { $gte: now } }] },
    ],
  };

  if (newsroomPublic) filter.$and.push({ $or: [{ slotKey: { $in: NEWSROOM_AD_SLOTS } }, { slotKey: { $in: ['', null] }, position: { $in: NEWSROOM_AD_SLOTS } }] });
  if (slotKey) {
    filter.$or = [
      { slotKey },
      { slotKey: '', position: slotKey },
    ];
  }

  if (device) {
    filter.$and.push({
      $or: [
        { device: { $in: ['all', device] } },
        { device: { $exists: false } },
        { device: null },
      ],
    });
  }

  const rows = await Banner.find(filter)
    .populate('imageMediaId', 'url secureUrl altText width height')
    .sort({ priority: -1, displayOrder: 1, updatedAt: -1 })
    .limit(newsroomPublic ? Math.min(100, limit * 10) : limit)
    .lean();
  return newsroomPublic ? rows.filter(isNewsroomBanner).slice(0, limit) : rows;
}

export async function trackBannerMetric(id, metric, { newsroomPublic = false } = {}) {
  const field = metric === 'click' ? 'clickCount' : 'impressionCount';
  if (newsroomPublic) {
    if (!/^[0-9a-f]{24}$/i.test(String(id))) throw new ApiError(404, 'Không tìm thấy quảng cáo.', 'BANNER_NOT_FOUND');
    const now = new Date();
    const banner = await Banner.findOne({ _id: id, deletedAt: null, isActive: true, $and: [ { $or: [{ startAt: null }, { startAt: { $lte: now } }] }, { $or: [{ endAt: null }, { endAt: { $gte: now } }] } ] }).select('slotKey position targetUrl').lean();
    if (!banner || !isNewsroomBanner(banner)) throw new ApiError(404, 'Không tìm thấy quảng cáo.', 'BANNER_NOT_FOUND');
  }
  const item = await Banner.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $inc: { [field]: 1 } },
    { new: true, projection: { _id: 1, impressionCount: 1, clickCount: 1 } },
  ).lean();

  if (!item) {
    throw new ApiError(404, 'Không tìm thấy quảng cáo.', 'BANNER_NOT_FOUND');
  }

  return item;
}

const BUILTIN_BRAND_ASSETS = [
  {
    id: 'builtin-mark',
    name: 'Logo biểu tượng',
    url: '/Logo.png',
    altText: 'Đô Thị Hòa Lạc',
    source: 'builtin',
  },
  {
    id: 'builtin-header',
    name: 'Logo ngang Header',
    url: '/Logo dothihoalac-09.png',
    altText: 'Đô Thị Hòa Lạc',
    source: 'builtin',
  },
  {
    id: 'builtin-footer',
    name: 'Logo ngang Footer',
    url: '/Logo dothihoalac-10.png',
    altText: 'Đô Thị Hòa Lạc',
    source: 'builtin',
  },
];

const DEFAULT_BRANDING = {
  version: 1,
  siteName: 'Đô Thị Hòa Lạc',
  tagline: 'Trung tâm phát triển đô thị Hòa Lạc',
  assets: BUILTIN_BRAND_ASSETS,
  assignments: {
    markLogoId: 'builtin-mark',
    headerLogoId: 'builtin-header',
    footerLogoId: 'builtin-footer',
    faviconLogoId: 'builtin-mark',
  },
  sizes: {
    header: {
      desktopWidth: 242,
      desktopHeight: 52,
      tabletWidth: 205,
      tabletHeight: 44,
      mobileWidth: 170,
      mobileHeight: 37,
      smallMobileWidth: 152,
      smallMobileHeight: 33,
    },
    footer: {
      desktopWidth: 240,
      desktopHeight: 48,
      tabletWidth: 230,
      tabletHeight: 46,
      mobileWidth: 200,
      mobileHeight: 42,
    },
  },
};

function clampBrandSize(value, fallback, min = 20, max = 600) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function normalizeBrandAsset(asset = {}) {
  const id = text(asset.id || asset.mediaId);
  const url = text(asset.url);
  if (!id || !url || (!url.startsWith('/') && !/^https?:\/\//i.test(url))) {
    return null;
  }

  return {
    id,
    mediaId: text(asset.mediaId) || null,
    name: text(asset.name) || 'Logo thương hiệu',
    url,
    altText: text(asset.altText),
    source: asset.source === 'builtin' ? 'builtin' : 'media',
    width: Number.isFinite(Number(asset.width)) ? Number(asset.width) : null,
    height: Number.isFinite(Number(asset.height)) ? Number(asset.height) : null,
  };
}

function normalizeBranding(value = {}) {
  const incomingAssets = Array.isArray(value?.assets) ? value.assets : [];
  const assetMap = new Map();

  for (const asset of [...BUILTIN_BRAND_ASSETS, ...incomingAssets]) {
    const normalized = normalizeBrandAsset(asset);
    if (normalized) assetMap.set(normalized.id, normalized);
  }

  const assets = Array.from(assetMap.values());
  const validIds = new Set(assets.map((asset) => asset.id));
  const assignments = value?.assignments || {};
  const headerSizes = value?.sizes?.header || {};
  const footerSizes = value?.sizes?.footer || {};

  const choose = (candidate, fallback) =>
    validIds.has(text(candidate)) ? text(candidate) : fallback;

  return {
    version: 1,
    siteName: text(value?.siteName) || DEFAULT_BRANDING.siteName,
    tagline: text(value?.tagline) || DEFAULT_BRANDING.tagline,
    assets,
    assignments: {
      markLogoId: choose(assignments.markLogoId, DEFAULT_BRANDING.assignments.markLogoId),
      headerLogoId: choose(assignments.headerLogoId, DEFAULT_BRANDING.assignments.headerLogoId),
      footerLogoId: choose(assignments.footerLogoId, DEFAULT_BRANDING.assignments.footerLogoId),
      faviconLogoId: choose(assignments.faviconLogoId, DEFAULT_BRANDING.assignments.faviconLogoId),
    },
    sizes: {
      header: {
        desktopWidth: clampBrandSize(headerSizes.desktopWidth, 242),
        desktopHeight: clampBrandSize(headerSizes.desktopHeight, 52),
        tabletWidth: clampBrandSize(headerSizes.tabletWidth, 205),
        tabletHeight: clampBrandSize(headerSizes.tabletHeight, 44),
        mobileWidth: clampBrandSize(headerSizes.mobileWidth, 170),
        mobileHeight: clampBrandSize(headerSizes.mobileHeight, 37),
        smallMobileWidth: clampBrandSize(headerSizes.smallMobileWidth, 152),
        smallMobileHeight: clampBrandSize(headerSizes.smallMobileHeight, 33),
      },
      footer: {
        desktopWidth: clampBrandSize(footerSizes.desktopWidth, 240),
        desktopHeight: clampBrandSize(footerSizes.desktopHeight, 48),
        tabletWidth: clampBrandSize(footerSizes.tabletWidth, 230),
        tabletHeight: clampBrandSize(footerSizes.tabletHeight, 46),
        mobileWidth: clampBrandSize(footerSizes.mobileWidth, 200),
        mobileHeight: clampBrandSize(footerSizes.mobileHeight, 42),
      },
    },
  };
}

export async function branding() {
  const item = await SystemSetting.findOne({ settingKey: 'branding' }).lean();
  return normalizeBranding(item?.settingValue || DEFAULT_BRANDING);
}

export async function saveBranding(userId, value = {}) {
  const previous = await SystemSetting.findOne({ settingKey: 'branding' }).lean();
  const normalized = normalizeBranding(value);
  const item = await setSetting(userId, 'branding', normalized, 'json');

  await AdminActivityLog.create({
    adminId: userId,
    action: 'branding.update',
    targetType: 'system_setting',
    targetId: item._id,
    oldData: previous?.settingValue || null,
    newData: normalized,
  });

  return normalized;
}

export async function settings() {
  return SystemSetting.find().lean();
}

export async function setSetting(userId, key, value, valueType = 'string') {
  return SystemSetting.findOneAndUpdate(
    { settingKey: key },
    { settingValue: value, valueType, updatedBy: userId },
    { upsert: true, new: true },
  );
}

export async function listPages() {
  return StaticPage.find().sort({ updatedAt: -1 }).lean();
}

export async function savePage(userId, d, id) {
  let p = id ? await StaticPage.findById(id) : null;
  if (id && !p) throw new ApiError(404, 'Không tìm thấy trang.', 'PAGE_NOT_FOUND');

  if (!p) {
    const slug = d.slug || (await createUniqueSlug(StaticPage, d.title));
    p = new StaticPage({ ...d, slug, updatedBy: userId });
  } else {
    Object.assign(p, d, { updatedBy: userId });
    if (d.title && !d.slug) {
      p.slug = await createUniqueSlug(StaticPage, d.title, { excludeId: p._id });
    }
  }

  p.body = cleanHtml(p.body);
  await p.save();
  return p;
}

export async function listBanners(query = {}) {
  const filter = { deletedAt: null };
  const q = text(query.q);
  const slotKey = text(query.slotKey);

  if (slotKey) filter.slotKey = slotKey;
  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;

  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { title: regex },
      { headline: regex },
      { description: regex },
      { slotKey: regex },
    ];
  }

  return Banner.find(filter)
    .populate('imageMediaId', 'url secureUrl altText width height')
    .populate('createdBy', 'username displayName')
    .populate('updatedBy', 'username displayName')
    .sort({ updatedAt: -1 })
    .lean();
}

export async function saveBanner(userId, data, id) {
  const payload = normalizeAdPayload(data);

  if (id) {
    const item = await Banner.findOne({ _id: id, deletedAt: null });
    if (!item) throw new ApiError(404, 'Không tìm thấy quảng cáo.', 'BANNER_NOT_FOUND');

    const oldData = item.toObject();
    Object.assign(item, payload, { updatedBy: userId });
    await item.save();
    await writeAdAudit(userId, 'advertisement.update', item._id, oldData, item.toObject());
    await item.populate('imageMediaId', 'url secureUrl altText width height');
    return item;
  }

  const item = await Banner.create({
    ...payload,
    createdBy: userId,
    updatedBy: userId,
  });

  await writeAdAudit(userId, 'advertisement.create', item._id, null, item.toObject());
  await item.populate('imageMediaId', 'url secureUrl altText width height');
  return item;
}

export async function toggleBanner(userId, id, isActive) {
  const current = await Banner.findOne({ _id: id, deletedAt: null });
  if (!current) throw new ApiError(404, 'Không tìm thấy quảng cáo.', 'BANNER_NOT_FOUND');

  const previousState = Boolean(current.isActive);
  current.isActive = Boolean(isActive);
  current.updatedBy = userId;
  await current.save();

  await writeAdAudit(
    userId,
    current.isActive ? 'advertisement.enable' : 'advertisement.disable',
    current._id,
    { isActive: previousState },
    { isActive: current.isActive },
  );

  await current.populate('imageMediaId', 'url secureUrl altText width height');
  return current;
}

export async function deleteBanner(userId, id) {
  const item = await Banner.findOne({ _id: id, deletedAt: null });
  if (!item) throw new ApiError(404, 'Không tìm thấy quảng cáo.', 'BANNER_NOT_FOUND');

  const oldData = item.toObject();
  item.isActive = false;
  item.deletedAt = new Date();
  item.updatedBy = userId;
  await item.save();

  await writeAdAudit(userId, 'advertisement.delete', item._id, oldData, {
    isActive: false,
    deletedAt: item.deletedAt,
  });

  return item;
}

export async function auditLogs(q) {
  const { page, limit, skip } = parsePagination(q);
  const [items, total] = await Promise.all([
    AdminActivityLog.find()
      .populate('adminId', 'username displayName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AdminActivityLog.countDocuments(),
  ]);
  return { items, meta: buildPaginationMeta({ page, limit, total }) };
}
