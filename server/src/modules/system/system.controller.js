import * as s from './system.service.js';
import { list as listArticles } from '../articles/article.service.js';
import { assertPublicStaticSlug } from '../../utils/newsroomPublicPolicy.js';
import { cleanHtml } from '../../utils/sanitizeHtml.js';
import { sendCreated, sendSuccess } from '../../utils/apiResponse.js';
import * as observability from './observability.service.js';
import { discoveryOverview } from './discoveryOverview.service.js';

export async function homeFeed(req, res) {
  res.set('Cache-Control', 'no-store');
  const [latest, planning] = await Promise.all([listArticles({ limit: 8 }), listArticles({ category: 'quy-hoach', limit: 4 })]);
  // Preserve the response envelope for old clients without querying or returning archived cards.
  return sendSuccess(res, { data: { articles: [...latest.items, ...planning.items], community: [], properties: [], jobs: [] } });
}

export async function page(req, res) {
  assertPublicStaticSlug(req.params.slug);
  const page = await s.page(req.params.slug);
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { data: { ...page, body: cleanHtml(page.body, { newsroomPublic: true, basePath: '/trang/' + req.params.slug }) } });
}

export async function banners(req, res) {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { data: await s.banners(req.query, { newsroomPublic: true }) });
}

export async function bannerImpression(req, res) {
  return sendSuccess(res, {
    data: await s.trackBannerMetric(req.params.id, 'impression', { newsroomPublic: true }),
  });
}

export async function bannerClick(req, res) {
  return sendSuccess(res, {
    data: await s.trackBannerMetric(req.params.id, 'click', { newsroomPublic: true }),
  });
}

export async function branding(req, res) {
  res.set('Cache-Control', 'no-cache, must-revalidate');
  return sendSuccess(res, { data: await s.branding() });
}

export async function updateBranding(req, res) {
  return sendSuccess(res, {
    data: await s.saveBranding(req.user._id, req.body),
    message: 'Đã lưu cấu hình thương hiệu.',
  });
}

export async function settings(req, res) {
  return sendSuccess(res, { data: await s.settings() });
}

export async function updateSetting(req, res) {
  return sendSuccess(res, {
    data: await s.setSetting(req.user._id, req.params.key, req.body.value, req.body.valueType),
    message: 'Đã lưu cấu hình.',
  });
}

export async function pages(req, res) {
  return sendSuccess(res, { data: await s.listPages() });
}

export async function savePage(req, res) {
  return req.params.id
    ? sendSuccess(res, { data: await s.savePage(req.user._id, req.body, req.params.id) })
    : sendCreated(res, await s.savePage(req.user._id, req.body));
}

export async function adminBanners(req, res) {
  return sendSuccess(res, { data: await s.listBanners(req.query) });
}

export async function saveBanner(req, res) {
  return req.params.id
    ? sendSuccess(res, {
        data: await s.saveBanner(req.user._id, req.body, req.params.id),
        message: 'Đã cập nhật quảng cáo.',
      })
    : sendCreated(
        res,
        await s.saveBanner(req.user._id, req.body),
        'Đã tạo quảng cáo.',
      );
}

export async function toggleBanner(req, res) {
  return sendSuccess(res, {
    data: await s.toggleBanner(req.user._id, req.params.id, req.body.isActive),
    message: req.body.isActive ? 'Đã bật quảng cáo.' : 'Đã tắt quảng cáo.',
  });
}

export async function deleteBanner(req, res) {
  return sendSuccess(res, {
    data: await s.deleteBanner(req.user._id, req.params.id),
    message: 'Đã xóa quảng cáo.',
  });
}

export async function logs(req, res) {
  const r = await s.auditLogs(req.query);
  return sendSuccess(res, { data: r.items, meta: r.meta });
}


export async function clientError(req, res) {
  await observability.recordClientError(req.body, req);
  return sendSuccess(res, {
    data: { accepted: true },
  });
}

export async function operationsOverview(req, res) {
  return sendSuccess(res, {
    data: await observability.operationsOverview(
      req.query.hours,
    ),
  });
}

export async function resolveSystemError(req, res) {
  return sendSuccess(res, {
    data: await observability.resolveSystemError(
      req.params.id,
      req.user._id,
    ),
    message: 'Đã đánh dấu cảnh báo là đã xử lý.',
  });
}

export async function discoveryMetrics(req, res) {
  res.set('Cache-Control', 'private, no-store');
  return sendSuccess(res, { data: await discoveryOverview(req.query.days) });
}
