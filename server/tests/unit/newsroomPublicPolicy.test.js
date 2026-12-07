import test from 'node:test';
import assert from 'node:assert/strict';
import { publicNewsSearchQuery, assertPublicStaticSlug } from '../../src/utils/newsroomPublicPolicy.js';

test('public discovery is article-only without weakening filters', () => {
  assert.deepEqual(publicNewsSearchQuery({q:'Hòa Lạc',type:'all',limit:10,preview:'saved-search',unknown:'ignored'}),{q:'Hòa Lạc',type:'article',limit:10,preview:'saved-search'});
  for (const type of ['community','property','job','user','area']) assert.throws(()=>publicNewsSearchQuery({type}),error=>error.statusCode===404);
  for (const query of [{minPrice:1},{propertyType:'land'},{sort:'price_asc'}]) assert.throws(()=>publicNewsSearchQuery(query),error=>error.statusCode===422);
});
test('only newsroom static pages remain accessible',()=>{
  assert.doesNotThrow(()=>assertPublicStaticSlug('gioi-thieu'));
  assert.throws(()=>assertPublicStaticSlug('tim-homestay'),error=>error.statusCode===404);
});


import { isArchivedInternalHref, isNewsroomBanner } from '../../src/utils/newsroomPublicPolicy.js';
import { cleanHtml } from '../../src/utils/sanitizeHtml.js';
test('public HTML preserves source text and external links but strips archived hrefs', () => {
  const source = '<p><a href="../nha-dat/x">Nhà đất</a> <a href="/tin-tuc?category=bat-dong-san">Tin thị trường</a> <a href="https://example.org/viec-lam">Nguồn</a></p>';
  assert.match(cleanHtml(source), /href="\.\.\/nha-dat\/x"/);
  const publicHtml = cleanHtml(source, { newsroomPublic: true, basePath: '/tin-tuc/article' });
  assert.doesNotMatch(publicHtml, /href="\.\.\/nha-dat/);
  assert.match(publicHtml, /Nhà đất/);
  assert.match(publicHtml, /href="\/tin-tuc\?category=bat-dong-san"/);
  assert.match(publicHtml, /href="https:\/\/example\.org\/viec-lam"/);
  for (const link of ['/%63ong-dong/x','https://www.dothihoalac.vn/viec-lam','https://dothihoalac.com/nha-dat','/trang/tim-homestay']) assert.equal(isArchivedInternalHref(link),true);
});
test('public banners cannot link archived services',()=>{
  assert.equal(isNewsroomBanner({slotKey:'community_left_primary',targetUrl:'/tin-tuc'}),false);
  assert.equal(isNewsroomBanner({slotKey:'news_top',targetUrl:'/cong-dong'}),false);
  assert.equal(isNewsroomBanner({slotKey:'news_top',targetUrl:'javascript:alert(1)'}),false);
  assert.equal(isNewsroomBanner({slotKey:'news_top',targetUrl:'/tin-tuc?category=bat-dong-san'}),true);
});

import { assertNewsroomLead } from '../../src/utils/newsroomPublicPolicy.js';
test('public contact cannot reactivate archived service lead types',()=>{
  assert.doesNotThrow(()=>assertNewsroomLead({leadType:'partnership',assignedBrand:'media_space',sourcePage:'/lien-he'}));
  assert.throws(()=>assertNewsroomLead({leadType:'construction',assignedBrand:'kientruchoalac'}),error=>error.statusCode===404);
  assert.throws(()=>assertNewsroomLead({leadType:'partnership',assignedBrand:'media_space',sourcePage:'/nha-dat'}),error=>error.statusCode===422);
});
