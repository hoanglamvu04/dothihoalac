import test from 'node:test';
import assert from 'node:assert/strict';
import { homeMediaFallback } from '../src/utils/homeMediaFallback.mjs';

test('planning category works with Vietnamese accents or slug only', () => {
  assert.deepEqual(homeMediaFallback({primaryCategoryId: {name: 'Quy hoạch'}}), {theme: 'planning', label: 'Quy hoạch'});
  assert.deepEqual(homeMediaFallback({primaryCategoryId: {slug: 'quy-hoach'}}), {theme: 'planning', label: 'Quy hoạch'});
});
test('illustration selects category and keeps real label', () => {
  for (const [name, theme] of [['Hạ tầng giao thông','infrastructure'], ['Dự án ĐTXD','infrastructure'], ['Giáo dục','education'], ['Kinh tế','economy'], ['Văn hóa','news']]) {
    assert.deepEqual(homeMediaFallback({primaryCategoryId: {name}}), {theme, label: name});
  }
});
test('missing, null, or unpopulated category has a safe generic illustration', () => {
  for (const item of [undefined, null, {}, {primaryCategoryId: '649bf9881ab512ff10ee0112'}, {primaryCategoryId: {name: '  '}}]) {
    assert.deepEqual(homeMediaFallback(item), {theme: 'news', label: 'Tin Hòa Lạc'});
  }
});
test('community and property always use their own illustration', () => {
  assert.deepEqual(homeMediaFallback(null, 'property'), {theme: 'property', label: 'Bất động sản'});
  assert.deepEqual(homeMediaFallback(null, 'community'), {theme: 'community', label: 'Cộng đồng'});
});
