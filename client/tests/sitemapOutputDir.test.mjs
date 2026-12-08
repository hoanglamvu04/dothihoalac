import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('sitemap generation and strict validator can share an isolated staging directory', (t) => {
  const outputDir = mkdtempSync(path.join(tmpdir(), 'dthl-sitemap-test-'));
  t.after(() => rmSync(outputDir, { recursive: true, force: true }));

  const env = {
    ...process.env,
    SITEMAP_OUTPUT_DIR: outputDir,
    SITEMAP_SKIP_DYNAMIC_FETCH: 'true',
    SITEMAP_ALLOW_STATIC_ONLY: 'true',
    SEO_SITEMAP_STRICT: 'false',
    VITE_SITE_URL: 'https://dothihoalac.vn',
  };

  const generate = spawnSync(process.execPath, ['scripts/generate-sitemap.mjs'], {
    cwd: clientDir,
    env,
    timeout: 20000,
    encoding: 'utf8',
  });

  assert.equal(generate.status, 0, generate.stderr || generate.stdout);

  const verify = spawnSync(process.execPath, ['scripts/verify-sitemap.mjs'], {
    cwd: clientDir,
    env,
    timeout: 20000,
    encoding: 'utf8',
  });

  assert.equal(verify.status, 0, verify.stderr || verify.stdout);

  const xml = readFileSync(path.join(outputDir, 'sitemap.xml'), 'utf8');
  const metadata = JSON.parse(readFileSync(path.join(outputDir, 'sitemap-status.json'), 'utf8'));

  assert.ok(xml.includes('<urlset'));
  assert.ok(xml.includes('<loc>https://dothihoalac.vn/</loc>'));
  assert.ok(metadata.dynamicFetchSkipped);
  assert.equal(metadata.counts.news, 0);
  assert.equal(metadata.googleNewsCount,0);
  assert.doesNotMatch(readFileSync(path.join(outputDir,'sitemap-google-news.xml'),'utf8'),/<loc>/);
  assert.ok(metadata.counts.areas >= 6);
  assert.equal(metadata.counts.pages, 7);
  for (const group of ['community', 'properties', 'jobs']) {
    assert.equal(metadata.counts[group], 0);
    assert.doesNotMatch(readFileSync(path.join(outputDir, `sitemap-${group}.xml`), 'utf8'), /<loc>/);
  }
  assert.doesNotMatch(xml, /\/(?:cong-dong|bat-dong-san|viec-lam|gui-tin|tim-homestay|dat-villa|tu-van)(?:<|\/)/);

  // Even if the combined sitemap is clean, fail closed on a stale split.
  const archivedFile = path.join(outputDir, 'sitemap-properties.xml');
  const empty = readFileSync(archivedFile, 'utf8');
  writeFileSync(archivedFile, empty.replace('</urlset>', '<url><loc>https://dothihoalac.vn/bat-dong-san/old</loc></url></urlset>'));
  const stale = spawnSync(process.execPath, ['scripts/verify-sitemap.mjs'], {
    cwd: clientDir, env, timeout: 20000, encoding: 'utf8',
  });
  assert.notEqual(stale.status, 0);
  assert.match(stale.stderr, /Archived sitemap must contain zero URLs/);

});

import {sitemapArticle,sitemapEditorialLastmod,renderGoogleNewsSitemap} from '../scripts/newsroom-sitemap.mjs';
test('sitemap uses editorial dates, not interactions; Google News opt-in, public recent articles only',()=>{
  const now=Date.parse('2026-12-08T08:00:00Z');
  const row={contentType:'article',status:'published',visibility:'public',slug:'a',title:'A & B',publishedAt:'2026-12-07T08:00:00Z',updatedAt:'2026-12-08T08:00:00Z'};
  assert.equal(sitemapEditorialLastmod(row,now),'2026-12-07T08:00:00.000Z');
  assert.equal(sitemapArticle({...row,status:'draft'}),false);
  assert.equal(sitemapArticle({...row,slug:'../viec-lam'}),false);
  const opts={origin:'https://dothihoalac.vn',now};
  assert.equal(renderGoogleNewsSitemap([row],opts).count,0);
  const result=renderGoogleNewsSitemap([row,{...row,slug:'old',publishedAt:'2026-12-01'},{...row,slug:'sponsor',isSponsored:true},{...row,slug:'private',visibility:'private'}],{...opts,enabled:true});
  assert.equal(result.count,1);assert.match(result.xml,/A &amp; B/);assert.doesNotMatch(result.xml,/\/old|\/private|\/sponsor/);
});
