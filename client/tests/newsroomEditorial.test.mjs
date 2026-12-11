import test from 'node:test';
import assert from 'node:assert/strict';
import { newsroomCategories,newsroomTopics,newsroomNavigation,newsroomNavActive,newsroomArticleRows,allocateNewsroomStories,newsroomPublishedTime,uniqueNewsroomStories,editorialSourceUrl,articleEditorialUpdatedAt,allocateNewsroomRail,newsroomCommuneAreas,newsroomAreaRequest,newsroomAreaNeedsPage,newsroomAreaColumns } from '../src/utils/newsroomEditorial.mjs';
const fixtures=[
  {slug:'ha-tang-giao-thong',name:'Hạ tầng - Giao thông',contentScope:'article',isActive:true},
  {slug:'quy-hoach',name:'Quy hoạch',contentScope:'article',isActive:true},
  {slug:'bat-dong-san-hoa-lac',name:'BĐS Hòa Lạc',contentScope:'article',isActive:true},
  {slug:'kinh-te-doanh-nghiep',name:'Kinh tế - Doanh nghiệp',contentScope:'article',isActive:true},
  {slug:'khoa-hoc-cong-nghe',name:'Khoa học - Công nghệ',contentScope:'article',isActive:true},
  {slug:'viec-lam',name:'Việc làm',contentScope:'job',isActive:true},
  {slug:'anh-video',name:'Ảnh & Video',contentScope:'article',isActive:false},
  {slug:'quy-hoach',name:'Duplicate',contentScope:'all',isActive:true},
  {slug:'chuyen-muc-moi',name:'Chuyên mục mới',contentScope:'article',isActive:true},
];
test('menu orders existing editorial slugs, rejects archived scope and inactive rows',()=>{
  const items=newsroomCategories(fixtures);
  assert.deepEqual(items.map(item=>item.slug),['quy-hoach','ha-tang-giao-thong','kinh-te-doanh-nghiep','bat-dong-san-hoa-lac','khoa-hoc-cong-nghe','chuyen-muc-moi']);
  assert.equal(items[0].name,'Quy hoạch');
  assert.equal(items[3].to,'/tin-tuc?category=bat-dong-san-hoa-lac');
  assert.ok(!items.some(item=>item.slug==='ha-tang'||item.slug==='anh-video'));
  assert.deepEqual(newsroomCategories([]),[]);
});
test('home topic groups resolve only existing categories and keep real links',()=>{
  const groups=newsroomTopics(fixtures);
  assert.deepEqual(groups.map(group=>group.key),['planning','economy','science']);
  assert.deepEqual(groups[0].categories.map(item=>item.slug),['quy-hoach','ha-tang-giao-thong']);
});
test('header and drawer share taxonomy; category and latest never both active',()=>{
  const desktop=newsroomNavigation(fixtures,{compact:true});
  const drawer=newsroomNavigation(fixtures);
  assert.deepEqual(desktop,drawer.slice(0,-2));
  for(const item of desktop.filter(item=>item.slug)) {
    assert.deepEqual(desktop.filter(link=>newsroomNavActive(link,'/tin-tuc','?category='+item.slug)).map(link=>link.key),[item.key]);
  }
  assert.deepEqual(desktop.filter(link=>newsroomNavActive(link,'/tin-tuc')).map(link=>link.key),['news']);
  assert.deepEqual(newsroomNavigation([],{compact:true}).map(item=>item.key),['home','news']);
});

