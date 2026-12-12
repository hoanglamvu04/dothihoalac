import test from 'node:test';
import assert from 'node:assert/strict';
import {planArticleSearch,articleKeywordClauses,articleRelevanceExpression} from '../../src/modules/articles/articleSearch.js';
const now=new Date('2026-12-12T11:04:00Z');
test('Vietnam time: today, yesterday, week and seven calendar days',()=>{
  const today=planArticleSearch('Tin mới hôm nay',now);
  assert.equal(today.terms.length,0);
  assert.equal(today.range.from.toISOString(),'2026-12-11T17:00:00.000Z');
  assert.equal(today.range.to.toISOString(),now.toISOString());
  const yesterday=planArticleSearch('quy hoach hom qua',now);
  assert.equal(yesterday.range.from.toISOString(),'2026-12-10T17:00:00.000Z');
  assert.equal(yesterday.range.to.toISOString(),'2026-12-11T16:59:59.999Z');
  assert.equal(yesterday.terms.length,1);
  assert.equal(planArticleSearch('tuan nay',now).range.from.toISOString(),'2026-12-06T17:00:00.000Z');
  assert.equal(planArticleSearch('7 ngay qua',now).range.from.toISOString(),'2026-12-05T17:00:00.000Z');
  assert.equal(planArticleSearch('tin moi nhat',now).terms.length,0);
});
test('accent tolerant, bounded multi-term matching, aliases and title relevance expression',()=>{
  const p=planArticleSearch('quy hoach hoa lac');
  assert.equal(p.terms.length,3);
  assert.ok(p.phrase.test('Quy hoạch Hòa Lạc'));
  assert.ok(p.terms.every(term=>term.test('Hòa Lạc: phê duyệt quy hoạch')));
  assert.equal(articleKeywordClauses(p).length,3);
  assert.equal(articleRelevanceExpression(p).$add.length,12);
  assert.ok(planArticleSearch('bds').terms[0].test('Bất động sản'));
  assert.ok(planArticleSearch('nhà đất').terms[0].test('BĐS'));
  assert.ok(planArticleSearch('QL21').terms[0].test('Quốc lộ 21'));
  assert.ok(planArticleSearch('ubnd').terms[0].test('Ủy ban nhân dân'));
  assert.ok(!planArticleSearch('an').terms[0].test('bàn'));
  assert.ok(planArticleSearch('hoa lac').phrase.test('Hòa-Lạc'));
});
test('invalid punctuation and excessive query length cannot become unfiltered requests',()=>{
  for(const q of ['.*','[]','a'.repeat(201),Array(17).fill('x').join(' ')])assert.equal(planArticleSearch(q).invalid,true,q);
  assert.equal(planArticleSearch('').invalid,false);
  assert.ok(planArticleSearch('tin học').terms.length>0);
});
