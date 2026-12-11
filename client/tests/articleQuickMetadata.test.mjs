import test from 'node:test';
import assert from 'node:assert/strict';
import {parseArticleQuickMetadata,articleCommuneMembership} from '../src/utils/articleQuickMetadata.mjs';
const taxonomy={categories:[{_id:'c1',slug:'doi-song',name:'Đời sống',contentScope:'article'}],areas:[{_id:'a1',slug:'hoa-lac-old',name:'Hòa Lạc',areaType:'district'},{_id:'a2',slug:'xa-hoa-lac',name:'Xã Hòa Lạc',areaType:'commune'}],tags:[{_id:'t1',slug:'dan-sinh',name:'Dân sinh'}]};
test('quick metadata resolves real taxonomy and prefers exact commune identity over legacy area names',()=>{
 assert.deepEqual(parseArticleQuickMetadata('{"articleType":"news","category":"Đời sống","area":"Hòa Lạc","tags":["dan-sinh","Dân sinh"],"visibility":"public","allowComments":false}',taxonomy),{articleType:'news',primaryCategoryId:'c1',primaryAreaId:'a2',tagIds:['t1'],visibility:'public',allowComments:false});
 assert.equal(articleCommuneMembership('a1',taxonomy.areas).commune,undefined);
 assert.equal(articleCommuneMembership('a2',taxonomy.areas).commune.name,'Hòa Lạc');
 assert.equal(parseArticleQuickMetadata('{"area":"hoa-lac-old"}',taxonomy).primaryAreaId,'a1');
});
test('invalid, ambiguous, status and content fields are rejected; absent fields stay untouched',()=>{
 for(const text of ['[]','{}','not json','{"status":"published"}','{"bodyHtml":"x"}','{"rightsConfirmed":true}','{"allowComments":"false"}','{"category":"unknown"}','{"area":"Yên Bài"}','{"__proto__":{}}'])assert.throws(()=>parseArticleQuickMetadata(text,taxonomy));
 assert.deepEqual(parseArticleQuickMetadata('{"sourceNote":"  Nguồn  "}',taxonomy),{sourceNote:'Nguồn'});
 assert.throws(()=>parseArticleQuickMetadata('{"area":"Hòa Lạc"}',{...taxonomy,areas:[...taxonomy.areas,{_id:'a3',slug:'hoa-lac',name:'Hòa Lạc',areaType:'commune'}]}));
});
