import test from 'node:test';
import request from 'supertest';
process.env.NODE_ENV = 'test';
const { createApp } = await import('../../src/app.js');

test('legacy public API routes are unmounted before any data access', async () => {
  const app = createApp();
  for (const path of ['/community','/community/example','/properties','/properties/example/related','/jobs','/jobs/example','/projects','/projects/example','/users/example']) {
    await request(app).get('/api/v1'+path).expect(404);
  }
  for (const path of ['/community','/properties','/jobs','/drafts']) {
    await request(app).post('/api/v1'+path).send({}).expect(404);
  }
  await request(app).get('/api/v1/system/pages/tim-homestay').expect(404);
  await request(app).get('/api/v1/search').query({type:'property'}).expect(404);
});
