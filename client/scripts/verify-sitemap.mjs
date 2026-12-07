import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { isArchivedPath } from '../src/utils/newsroomScope.mjs';

const currentFile = fileURLToPath(import.meta.url);
// A custom output directory permits atomic refreshes without modifying Git files.
const publicDir = process.env.SITEMAP_OUTPUT_DIR
  ? path.resolve(process.env.SITEMAP_OUTPUT_DIR)
  : path.resolve(path.dirname(currentFile), '..', 'public');
const siteOrigin = String(process.env.VITE_SITE_URL || 'https://dothihoalac.vn')
  .trim()
  .replace(/\/+$/, '');
const isCi = String(process.env.CI || '').toLowerCase() === 'true';
const isVercel = String(process.env.VERCEL || '').toLowerCase() === '1';
const allowStaticOnly =
  String(process.env.SITEMAP_ALLOW_STATIC_ONLY || '').toLowerCase() === 'true';
const strict =
  !allowStaticOnly &&
  (String(process.env.SEO_SITEMAP_STRICT || '').toLowerCase() === 'true' ||
    ((isCi || isVercel) && siteOrigin === 'https://dothihoalac.vn'));

const diagnosticFiles = [
  'sitemap-pages.xml',
  'sitemap-areas.xml',
  'sitemap-news.xml',
  'sitemap-community.xml',
  'sitemap-properties.xml',
  'sitemap-jobs.xml',
];

const requiredFiles = [
  'sitemap.xml',
  ...diagnosticFiles,
  'sitemap-status.json',
];

for (const file of requiredFiles) {
  const value = await readFile(path.join(publicDir, file), 'utf8');
  if (!value.trim()) throw new Error(`[seo] ${file} is empty.`);
}

const sitemap = await readFile(path.join(publicDir, 'sitemap.xml'), 'utf8');

if (!sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
  throw new Error('[seo] sitemap.xml must start with a UTF-8 XML declaration.');
}

if (!sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
  throw new Error('[seo] sitemap.xml must be a standard sitemap urlset.');
}

if (sitemap.includes('<sitemapindex')) {
  throw new Error('[seo] sitemap.xml must not be a sitemap index for the Google compatibility build.');
}

const status = JSON.parse(
  await readFile(path.join(publicDir, 'sitemap-status.json'), 'utf8'),
);
const counts = status?.counts || {};

if (Number(counts.pages || 0) < 7) {
  throw new Error(`[seo] Too few static pages in sitemap: ${counts.pages || 0}.`);
}

if (Number(counts.areas || 0) < 6) {
  throw new Error(`[seo] Core area sitemap is incomplete: ${counts.areas || 0}.`);
}

if (Number(counts.total || 0) < Number(counts.pages || 0) + Number(counts.areas || 0)) {
  throw new Error(`[seo] Combined sitemap total is invalid: ${counts.total || 0}.`);
}

if (strict && Number(counts.news || 0) < 1) {
  throw new Error('[seo] Strict sitemap validation failed: news has no dynamic URLs.');
}
for (const key of ['community', 'properties', 'jobs']) {
  if (Number(counts[key] || 0) !== 0) throw new Error(`[seo] Archived sitemap count must be zero: ${key}`);
}

const privatePrefixes = [
  '/quan-tri',
  '/tai-khoan',
  '/studio',
  '/dang-bai',
  '/dang-nhap',
  '/dang-ky',
  '/quen-mat-khau',
  '/dat-lai-mat-khau',
  '/xac-thuc-email',
  '/xac-thuc-so-dien-thoai',
  '/tim-kiem',
  '/gui-tin',
];

for (const file of ['sitemap.xml', ...diagnosticFiles]) {
  const xml = await readFile(path.join(publicDir, file), 'utf8');
  if (!xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
    throw new Error(`[seo] ${file} is not a valid urlset.`);
  }
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)];
  if (['sitemap-community.xml', 'sitemap-properties.xml', 'sitemap-jobs.xml'].includes(file) && locations.length) {
    throw new Error(`[seo] Archived sitemap must contain zero URLs: ${file}`);
  }
  for (const [, location] of locations) {
    const url = new URL(location.replaceAll('&amp;', '&'));
    let route;
    try { route = decodeURIComponent(url.pathname).toLowerCase().replace(/\/+$/, '') || '/'; }
    catch { throw new Error(`[seo] Invalid URL in ${file}: ${location}`); }
    if (url.origin !== new URL(siteOrigin).origin || url.search || url.hash ||
      isArchivedPath(route) || privatePrefixes.some(prefix => route === prefix || route.startsWith(prefix + '/'))) {
      throw new Error(`[seo] Archived/private/noncanonical URL in ${file}: ${location}`);
    }
    const staticRoutes = ['/', '/tin-tuc', '/gioi-thieu', '/lien-he', '/dieu-khoan-su-dung', '/chinh-sach-quyen-rieng-tu', '/quy-dinh-dang-bai'];
    if (!staticRoutes.includes(route) && !/^\/(?:tin-tuc|khu-vuc)\/[^/]+$/.test(route)) {
      throw new Error(`[seo] Unexpected public URL in ${file}: ${location}`);
    }
  }
}

for (const requiredRoute of ['/', '/tin-tuc', '/gioi-thieu', '/lien-he', '/dieu-khoan-su-dung', '/chinh-sach-quyen-rieng-tu', '/quy-dinh-dang-bai']) {
  const expected = `${siteOrigin}${requiredRoute}`;
  if (!sitemap.includes(`<loc>${expected}</loc>`)) {
    throw new Error(`[seo] sitemap.xml is missing required URL: ${expected}`);
  }
}

console.log(
  `[seo] Single sitemap validation passed${strict ? ' (strict)' : ''}: ${JSON.stringify(counts)}.`,
);
