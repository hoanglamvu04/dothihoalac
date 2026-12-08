import test from 'node:test';
import assert from 'node:assert/strict';
import {editorialPermissions,editorialStatusAllowed,vietnamScheduleInput,vietnamScheduleIso} from '../src/utils/newsroomWorkflow.mjs';
test('workflow UI respects role-specific status transitions without granting publish',()=>{
  const editor=editorialPermissions({permissions:['edit_article']});
  assert.equal(editor.metadata,true);assert.equal(editor.publish,false);
  assert.equal(editorialStatusAllowed('pending_review','draft',editor),true);
  assert.equal(editorialStatusAllowed('approved','draft',editor),false);
  assert.equal(editorialStatusAllowed('draft','published',editor),false);
  const reviewer=editorialPermissions({permissions:['approve_article']});
  assert.equal(editorialStatusAllowed('needs_revision','pending_review',reviewer),true);
  assert.equal(editorialStatusAllowed('scheduled','approved',reviewer),false);
  assert.equal(editorialPermissions({permissions:['manage_system']}).publish,true);
});
test('schedule time always uses UTC+07 independent of browser timezone',()=>{
  assert.equal(vietnamScheduleInput('2026-12-08T02:30:00.000Z'),'2026-12-08T09:30');
  assert.equal(vietnamScheduleIso('2026-12-08T09:30'),'2026-12-08T02:30:00.000Z');
  assert.equal(vietnamScheduleIso('2026-02-30T09:30'),null);
});
