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
