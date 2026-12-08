import ApiError from './ApiError.js';

const STATIC_SLUGS = new Set(['gioi-thieu','dieu-khoan-su-dung','chinh-sach-quyen-rieng-tu','quy-dinh-dang-bai']);
const LEGACY_SEARCH_FILTERS = ['propertyType','transactionType','minPrice','maxPrice','minArea','maxArea'];
export function publicNewsSearchQuery(query = {}) {
  if (query.type && !['all','article'].includes(String(query.type))) throw new ApiError(404,'Loại nội dung không còn công khai.','NEWSROOM_ARCHIVED_TYPE');
  if (LEGACY_SEARCH_FILTERS.some(key => query[key] !== undefined && query[key] !== '') || ['price_asc','price_desc'].includes(String(query.sort || ''))) throw new ApiError(422,'Bộ lọc không áp dụng cho tin tức.','NEWSROOM_ARTICLE_FILTER');
  const result = { type:'article' };
  for (const key of ['q','area','days','page','limit','sort','preview']) if (query[key] !== undefined) result[key] = query[key];
  return result;
}
export function assertPublicStaticSlug(slug) {
  if (!STATIC_SLUGS.has(String(slug || ''))) throw new ApiError(404,'Không tìm thấy trang.','PAGE_NOT_FOUND');
}

const ARCHIVED_PREFIXES = [
  '/cong-dong', '/bat-dong-san', '/nha-dat', '/viec-lam', '/thanh-vien', '/dang-bai', '/studio',
  '/tu-van', '/tu-van-kien-truc', '/uoc-tinh-chi-phi-xay-dung', '/tim-homestay', '/dat-villa',
  '/tai-khoan/noi-dung', '/tai-khoan/bai-viet', '/tai-khoan/tin-nha-dat',
  '/tai-khoan/tim-kiem-da-luu', '/tai-khoan/hoat-dong', '/tai-khoan/bao-cao',
  '/quan-tri/cong-dong','/quan-tri/nha-dat','/quan-tri/viec-lam',
];
const under = (path, prefix) => path === prefix || path.startsWith(prefix + '/');
export function isArchivedPath(value) {
  let path;
  try { path = decodeURIComponent(String(value || '')).toLowerCase().replace(/\/+$/, '') || '/'; }
  catch { return true; }
  return ARCHIVED_PREFIXES.some(prefix => under(path, prefix)) || (under(path, '/trang') && !STATIC_SLUGS.has(path.slice('/trang/'.length)));
}
const NEWSROOM_SITE = 'https://dothihoalac.vn';
const NEWSROOM_HOSTS = new Set(['dothihoalac.vn', 'www.dothihoalac.vn', 'dothihoalac.com', 'www.dothihoalac.com']);
export function isArchivedInternalHref(value, basePath = '/') {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const base = new URL(basePath, NEWSROOM_SITE);
    const url = new URL(value.trim(), base);
    if (url.origin !== base.origin && !NEWSROOM_HOSTS.has(url.hostname.toLowerCase())) return false;
    const pathname = decodeURIComponent(url.pathname).replace(/\\/g, '/').replace(/\/{2,}/g, '/');
    return isArchivedPath(new URL(pathname, NEWSROOM_SITE).pathname);
  } catch { return true; }
}

export const NEWSROOM_AD_SLOTS = Object.freeze(['site_below_header', 'site_before_footer', 'news_top', 'article_top', 'search_top']);
export function isNewsroomBanner(item) {
  if (!NEWSROOM_AD_SLOTS.includes(item?.slotKey || item?.position)) return false;
  const value = String(item?.targetUrl || '').trim();
  if (!value) return true;
  try {
    const url = new URL(value, NEWSROOM_SITE);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !isArchivedInternalHref(value);
  } catch { return false; }
}

export function assertNewsroomLead(data) {
  if (!['advertising', 'partnership'].includes(data.leadType) || !['media_space', 'xspace'].includes(data.assignedBrand)) {
    throw new ApiError(404, 'Dịch vụ đã ngừng công khai.', 'NEWSROOM_ARCHIVED_TYPE');
  }
  if (data.sourcePage && !/^\/(?:lien-he|tin-tuc(?:\/[^/]+){0,2})\/?$/.test(data.sourcePage)) {
    throw new ApiError(422, 'Nguồn yêu cầu không hợp lệ.', 'NEWSROOM_CONTACT_SOURCE');
  }
}
