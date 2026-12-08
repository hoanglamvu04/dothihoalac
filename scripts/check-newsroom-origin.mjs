import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { ARCHIVED_PUBLIC_PREFIXES, SUSPENDED_ACCOUNT_PREFIXES, ARCHIVED_ADMIN_PREFIXES, PUBLIC_STATIC_SLUGS, isArchivedPath } from '../client/src/utils/newsroomScope.mjs';

export const archivedPaths = [
  ...[...ARCHIVED_PUBLIC_PREFIXES, ...SUSPENDED_ACCOUNT_PREFIXES, ...ARCHIVED_ADMIN_PREFIXES].flatMap(path => [path, path + '/', path + '/newsroom-ci-test']),
  '/CONG-DONG/old', '/%63ong-dong/old', '/nha-dat%2Fold', '/trang', '/trang/', '/trang/tim-homestay', '/trang/gioi-thieu/old',
];
export const keptPaths = ['/', '/tin-tuc', '/tin-tuc?category=bat-dong-san', '/tin-tuc/nha-dat', '/tin-tuc/id/slug', '/quy-hoach', '/tim-kiem', '/gioi-thieu', '/lien-he', '/dieu-khoan-su-dung', '/chinh-sach-quyen-rieng-tu', '/quy-dinh-dang-bai', '/khu-vuc/hoa-lac', '/ho-so-du-an', '/gui-tin', '/dang-nhap', '/tai-khoan/da-luu', '/quan-tri', ...PUBLIC_STATIC_SLUGS.map(slug => '/trang/' + slug)];
const apiArchived = ['/community','/properties','/jobs','/projects','/drafts','/follows','/users/newsroom-ci-test','/users/me/listings','/users/me/activity','/users/me/reports','/system/pages/tim-homestay','/search?type=property'];
const sitemapPublicPages = ['/', '/tin-tuc', '/gioi-thieu','/lien-he','/dieu-khoan-su-dung','/chinh-sach-quyen-rieng-tu','/quy-dinh-dang-bai'];
const sitemapFiles = ['sitemap.xml','sitemap-pages.xml','sitemap-areas.xml','sitemap-news.xml','sitemap-community.xml','sitemap-properties.xml','sitemap-jobs.xml'];
export function validateSitemapText(file, xml, canonicalOrigin) {
  assert.match(xml, /<urlset\b/, file + ' not a URL set');
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1].replaceAll('&amp;', '&')));
  if (['sitemap-community.xml','sitemap-properties.xml','sitemap-jobs.xml'].includes(file)) assert.equal(locations.length, 0, file + ' must be empty');
  if (file === 'sitemap-news.xml') assert.ok(locations.length > 0, 'news sitemap is empty');
  for (const url of locations) {
    assert.equal(url.origin, canonicalOrigin, 'unexpected canonical origin');
    assert.ok(!url.search && !url.hash && !isArchivedPath(url.pathname), 'invalid sitemap URL: ' + url.pathname);
    assert.ok(sitemapPublicPages.includes(url.pathname) || /^\/(?:tin-tuc|khu-vuc)\/[^/]+$/.test(url.pathname), 'unexpected sitemap route: ' + url.pathname);
  }
  if (file === 'sitemap.xml') {
    for (const route of sitemapPublicPages) assert.ok(locations.some(url=>url.pathname===route), 'missing ' + route);
  }
  return locations.length;
}

export async function checkOrigin(site, { originOnly = false, canonicalOrigin = new URL(site).origin, apiBase = new URL('/api/v1/', site).href } = {}) {
  const origin = new URL(site);
  if (!['https:', 'http:'].includes(origin.protocol) || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Expected a bare HTTP(S) origin');
  const errors = [];
  async function check(path, allowed, base = origin, verify = null, method = 'GET') {
    try {
      const url = new URL(path, base);
      const response = await fetch(url, { method, redirect: 'manual', cache: 'no-store', headers: { 'Cache-Control':'no-cache' }, signal: AbortSignal.timeout(12000) });
      if (!allowed.includes(response.status)) {
        await response.body?.cancel();
        throw new Error('HTTP ' + response.status + ', expected ' + allowed.join('/'));
      }
      if (verify) await verify(response);
      else await response.body?.cancel();
    } catch (error) {
      errors.push(method + ' ' + path + ': ' + error.message);
    }
  }
  // Limit concurrency to avoid stressing a real VPS or hitting API rate limits.
  const tasks = [];
  for (const path of archivedPaths) tasks.push(()=>check(path,[404,410]));
  for (const path of originOnly ? keptPaths : keptPaths.filter(path=>!path.includes('/id/slug') && path !== '/tin-tuc/nha-dat')) tasks.push(()=>check(path,[200]));
  tasks.push(()=>check('/cong-dong',[404,410],origin,null,'HEAD'));
  if (!originOnly) {
    const api = new URL(apiBase.endsWith('/') ? apiBase : apiBase+'/');
    for (const path of apiArchived) tasks.push(()=>check(path.slice(1),[404,410],api));
    tasks.push(()=>check('articles?limit=1',[200],api,async response=>{
      const payload = await response.json();
      assert.ok(Array.isArray(payload.data) && payload.data.length && payload.data.every(item=>item.contentType==='article'),'expected real published article');
    }));
    for (const file of sitemapFiles) tasks.push(()=>check('/'+file,[200],origin,async response=>{
      validateSitemapText(file,await response.text(),canonicalOrigin);
    }));
  }
  for (let i=0;i<tasks.length;i+=5) await Promise.all(tasks.slice(i,i+5).map(task=>task()));
  if (errors.length) throw new Error(errors.join('\n'));
  return { checked:tasks.length, origin:origin.origin };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [site, ...args] = process.argv.slice(2);
  if (!site) { console.error('Usage: node scripts/check-newsroom-origin.mjs https://staging.example [--origin-only] [--canonical=https://dothihoalac.vn] [--api=https://api.example/api/v1/]'); process.exitCode=2; }
  else {
    try {
      const canonical = args.find(arg=>arg.startsWith('--canonical='))?.slice(12);
      const apiBase = args.find(arg=>arg.startsWith('--api='))?.slice(6);
      const result = await checkOrigin(site, { originOnly: args.includes('--origin-only'), ...(canonical ? {canonicalOrigin:canonical}:{}), ...(apiBase?{apiBase}:{}) });
      console.log('[newsroom] PASS ' + JSON.stringify(result));
    } catch (error) { console.error('[newsroom] FAIL\n'+error.message); process.exitCode=1; }
  }
}