const story=(id,day,extra={})=>({_id:id,slug:'news-'+id,title:'Tin '+id,contentType:'article',publishedAt:'2026-12-'+String(day).padStart(2,'0')+'T00:00:00Z',...extra});
test('homepage prioritizes a recent CMS feature, then newest; never repeats IDs or slugs across sections',()=>{
  const rows=Array.from({length:14},(_,i)=>story(String(i+1),i+1));
  rows[3].isFeatured=true;
  const groups=[{key:'planning',items:[rows[13],rows[8],rows[0],story('different-id',3,{slug:rows[0].slug}),story('topic-1',15)]},{key:'economy',items:[story('topic-1',15),story('topic-2',16)]}];
  const result=allocateNewsroomStories(rows,groups);
  assert.equal(result.lead._id,'4');
  assert.deepEqual(result.secondary.map(item=>item._id),['14','13']);
  assert.deepEqual(result.timeline.map(item=>item._id),['12','11','10']);
  assert.equal(result.sections[0].items.length,3);
  assert.ok(result.sections[0].items.some(item=>item._id==='9'),'the fourth recent item remains eligible for topical news');
  assert.deepEqual(result.sections[1].items.map(item=>item._id),['topic-2']);
  const all=[result.lead,...result.secondary,...result.timeline,...result.sections.flatMap(group=>group.items)];
  assert.equal(new Set(all.map(item=>item._id)).size,all.length);
  assert.equal(new Set(all.map(item=>item.slug)).size,all.length);
});
test('no fake data, empty and malformed articles are omitted',()=>{
  const good=story('a',1);
  assert.deepEqual(newsroomArticleRows({items:[good,story('b',2,{contentType:'property'}),story('c',3,{slug:''}),story('d',4,{title:''})]}),[good]);
  assert.deepEqual(allocateNewsroomStories([]),{lead:null,secondary:[],timeline:[],sections:[]});
  const single=allocateNewsroomStories([good]);
  assert.equal(single.lead,good);
  assert.equal(single.timeline.length,0);
  assert.equal(newsroomPublishedTime({publishedAt:'invalid'}),null);
  const time=newsroomPublishedTime({publishedAt:'2026-12-07T18:30:00Z'});
  assert.match(time.label,/01:30/);
  assert.match(time.label,/08\/12\/2026/);
});

