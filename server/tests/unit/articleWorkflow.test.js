import test from 'node:test';
import assert from 'node:assert/strict';
import { assertEditorialWorkflow } from '../../src/modules/articles/article.workflow.js';
const editor=['edit_article'],reviewer=['approve_article'],publisher=['publish_article'];
const now=Date.parse('2026-12-08T01:00:00Z');
test('editor may submit draft but not approve, publish, withdraw or hide a published article',()=>{
  assert.doesNotThrow(()=>assertEditorialWorkflow(editor,{status:'draft'},{status:'pending_review'},now));
  for(const status of ['approved','needs_revision','rejected','published','scheduled'])assert.throws(()=>assertEditorialWorkflow(editor,{status:'draft'},{status},now),e=>e.statusCode===403);
  for(const data of [{status:'draft'},{visibility:'private'},{isFeatured:true}])assert.throws(()=>assertEditorialWorkflow(editor,{status:'published',visibility:'public',isFeatured:false},data,now),e=>e.code==='ARTICLE_PUBLISH_FORBIDDEN');
  assert.doesNotThrow(()=>assertEditorialWorkflow(editor,{status:'published',visibility:'public'},{sourceNote:'Corrected source'},now));
  assert.doesNotThrow(()=>assertEditorialWorkflow(reviewer,{status:'pending_review'},{status:'needs_revision'},now));
});
test('only publishers can schedule and date must be in the future',()=>{
  assert.throws(()=>assertEditorialWorkflow(publisher,null,{status:'scheduled',scheduledAt:new Date(now-1)},now),e=>e.code==='ARTICLE_SCHEDULE_FUTURE_REQUIRED');
  assert.doesNotThrow(()=>assertEditorialWorkflow(publisher,null,{status:'scheduled',scheduledAt:new Date(now+1000)},now));
});
