import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARCHIVED_PUBLIC_PREFIXES,ARCHIVED_ADMIN_PREFIXES,SUSPENDED_ACCOUNT_PREFIXES,NEWSROOM_NAV_ITEMS,isArchivedPath,isPublicStaticSlug,newsroomNotificationDestination,newsSearchLocation,isArchivedInternalHref } from '../src/utils/newsroomScope.mjs';
test('legacy roots, deep routes and static slugs are archived',()=>{
  for(const prefix of [...ARCHIVED_PUBLIC_PREFIXES,...ARCHIVED_ADMIN_PREFIXES,...SUSPENDED_ACCOUNT_PREFIXES]){
    assert.ok(isArchivedPath(prefix)); assert.ok(isArchivedPath(prefix+'/slug')); assert.ok(isArchivedPath(prefix.toUpperCase()+'/'));
  }
  for(const path of ['/','/tin-tuc/bat-dong-san','/tin-tuc','/quan-tri/bai-viet','/ho-so-du-an','/gui-tin','/tai-khoan/bao-mat','/khu-vuc/hoa-lac']) assert.equal(isArchivedPath(path),false);
  assert.equal(isArchivedPath('/trang/tim-homestay'),true); assert.equal(isPublicStaticSlug('gioi-thieu'),true);
});
test('navigation and article search omit legacy destinations and filters',()=>{
  for(const item of NEWSROOM_NAV_ITEMS) assert.equal(isArchivedPath(new URL(item.to,'https://dothihoalac.vn').pathname),false);
  const target=newsSearchLocation('?q=hoa+lac&type=property&minPrice=1&area=hoa-lac&sort=popular');
  assert.equal(target.pathname,'/tin-tuc');
  const params=new URLSearchParams(target.search);
  assert.equal(params.get('q'),'hoa lac'); assert.equal(params.get('type'),null); assert.equal(params.get('minPrice'),null); assert.equal(params.get('area'),'hoa-lac');
});
test('notification destination is restricted to news and own notifications',()=>{
  for(const value of ['/cong-dong/x','/%63ong-dong/x','/tai-khoan/tin-nha-dat','//evil.test','https://evil.test/','/quan-tri']) assert.equal(newsroomNotificationDestination(value),'/tai-khoan/thong-bao');
  assert.equal(newsroomNotificationDestination('/tin-tuc/abc#comment-1'),'/tin-tuc/abc#comment-1');
});
test('public router no longer registers archived pages',()=>{
  const app=readFileSync(new URL('../src/app/App.jsx',import.meta.url),'utf8');
  const routes=app.slice(app.indexOf('<Route element={<PublicLayout />}'));
  for(const prefix of ARCHIVED_PUBLIC_PREFIXES) assert.ok(!routes.includes('path="'+prefix.slice(1)+'"')&&!routes.includes('path="'+prefix.slice(1)+'/'),prefix);
  for(const name of ['CommunityPage','CommunityDetailPage','PropertiesPage','PropertyDetailPage','JobsPage','JobDetailPage','PublicProfilePage','LeadPage','CreateHubPage','CommunityStudioPage','PropertyStudioAdapter','JobStudioPage','SearchPage']) assert.doesNotMatch(app,new RegExp("import\\([^\\n]*"+name+"'"));
  assert.match(app,/NewsroomHomePage/); assert.match(app,/NewsroomAreaPage/); assert.match(app,/PublicStaticRoute/);
});
test('new public composition does not call archived feed modules',()=>{
  for(const path of ['../src/pages/public/NewsroomHomePage.jsx','../src/pages/public/NewsroomAreaPage.jsx','../src/components/content/NewsroomContextRail.jsx','../src/components/layout/PublicLayout.jsx','../src/components/layout/PrimaryNavigation.jsx']){
    assert.doesNotMatch(readFileSync(new URL(path,import.meta.url),'utf8'),/\b(?:communityApi|propertyApi|jobApi|systemApi|DeferredCommunityQuickComposer|CommunityAdRails)\b/);
  }
});

test('CMS and ad links suppress archived internal URLs, not external sources or news topics', () => {
  for (const href of ['/nha-dat/abc','https://www.dothihoalac.vn/viec-lam','https://dothihoalac.com/cong-dong','/%63ong-dong/a','//dothihoalac.vn/trang/tim-homestay','../nha-dat/a','/tai-khoan/noi-dung']) assert.equal(isArchivedInternalHref(href, '/tin-tuc/article'), true, href);
  for (const href of ['/tin-tuc?category=bat-dong-san','/tin-tuc/nha-dat','https://maps.dothihoalac.vn/','https://example.org/viec-lam','#nguon','mailto:a@example.org']) assert.equal(isArchivedInternalHref(href, '/tin-tuc/article'), false, href);
});

test('NW12 removes dormant admin page wiring without deleting source',()=>{
  const app=readFileSync(new URL('../src/app/App.jsx',import.meta.url),'utf8');
  for(const prefix of ARCHIVED_ADMIN_PREFIXES){
    assert.ok(isArchivedPath(prefix));
    assert.doesNotMatch(app,new RegExp('path="(?:/quan-tri/)?'+prefix.split('/').at(-1)+'(?:/[^"]*)?"'));
    assert.equal(isArchivedInternalHref(prefix),true);
  }
  assert.match(app,/NewsroomModerationQueuePage/);
  assert.ok(readFileSync(new URL('../src/pages/admin/ModerationQueuePage.jsx',import.meta.url),'utf8').length>0);
});
