import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { sitemapArticle,sitemapEditorialLastmod,renderGoogleNewsSitemap } from './newsroom-sitemap.mjs';

const SITE_ORIGIN = String(process.env.VITE_SITE_URL || 'https://dothihoalac.vn')
  .trim()
  .replace(/\/+$/, '');
const API_PATH = '/api/v1';
const DEFAULT_PRODUCTION_API = 'https://api.dothihoalac.vn/api/v1';
// Use the loopback API during VPS builds without changing Vite's runtime API.
const SITEMAP_SOURCE_API = String(process.env.SITEMAP_SOURCE_API || '')
  .trim().replace(/\/+$/, '');
const SKIP_DYNAMIC_FETCH =
  String(process.env.SITEMAP_SKIP_DYNAMIC_FETCH || '').toLowerCase() === 'true';

const STATIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/tin-tuc', priority: '0.9', changefreq: 'hourly' },
  { path: '/gioi-thieu', priority: '0.7', changefreq: 'monthly' },
  { path: '/lien-he', priority: '0.6', changefreq: 'monthly' },
  { path: '/dieu-khoan-su-dung', priority: '0.2', changefreq: 'yearly' },
  { path: '/chinh-sach-quyen-rieng-tu', priority: '0.2', changefreq: 'yearly' },
  { path: '/quy-dinh-dang-bai', priority: '0.2', changefreq: 'yearly' },
];

const CORE_AREAS = [
  { slug: 'hoa-lac', name: 'Hòa Lạc' },
  { slug: 'ha-bang', name: 'Hạ Bằng' },
  { slug: 'phu-cat', name: 'Phú Cát' },
  { slug: 'thach-that', name: 'Thạch Thất' },
  { slug: 'tay-phuong', name: 'Tây Phương' },
  { slug: 'yen-xuan', name: 'Yên Xuân' },
];

