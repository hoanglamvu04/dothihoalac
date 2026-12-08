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
  'sitemap-google-news.xml',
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

if (status.dynamicFetchSkipped && Number(counts.areas || 0) < 6) {
  throw new Error(`[seo] Core area sitemap is incomplete: ${counts.areas || 0}.`);
}

if (Number(counts.total || 0) < Number(counts.pages || 0) + Number(counts.areas || 0)) {
  throw new Error(`[seo] Combined sitemap total is invalid: ${counts.total || 0}.`);
}

if(strict&&(status.dynamicFetchSkipped||(status.unavailableCollections||[]).length))throw new Error('[seo] Incomplete live sitemap source');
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

const byFile=new Map();
for (const file of ['sitemap.xml', ...diagnosticFiles]) {
  const xml = await readFile(path.join(publicDir, file), 'utf8');
  if (!xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
    throw new Error(`[seo] ${file} is not a valid urlset.`);
  }
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)];
  if (['sitemap-community.xml', 'sitemap-properties.xml', 'sitemap-jobs.xml'].includes(file) && locations.length) {
    throw new Error(`[seo] Archived sitemap must contain zero URLs: ${file}`);
  }
  const seen=new Set();
  for (const [, location] of locations) {
    const url = new URL(location.replaceAll('&amp;', '&'));
    let route;
    try { route = decodeURIComponent(url.pathname).toLowerCase().replace(/\/+$/, '') || '/'; }
    catch { throw new Error(`[seo] Invalid URL in ${file}: ${location}`); }
    if (url.origin !== new URL(siteOrigin).origin || url.search || url.hash ||
      isArchivedPath(route) || privatePrefixes.some(prefix => route === prefix || route.startsWith(prefix + '/'))) {
      throw new Error(`[seo] Archived/private/noncanonical URL in ${file}: ${location}`);
    }
    if(seen.has(url.href))throw new Error(`[seo] Duplicate sitemap URL: ${location}`);
    seen.add(url.href);
    const staticRoutes = ['/', '/tin-tuc', '/gioi-thieu', '/lien-he', '/dieu-khoan-su-dung', '/chinh-sach-quyen-rieng-tu', '/quy-dinh-dang-bai'];
    if (!staticRoutes.includes(route) && !/^\/(?:tin-tuc|khu-vuc)\/[^/]+$/.test(route)) {
      throw new Error(`[seo] Unexpected public URL in ${file}: ${location}`);
    }
    if(file==='sitemap-news.xml'&&!/^\/tin-tuc\/[^/]+$/.test(route))throw new Error('[seo] Nonarticle in news sitemap');
    if(file==='sitemap-areas.xml'&&!/^\/khu-vuc\/[^/]+$/.test(route))throw new Error('[seo] Nonarea in area sitemap');
    if(file==='sitemap-pages.xml'&&!staticRoutes.includes(route))throw new Error('[seo] Nonstatic in pages sitemap');
  }
  byFile.set(file,seen);
  const key=file==='sitemap.xml'?'total':file.slice(8,-4);
  if(seen.size!==Number(counts[key]))throw new Error(`[seo] URL count mismatch: ${file}`);
}
const union=new Set(diagnosticFiles.flatMap(file=>[...byFile.get(file)]));
if(union.size!==byFile.get('sitemap.xml').size||[...union].some(url=>!byFile.get('sitemap.xml').has(url)))throw new Error('[seo] Combined and split sitemap mismatch');
const googleNews=await readFile(path.join(publicDir,'sitemap-google-news.xml'),'utf8');
const recent=[...googleNews.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1].replaceAll('&amp;','&'));
if(!googleNews.includes('xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"')||recent.length!==Number(status.googleNewsCount)||recent.length>1000||(!status.googleNewsEnabled&&recent.length)||new Set(recent).size!==recent.length||recent.some(url=>!byFile.get('sitemap-news.xml').has(url)))throw new Error('[seo] Invalid optional Google News sitemap');
const publicationDates=[...googleNews.matchAll(/<news:publication_date>([^<]+)<\/news:publication_date>/g)].map(match=>Date.parse(match[1]));
const generatedAt=Date.parse(status.generatedAt);
if(publicationDates.length!==recent.length||publicationDates.some(date=>!Number.isFinite(date)||date>generatedAt||date<generatedAt-48*3600000-10000))throw new Error('[seo] Invalid Google News publication dates');

for (const requiredRoute of ['/', '/tin-tuc', '/gioi-thieu', '/lien-he', '/dieu-khoan-su-dung', '/chinh-sach-quyen-rieng-tu', '/quy-dinh-dang-bai']) {
  const expected = `${siteOrigin}${requiredRoute}`;
  if (!sitemap.includes(`<loc>${expected}</loc>`)) {
    throw new Error(`[seo] sitemap.xml is missing required URL: ${expected}`);
  }
}

console.log(
  `[seo] Single sitemap validation passed${strict ? ' (strict)' : ''}: ${JSON.stringify(counts)}.`,
);
