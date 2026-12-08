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

test('NW13 live-source sitemap validates real taxonomy, editorial dates and complete pages',async(t)=>{
  const {createServer}=await import('node:http');
  const {execFile}=await import('node:child_process');
  const {promisify}=await import('node:util');
  const exec=promisify(execFile);
  const outputDir=mkdtempSync(path.join(tmpdir(),'dthl-live-sitemap-'));
  let malformed=false;
  const server=createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    res.setHeader('Content-Type','application/json');
    if(url.pathname==='/api/v1/articles'&&url.searchParams.get('sitemap')==='1'){
      return res.end(JSON.stringify({data:[{slug:'nw13-live',title:'Tin Hòa Lạc',contentType:'article',status:'published',visibility:'public',publishedAt:'2026-11-01T00:00:00Z',editorialUpdatedAt:'2026-11-02T00:00:00Z',updatedAt:'2026-11-03T00:00:00Z'}],meta:{total:1,totalPages:1}}));
    }
    if(url.pathname==='/api/v1/taxonomy/bootstrap')return res.end(JSON.stringify({data:malformed?{}:{areas:[{slug:'hoa-lac',isActive:true},{slug:'thach-that',isActive:true},{slug:'hidden-area',isActive:false}]}}));
    res.statusCode=404;res.end('{}');
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));rmSync(outputDir,{recursive:true,force:true});});
  const env={...process.env,SITEMAP_OUTPUT_DIR:outputDir,SITEMAP_SOURCE_API:'http://127.0.0.1:'+server.address().port+'/api/v1',SITEMAP_SKIP_DYNAMIC_FETCH:'false',SITEMAP_ALLOW_STATIC_ONLY:'false',SEO_SITEMAP_STRICT:'true',SITEMAP_ENABLE_GOOGLE_NEWS:'false',VITE_SITE_URL:'https://dothihoalac.vn'};
  const run=file=>exec(process.execPath,[file],{cwd:clientDir,env,timeout:30000});
  await run('scripts/generate-sitemap.mjs');await run('scripts/verify-sitemap.mjs');
  const xml=readFileSync(path.join(outputDir,'sitemap.xml'),'utf8');
  assert.match(xml,/khu-vuc\/hoa-lac/);assert.match(xml,/khu-vuc\/thach-that/);
  assert.doesNotMatch(xml,/hidden-area|khu-vuc\/ha-bang/);
  const articleXml=readFileSync(path.join(outputDir,'sitemap-news.xml'),'utf8');
  assert.match(articleXml,/2026-11-02T00:00:00/);assert.doesNotMatch(articleXml,/2026-11-03/);
  malformed=true;await run('scripts/generate-sitemap.mjs');
  await assert.rejects(()=>run('scripts/verify-sitemap.mjs'));
});
