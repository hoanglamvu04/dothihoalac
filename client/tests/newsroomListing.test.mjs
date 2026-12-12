import test from 'node:test';
import assert from 'node:assert/strict';
import {readNewsFilters,newsDateRange,newsFilterSearch,newsListParams,listingSeo,pageLinks} from '../src/utils/newsroomListing.mjs';
test('URL filters preserve only article filters and normalize page/sort',()=>{
  const filters=readNewsFilters('?category=quy-hoach&area=hoa-lac&q=H%C3%B2a+L%E1%BA%A1c&tag=ha-tang&date=2026-12-08&sort=popular&page=3&type=property&minPrice=9');
  assert.equal(filters.page,3);
  assert.deepEqual(newsListParams(filters,'fixed-area'),{page:3,limit:12,category:'quy-hoach',area:'fixed-area',tag:'ha-tang',q:'Hòa Lạc',sort:'popular',publishedFrom:'2026-12-07T17:00:00.000Z',publishedTo:'2026-12-08T16:59:59.999Z'});
  assert.ok(!newsFilterSearch(filters).includes('minPrice'));
  assert.equal(readNewsFilters('?page=-2&sort=bad').page,1);
  assert.equal(readNewsFilters('?page=1e20').page,1);
  assert.equal(newsDateRange('2026-02-30'),null);
});
test('canonical category and pagination are stable; filtered or unknown pages noindex',()=>{
  assert.deepEqual(listingSeo(readNewsFilters('?category=quy-hoach&page=3')),{noindex:false,canonical:'/tin-tuc?category=quy-hoach&page=3'});
  assert.deepEqual(listingSeo(readNewsFilters('?category=quy-hoach&q=test&page=3')),{noindex:true,canonical:'/tin-tuc?category=quy-hoach'});
  assert.deepEqual(listingSeo(readNewsFilters('?category=unknown'),{categoryKnown:false}),{noindex:true,canonical:'/tin-tuc'});
  assert.deepEqual(listingSeo(readNewsFilters('?page=2'),{path:'/khu-vuc/hoa-lac',fixedArea:'hoa-lac'}),{noindex:false,canonical:'/khu-vuc/hoa-lac?page=2'});
  assert.deepEqual(pageLinks(5,10),[1,3,4,5,6,7,10]);
});

test('keyword search defaults to relevance and explicit newest remains stable',()=>{
  assert.equal(newsListParams(readNewsFilters('?q=hoa+lac')).sort,'relevance');
  assert.equal(newsListParams(readNewsFilters('?q=hoa+lac&sort=newest')).sort,'newest');
  assert.equal(readNewsFilters('?sort=newest').sort,'');
  assert.equal(newsListParams(readNewsFilters('')).sort,undefined);
  assert.equal(readNewsFilters('?q=tin+moi+hom+nay').q,'tin moi hom nay');
});