function normalizeApiBase() {
  if (SKIP_DYNAMIC_FETCH) return '';
  if (SITEMAP_SOURCE_API) return SITEMAP_SOURCE_API;
  const explicitApi = String(process.env.VITE_API_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (explicitApi) return explicitApi;

  const server = String(process.env.VITE_SERVER_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (server) return `${server}${API_PATH}`;

  return SITE_ORIGIN === 'https://dothihoalac.vn'
    ? DEFAULT_PRODUCTION_API
    : '';
}

function xmlEscape(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function absoluteUrl(routePath) {
  const normalized = routePath === '/'
    ? '/'
    : `/${String(routePath || '').replace(/^\/+|\/+$/g, '')}`;
  return `${SITE_ORIGIN}${normalized}`;
}

function safeIso(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function normalizeListPayload(payload) {
  const data = payload?.data;
  if (Array.isArray(data)) return { items: data, meta: payload?.meta || {} };
  if (Array.isArray(data?.items)) {
    return { items: data.items, meta: data.meta || payload?.meta || {} };
  }
  throw new Error('Invalid sitemap API list payload');
}

async function fetchJson(url, attempts = 3) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'DTHL-Sitemap-Generator/3.0',
        },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}

async function fetchPublicItems(apiBase, endpoint) {
  if (!apiBase) return [];

  const items = [];
  const seen = new Set();
  let page = 1;
  let totalPages = 1;

  do {
    const separator = endpoint.includes('?') ? '&' : '?';
    const payload = await fetchJson(
      `${apiBase}${endpoint}${separator}page=${page}&limit=100`,
    );
    const normalized = normalizeListPayload(payload);

    normalized.items.forEach((item) => {
      const slug = String(item?.slug || '').trim();
      if (!slug || seen.has(slug)) return;
      seen.add(slug);
      items.push(item);
    });

    const expected=Number(normalized.meta?.totalPages||normalized.meta?.pages||1);
    if(!Number.isSafeInteger(expected)||expected<1||expected>100)throw new Error('Sitemap pagination exceeds supported limit or is invalid');
    totalPages=expected;
    if(page===totalPages&&Number.isFinite(Number(normalized.meta?.total))&&items.length!==Number(normalized.meta.total))throw new Error('Sitemap pagination incomplete; retry with stable data');
    page += 1;
  } while (page <= totalPages);

  return items;
}

async function fetchAreas(apiBase) {
  if (!apiBase) return CORE_AREAS;

  try {
    const payload = await fetchJson(`${apiBase}/taxonomy/bootstrap`);
    const areas = Array.isArray(payload?.data?.areas)
      ? payload.data.areas
      : Array.isArray(payload?.areas)
        ? payload.areas
        : null;
    if(!areas)throw new Error('Invalid taxonomy areas payload');

    const active = areas.filter(
      (item) => item?.isActive !== false && String(item?.slug || '').trim(),
    );

    const map = new Map();
    for (const item of active) {
      if(!/^[\p{L}\p{N}_-]{1,300}$/u.test(item.slug))throw new Error('Invalid active area slug');
      map.set(item.slug,item);
    }
    return [...map.values()];
  } catch (error) {
    console.warn(`[sitemap] Area fetch failed: ${error.message}`);
    unavailableCollections.push('areas');
    return [];
  }
}

function dynamicEntry(prefix, item, priority = '0.7') {
  return {
    path: `${prefix}/${encodeURIComponent(item.slug)}`,
    priority,
    changefreq: 'weekly',
    lastmod: sitemapEditorialLastmod(item),
  };
}

function renderUrlEntry(entry) {
  const lastmod = safeIso(entry.lastmod);
  return [
    '  <url>',
    `    <loc>${xmlEscape(absoluteUrl(entry.path))}</loc>`,
    ...(lastmod ? [`    <lastmod>${xmlEscape(lastmod)}</lastmod>`] : []),
    `    <changefreq>${entry.changefreq}</changefreq>`,
    `    <priority>${entry.priority}</priority>`,
    '  </url>',
  ].join('\n');
}

function uniqueEntries(entries) {
  const unique = new Map();
  entries.forEach((entry) => unique.set(entry.path, entry));
  return [...unique.values()];
}

function renderUrlSet(entries) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniqueEntries(entries)
    .map(renderUrlEntry)
    .join('\n')}\n</urlset>\n`;
}

const unavailableCollections = [];

async function safeCollection(apiBase, endpoint, label) {
  if (!apiBase) return [];
  try {
    const items = await fetchPublicItems(apiBase, endpoint);
    console.log(`[sitemap] ${label}: ${items.length} URLs from API.`);
    return items;
  } catch (error) {
    console.warn(`[sitemap] ${label} fetch failed: ${error.message}`);
    unavailableCollections.push(label);
    return [];
  }
}

const apiBase = normalizeApiBase();
console.log(`[sitemap] Site: ${SITE_ORIGIN}`);
console.log(`[sitemap] API: ${apiBase || 'disabled'}`);

const [articles, areas] = await Promise.all([
  safeCollection(apiBase, '/articles?sitemap=1', 'news'),
  fetchAreas(apiBase),
]);

const articleRows=articles.filter(sitemapArticle);
if(articleRows.length!==articles.length)unavailableCollections.push('invalid-news-rows');
const googleNewsEnabled=String(process.env.SITEMAP_ENABLE_GOOGLE_NEWS||'').toLowerCase()==='true';
const googleNews=renderGoogleNewsSitemap(articleRows,{origin:SITE_ORIGIN,enabled:googleNewsEnabled});
const sitemapSets = {
  pages: STATIC_ROUTES,
  areas: areas.map((item) => ({
    path: `/khu-vuc/${encodeURIComponent(item.slug)}`,
    priority: CORE_AREAS.some((area) => area.slug === item.slug) ? '0.8' : '0.6',
    changefreq: 'daily',
    lastmod: item.updatedAt || '',
  })),
  news: articleRows.map((item) => dynamicEntry('/tin-tuc', item, '0.8')),
  // Overwrite any previously deployed legacy split sitemap with an empty urlset.
  // Compatibility files are not public content routes and contain no indexed URLs.
  community: [],
  properties: [],
  jobs: [],
};

const allEntries = uniqueEntries(Object.values(sitemapSets).flat());
const currentFile = fileURLToPath(import.meta.url);
// A custom output directory permits atomic refreshes without modifying Git files.
const publicDir = process.env.SITEMAP_OUTPUT_DIR
  ? path.resolve(process.env.SITEMAP_OUTPUT_DIR)
  : path.resolve(path.dirname(currentFile), '..', 'public');
await mkdir(publicDir, { recursive: true });

// sitemap.xml is intentionally a single urlset instead of a sitemap index.
// This is the most compatible form for Google Search Console and avoids
// an additional fetch layer through CDN/hosting rewrites.
await writeFile(
  path.join(publicDir, 'sitemap.xml'),
  renderUrlSet(allEntries),
  'utf8',
);

// Keep split files for diagnostics and future scale, but Search Console only
// needs sitemap.xml.
for (const [group, entries] of Object.entries(sitemapSets)) {
  await writeFile(
    path.join(publicDir, `sitemap-${group}.xml`),
    renderUrlSet(entries),
    'utf8',
  );
}

await writeFile(path.join(publicDir,'sitemap-google-news.xml'),googleNews.xml,'utf8');
const generatedAt = new Date().toISOString();
const counts = Object.fromEntries(
  Object.entries(sitemapSets).map(([group, entries]) => [group, entries.length]),
);
counts.total = allEntries.length;

await writeFile(
  path.join(publicDir, 'sitemap-status.json'),
  `${JSON.stringify({ generatedAt, apiBase, counts, unavailableCollections, dynamicFetchSkipped: SKIP_DYNAMIC_FETCH, googleNewsEnabled, googleNewsCount:googleNews.count }, null, 2)}\n`,
  'utf8',
);

console.log(`[sitemap] Generated single sitemap.xml urlset: ${JSON.stringify(counts)}.`);
