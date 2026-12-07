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
