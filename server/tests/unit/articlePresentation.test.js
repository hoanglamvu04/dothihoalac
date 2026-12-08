import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalEditorialVideo,normalizePresentation,publicPresentation } from '../../src/modules/articles/article.presentation.js';
test('editorial video accepts only canonical supported public URLs',()=>{
  assert.equal(canonicalEditorialVideo('https://youtu.be/abcdefghijk?t=10'),'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(canonicalEditorialVideo('https://vimeo.com/12345'),'https://vimeo.com/12345');
  for(const value of ['javascript:alert(1)','https://youtube.com.evil.test/watch?v=abcdefghijk','https://user@youtube.com/watch?v=abcdefghijk','http://youtu.be/abcdefghijk','https://youtube.com/watch?v=no'])assert.equal(canonicalEditorialVideo(value),'',value);
});
test('new photo and video formats require source and explicit rights confirmation',()=>{
  assert.throws(()=>normalizePresentation({format:'photo',credit:'Nguồn',rightsConfirmed:false}),e=>e.code==='EDITORIAL_MEDIA_RIGHTS_REQUIRED');
  assert.throws(()=>normalizePresentation({format:'video',credit:'Nguồn',rightsConfirmed:true,videoUrl:'https://evil.test'}),e=>e.code==='EDITORIAL_VIDEO_URL_INVALID');
  assert.deepEqual(publicPresentation({format:'video',credit:'Nguồn',rightsConfirmed:true,videoUrl:'https://youtu.be/abcdefghijk'}),{format:'video',credit:'Nguồn',videoUrl:'https://www.youtube.com/watch?v=abcdefghijk'});
  assert.deepEqual(publicPresentation({format:'photo',rightsConfirmed:false}),{format:'standard'});
});
