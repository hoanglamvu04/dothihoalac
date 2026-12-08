import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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


// Run the actual deployment shell in an isolated fake checkout. npm and curl
// are stubbed; the real sitemap generator and validator still execute.
for (const failBuild of [false, true]) {
  test('frontend deploy leaves source sitemap untouched (' + (failBuild ? 'build failure' : 'success') + ')', (t) => {
    const fixture=mkdtempSync(path.join(tmpdir(),'dthl-deploy-sitemap-'));
    t.after(()=>rmSync(fixture,{recursive:true,force:true}));
    const bin=path.join(fixture,'bin');
    mkdirSync(bin);
    mkdirSync(path.join(fixture,'public'));
    mkdirSync(path.join(fixture,'dist'));
    // The post-build validator imports newsroomScope from src.
    cpSync(path.join(clientDir,'scripts'),path.join(fixture,'scripts'),{recursive:true});
    cpSync(path.join(clientDir,'src','utils'),path.join(fixture,'src','utils'),{recursive:true});
    writeFileSync(path.join(fixture,'package.json'),'{"type":"module"}');
    cpSync(path.join(clientDir,'deploy.sh'),path.join(fixture,'deploy.sh'));
    const stale='old source sitemap';
    writeFileSync(path.join(fixture,'public','sitemap.xml'),stale);
    writeFileSync(path.join(fixture,'public','sitemap-properties.xml'),'old legacy split');
    writeFileSync(path.join(fixture,'public','robots.txt'),'User-agent: *');
    writeFileSync(path.join(fixture,'dist','index.html'),'previous release');
    writeFileSync(path.join(fixture,'dist','sitemap.xml'),'previous live sitemap');
    const npmStub=[
      '#!/usr/bin/env bash','set -euo pipefail',
      'if [[ "$1" == ci ]]; then exit 0; fi',
      '[[ "$1" == run && "$2" == build && "$3" == -- && "$4" == --outDir ]]',
      '[[ -n "$SITEMAP_OUTPUT_DIR" && "$SITEMAP_OUTPUT_DIR" != "$PWD/public" ]]',
      '"$DTHL_TEST_NODE" scripts/generate-sitemap.mjs',
      '"$DTHL_TEST_NODE" scripts/verify-sitemap.mjs',
      'if [[ "$DTHL_TEST_FAIL_BUILD" == 1 ]]; then exit 23; fi',
      'mkdir -p "$5"','cp -R public/. "$5/"',
      'printf "new release" > "$5/index.html"',''
    ].join('\n');
    writeFileSync(path.join(bin,'npm'),npmStub,{mode:0o755});
    writeFileSync(path.join(bin,'curl'),'#!/bin/sh\nexit 0\n',{mode:0o755});
    const result=spawnSync('bash',['deploy.sh'],{
      cwd:fixture,encoding:'utf8',timeout:45000,
      env:{...process.env,PATH:bin+path.delimiter+process.env.PATH,DTHL_TEST_NODE:process.execPath,
        DTHL_TEST_FAIL_BUILD:failBuild?'1':'0',SITEMAP_SKIP_DYNAMIC_FETCH:'true',
        SITEMAP_ALLOW_STATIC_ONLY:'true',SEO_SITEMAP_STRICT:'false',
        SITEMAP_ENABLE_GOOGLE_NEWS:'false',VITE_SITE_URL:'https://dothihoalac.vn'}
    });
    assert.equal(readFileSync(path.join(fixture,'public','sitemap.xml'),'utf8'),stale);
    assert.equal(readFileSync(path.join(fixture,'public','sitemap-properties.xml'),'utf8'),'old legacy split');
    assert.deepEqual(readdirSync(path.join(fixture,'public')).sort(),['robots.txt','sitemap-properties.xml','sitemap.xml']);
    assert.ok(!readdirSync(fixture).some(name=>name.startsWith('.sitemap.next.')||name.startsWith('.dist.next.')),'temporary directories removed');
    if(failBuild){
      assert.notEqual(result.status,0);
      assert.equal(readFileSync(path.join(fixture,'dist','index.html'),'utf8'),'previous release');
      assert.equal(readFileSync(path.join(fixture,'dist','sitemap.xml'),'utf8'),'previous live sitemap');
    }else{
      assert.equal(result.status,0,result.stderr||result.stdout);
      assert.equal(readFileSync(path.join(fixture,'dist','index.html'),'utf8'),'new release');
      assert.match(readFileSync(path.join(fixture,'dist','sitemap.xml'),'utf8'),/<urlset/);
      assert.doesNotMatch(readFileSync(path.join(fixture,'dist','sitemap-properties.xml'),'utf8'),/<loc>/);
      assert.equal(readFileSync(path.join(fixture,'dist','robots.txt'),'utf8'),'User-agent: *');
      assert.ok(JSON.parse(readFileSync(path.join(fixture,'dist','sitemap-status.json'),'utf8')).counts.pages>=7);
    }
  });
}
