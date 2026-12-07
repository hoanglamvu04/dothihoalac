import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { ARCHIVED_PUBLIC_PREFIXES, SUSPENDED_ACCOUNT_PREFIXES, PUBLIC_STATIC_SLUGS, isArchivedPath } from '../client/src/utils/newsroomScope.mjs';
import { archivedPaths, keptPaths, checkOrigin, validateSitemapText } from './check-newsroom-origin.mjs';

test('Nginx include matches both public and account archive contract', () => {
  const conf = readFileSync(new URL('../deploy/nginx/newsroom-archive.inc',import.meta.url),'utf8');
  const rules = [...conf.matchAll(/if \(\$uri ~\* "([^"]+)"\) \{ return 410; \}/g)].map(row=>new RegExp(row[1],'i'));
  assert.equal(rules.length,2);
  for (const route of [...ARCHIVED_PUBLIC_PREFIXES,...SUSPENDED_ACCOUNT_PREFIXES]) {
    assert.ok(rules.some(rule=>rule.test(route)));
    assert.ok(rules.some(rule=>rule.test(route+'/old')));
  }
  for(const route of archivedPaths) assert.ok(rules.some(rule=>rule.test(decodeURIComponent(new URL(route,'https://example.test').pathname))),route);
  for(const route of keptPaths) assert.ok(!rules.some(rule=>rule.test(new URL(route,'https://example.test').pathname)),route);
  for(const slug of PUBLIC_STATIC_SLUGS) assert.equal(isArchivedPath('/trang/'+slug),false);
});
test('release smoke rejects a soft 404 served with HTTP 200',async()=>{
  const server=createServer((req,res)=>{res.statusCode=200;res.end('SPA index');});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try { await assert.rejects(checkOrigin('http://127.0.0.1:'+server.address().port,{originOnly:true}),/HTTP 200, expected 404\/410/); }
  finally { await new Promise(resolve=>server.close(resolve)); }
});
test('sitemap smoke detects a stale archive split',()=>{
  const xml='<urlset><url><loc>https://dothihoalac.vn/nha-dat/old</loc></url></urlset>';
  assert.throws(()=>validateSitemapText('sitemap-properties.xml',xml,'https://dothihoalac.vn'),/must be empty/);
  assert.throws(()=>validateSitemapText('sitemap-news.xml',xml,'https://dothihoalac.vn'),/invalid sitemap URL/);
  assert.equal(validateSitemapText('sitemap-properties.xml','<urlset></urlset>','https://dothihoalac.vn'),0);
});

test('public sitemap rejects active private routes and noncanonical static aliases',()=>{
  for (const path of ['/gui-tin','/quan-tri','/tai-khoan/da-luu','/dang-nhap','/tim-kiem','/trang/gioi-thieu']) {
    const xml='<urlset><url><loc>https://dothihoalac.vn'+path+'</loc></url></urlset>';
    assert.throws(()=>validateSitemapText('sitemap-pages.xml',xml,'https://dothihoalac.vn'),/unexpected sitemap route/,path);
  }
});