test('reader hides invalid source URLs and avoids treating views as editorial edits',()=>{
  assert.equal(editorialSourceUrl('javascript:alert(1)'),'');
  assert.equal(editorialSourceUrl('https://user:pass@example.org/'),'');
  assert.equal(editorialSourceUrl('https://example.org/source'),'https://example.org/source');
  const item={publishedAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-08T00:00:00Z',article:{updatedAt:'2026-12-01T00:00:00Z'}};
  assert.equal(articleEditorialUpdatedAt(item),null);
  assert.equal(articleEditorialUpdatedAt({...item,body:{updatedAt:'2026-12-02T00:00:00Z'}}),'2026-12-02T00:00:00.000Z');
});
test('reader discovery excludes current and duplicate articles by both identities',()=>{
  const items=[story('a',1),story('b',2,{slug:'news-a'}),story('c',3,{viewCount:0}),story('d',4,{viewCount:5}),story('e',5,{contentType:'property',viewCount:99})];
  assert.deepEqual(uniqueNewsroomStories(items,{excludeIds:['a'],excludeSlugs:['news-a'],positiveViews:true}).map(row=>row._id),['d']);
});

test('popular and latest rails never duplicate the page or each other; zero views are not popular',()=>{
  const a=story('a',1,{viewCount:10}),b=story('b',2,{viewCount:0}),c=story('c',3,{viewCount:8}),d=story('d',4);
  const result=allocateNewsroomRail([a,b,c],[a,b,c,d],{excludeSlugs:['news-a']});
  assert.deepEqual(result.popular.map(row=>row._id),['c']);
  assert.deepEqual(result.latest.map(row=>row._id),['b','d']);
});

import { canonicalEditorialVideo,headingOutline } from '../src/utils/newsroomPresentation.mjs';
test('reader video links and longform outline use safe canonical values',()=>{
  assert.equal(canonicalEditorialVideo('https://youtube.com.evil.test/watch?v=abcdefghijk'),'');
  assert.equal(canonicalEditorialVideo('https://youtu.be/abcdefghijk?si=tracking'),'https://www.youtube.com/watch?v=abcdefghijk');
  assert.deepEqual(headingOutline([{label:'Mở đầu',level:2},{label:' '},{label:'  Tiếp  theo ',level:3}]),[{id:'nr-section-1',label:'Mở đầu',level:2,index:0},{id:'nr-section-3',label:'Tiếp theo',level:3,index:2}]);
});

test('commune order resolves actual active commune taxonomy; missing/inactive/legacy district never guessed',()=>{
  const areas=[{name:'Xã Yên Xuân',slug:'xa-yen-xuan',areaType:'commune'},{name:'Hòa Lạc',slug:'hoa-lac',areaType:'commune'},
    {name:'Thạch Thất',slug:'thach-that',areaType:'district'},{name:'Yên Bài',slug:'yen-bai',isActive:false},
    {name:'Xã Đoài Phương',slug:'doai-phuong-2025',areaType:'commune'}];
  const result=newsroomCommuneAreas(areas);
  assert.deepEqual(result.map(a=>a.name),['Yên Xuân','Hòa Lạc','Yên Bài','Đoài Phương','Thạch Thất','Hạ Bằng','Tây Phương','Kiều Phú','Phú Cát']);
  assert.deepEqual(result.slice(0,5).map(a=>a.slug),['xa-yen-xuan','hoa-lac',null,'doai-phuong-2025',null]);
  assert.equal(result[8].slug,null);
});
test('commune feed starts with twenty articles, then prefetches exactly four per column; stops at total',()=>{
  const snapshot='2026-12-08T00:00:00.000Z';
  assert.deepEqual(newsroomAreaRequest('hoa-lac',0,snapshot),{area:'hoa-lac',page:1,limit:20,publishedTo:snapshot});
  assert.deepEqual(newsroomAreaRequest('hoa-lac',6,snapshot),{area:'hoa-lac',page:6,limit:4,publishedTo:snapshot});
  assert.deepEqual(newsroomAreaRequest('hoa-lac',7,snapshot),{area:'hoa-lac',page:7,limit:4,publishedTo:snapshot});
  assert.equal(newsroomAreaNeedsPage(0,0,5),true);
  assert.equal(newsroomAreaNeedsPage(6,28,5),false);
  assert.equal(newsroomAreaNeedsPage(6,28,6),true);
  assert.equal(newsroomAreaNeedsPage(7,28,7),true);
  assert.equal(newsroomAreaNeedsPage(8,28,9),false);
  assert.deepEqual(newsroomAreaColumns([1,2,3,4,5]),[[1,2,3,4],[5]]);
});

test('commune feeds distinguish same-name legacy geography from newly configured communes',()=>{
  const result=newsroomCommuneAreas([
    {name:'Hòa Lạc',slug:'hoa-lac',areaType:'functional_zone',isActive:true},
    {name:'Xã Hòa Lạc',slug:'xa-hoa-lac',areaType:'commune',isActive:true},
    {name:'Thạch Thất',slug:'thach-that',areaType:'district',isActive:true},
    {name:'Xã Thạch Thất',slug:'xa-thach-that',areaType:'commune',isActive:true},
  ]);
  assert.equal(result[1].slug,'xa-hoa-lac');
  assert.equal(result[4].slug,'xa-thach-that');
});

test('ambiguous active commune or cross-key name/slug never gets selected for a feed',()=>{
  const both=newsroomCommuneAreas([{name:'Yên Xuân',slug:'hoa-lac',areaType:'commune'}]);
  assert.equal(both[0].slug,null);assert.equal(both[1].slug,null);
  const duplicate=newsroomCommuneAreas([{name:'Yên Xuân',slug:'yen-xuan',areaType:'commune'},{name:'Xã Yên Xuân',slug:'xa-yen-xuan',areaType:'commune'}]);
  assert.equal(duplicate[0].slug,null);
});
