import test from 'node:test';
import assert from 'node:assert/strict';
import { newsroomCategories,newsroomTopics,newsroomNavigation,newsroomNavActive } from '../src/utils/newsroomEditorial.mjs';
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
