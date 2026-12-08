import test from 'node:test';
import assert from 'node:assert/strict';
import { readDiscoveryPreflight } from '../../src/modules/savedSearches/discoveryReadiness.js';
import { claimNextSavedSearch } from '../../src/jobs/savedSearchAlerts.job.js';

const enabled = process.env.DTHL_MONGO_E2E === 'true';

test('MongoDB E2E: saved searches, index constraints, tenant isolation, alerts', {
  skip: !enabled && 'Run via CI MongoDB service with DTHL_MONGO_E2E=true',
  timeout: 60000,
}, async (t) => {
  // Never let this test connect to production or a shared staging database.
  assert.equal(process.env.NODE_ENV, 'test');
  const uri = process.env.MONGO_URI || '';
  assert.match(uri, /^mongodb:\/\/(?:127\.0\.0\.1|localhost):27017\/dthl_pr78_ci(?:_[a-z0-9_-]+)?$/i);

  const [{ default: mongoose }, { default: request }, { createApp }, tokens, models, { sendSavedSearchAlerts }] =
    await Promise.all([
      import('mongoose'),
      import('supertest'),
      import('../../src/app.js'),
      import('../../src/services/token.service.js'),
      import('../../src/modules/users/user.model.js').then(async ({ default: User }) => ({
        User,
        Area: (await import('../../src/modules/taxonomy/area.model.js')).default,
        Content: (await import('../../src/modules/contents/content.model.js')).default,
        SavedSearch: (await import('../../src/modules/savedSearches/savedSearch.model.js')).default,
        PropertyListing: (await import('../../src/modules/properties/propertyListing.model.js')).default,
        UserActivity: (await import('../../src/modules/users/userActivity.model.js')).default,
        Notification: (await import('../../src/modules/notifications/notification.model.js')).default,
        NotificationPreference: (await import('../../src/modules/notifications/notificationPreference.model.js')).default,
      })),
      import('../../src/jobs/savedSearchAlerts.job.js'),
    ]);

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  t.after(async () => { await mongoose.disconnect(); });
  const { User, Area, Content, SavedSearch, Notification, NotificationPreference, PropertyListing, UserActivity } = models;
  for (const model of [User, Area, Content, SavedSearch, Notification, NotificationPreference, PropertyListing]) {
    await model.init();
  }

  const savedIndexes = await SavedSearch.collection.indexes();
  assert.ok(savedIndexes.some((item) =>
    item.name === 'saved_search_per_user_unique' &&
    item.unique === true &&
    item.key.userId === 1 &&
    item.key.queryNormalized === 1 &&
    item.key.contentType === 1 &&
    item.key.areaId === 1
  ), 'MongoDB must enforce saved search uniqueness per account and filter');
  const notificationIndexes = await Notification.collection.indexes();
  assert.ok(notificationIndexes.some((item) =>
    item.name === 'unique_notification_dedupe' &&
    item.unique === true &&
    item.key.recipientId === 1 &&
    item.key.dedupeKey === 1 &&
    item.partialFilterExpression?.dedupeKey?.$type === 'string'
  ), 'MongoDB must enforce partial uniqueness for alert dedupe keys');

  const [userA, userB, area, otherArea] = await Promise.all([
    User.create({ email: 'e2e-a@example.invalid', username: 'e2eusera', displayName: 'Test Account A', passwordHash: 'test-only-hash' }),
    User.create({ email: 'e2e-b@example.invalid', username: 'e2euserb', displayName: 'Test Account B', passwordHash: 'test-only-hash' }),
    Area.create({ name: 'Thạch Thất', slug: 'thach-that-e2e', areaType: 'district' }),
    Area.create({ name: 'Quốc Oai', slug: 'quoc-oai-e2e', areaType: 'district' }),
  ]);

  const app = createApp();
  function auth(user) {
    const jwt = tokens.signAccessToken({ sub: String(user._id), sid: String(new mongoose.Types.ObjectId()) });
    return { Authorization: 'Bearer ' + jwt };
  }
  const a = auth(userA);
  const b = auth(userB);
  const endpoint = '/api/v1/saved-searches';

  await t.test('no session cannot read, create, pause or delete saved searches', async () => {
    const id = String(new mongoose.Types.ObjectId());
    for (const req of [
      request(app).get(endpoint), request(app).post(endpoint).send({ query: 'nhà đất' }),
      request(app).patch(endpoint + '/' + id).send({ isActive: false }),
      request(app).delete(endpoint + '/' + id),
    ]) {
      const response = await req.expect(401);
      assert.equal(response.body.code, 'AUTH_REQUIRED');
    }
  });

  let savedA;
  await t.test('account A creates a followed filter and synonyms resolve to the same filter', async () => {
    const body = { query: 'BĐS', contentType: 'article', area: area.slug };
    const first = await request(app).post(endpoint).set(a).send(body).expect(201);
    assert.equal(first.body.data.queryNormalized, 'bat dong san');
    assert.equal(String(first.body.data.areaId), String(area._id));
    const second = await request(app).post(endpoint).set(a).send({
      query: 'Nhà đất', contentType: 'article', area: String(area._id),
    }).expect(201);
    assert.equal(second.body.data._id, first.body.data._id);
    assert.equal(await SavedSearch.countDocuments({ userId: userA._id }), 1);
    savedA = first.body.data;
  });
  let savedB;
  await t.test('account B owns an independent copy of that search', async () => {
    const created = await request(app).post(endpoint).set(b).send({
      query: 'BĐS', contentType: 'article', area: area.slug,
    }).expect(201);
    assert.notEqual(created.body.data._id, savedA._id);
    const listA = await request(app).get(endpoint).set(a).expect(200);
    const listB = await request(app).get(endpoint).set(b).expect(200);
    assert.equal(listA.body.data.length, 1);
    assert.equal(listB.body.data.length, 1);
    assert.notEqual(listA.body.data[0]._id, listB.body.data[0]._id);
    savedB = created.body.data;
  });

  await t.test('a second user cannot update or delete the first user’s search', async () => {
    const otherUpdate = await request(app).patch(endpoint + '/' + savedA._id).set(b).send({ isActive: false }).expect(404);
    assert.equal(otherUpdate.body.code, 'SAVED_SEARCH_NOT_FOUND');
    const otherDelete = await request(app).delete(endpoint + '/' + savedA._id).set(b).expect(404);
    assert.equal(otherDelete.body.code, 'SAVED_SEARCH_NOT_FOUND');
    assert.equal((await SavedSearch.findById(savedA._id)).isActive, true);
  });

  await t.test('user can explicitly pause/re-enable an alert', async () => {
    const paused = await request(app).patch(endpoint + '/' + savedA._id).set(a).send({ isActive: false }).expect(200);
    assert.equal(paused.body.data.isActive, false);
    const resumed = await request(app).patch(endpoint + '/' + savedA._id).set(a).send({ isActive: true }).expect(200);
    assert.equal(resumed.body.data.isActive, true);
  });

  const overlap = await request(app).post(endpoint).set(a).send({
    query: 'BĐS', contentType: 'all', area: area.slug,
  }).expect(201);
  assert.notEqual(overlap.body.data._id, savedA._id);

  // Move only isolated CI cursors back to simulate a publication after follows.
  const now = Date.now();
  await SavedSearch.updateMany({}, { $set: {
    lastScannedAt: new Date(now - 60000), lastScannedContentId: null,
  } });
  const match = await Content.create({
    authorId: userA._id, contentType: 'article', title: 'Bất động sản Hòa Lạc đang bán',
    slug: 'e2e-bat-dong-san-hoa-lac', summary: 'Chính chủ đăng bán nhà đất Hòa Lạc',
    primaryAreaId: area._id, status: 'published', visibility: 'public',
    publishedAt: new Date(now - 10000),
  });

  await Promise.all([
    Content.create({
      authorId: userA._id, contentType: 'article', title: 'Bất động sản chưa duyệt',
      slug: 'e2e-unapproved-property', primaryAreaId: area._id,
      status: 'pending_review', visibility: 'public', publishedAt: new Date(now - 10000),
    }),
    Content.create({
      authorId: userA._id, contentType: 'article', title: 'Bất động sản không công khai',
      slug: 'e2e-private-property', primaryAreaId: area._id,
      status: 'published', visibility: 'private', publishedAt: new Date(now - 10000),
    }),
    Content.create({
      authorId: userA._id, contentType: 'article', title: 'Bất động sản ở Quốc Oai',
      slug: 'e2e-other-location', primaryAreaId: otherArea._id,
      status: 'published', visibility: 'public', publishedAt: new Date(now - 10000),
    }),
    Content.create({
      authorId: userA._id, contentType: 'article', title: 'Bất động sản quá cũ',
      slug: 'e2e-old-property', primaryAreaId: area._id,
      status: 'published', visibility: 'public', publishedAt: new Date(now - 120000),
    }),
  ]);

  await t.test('scanner notifies both accounts, never private/unapproved, and dedupes overlapping filters', async () => {
    await sendSavedSearchAlerts({ articleOnly: true });
    const notificationsA = await Notification.find({ recipientId: userA._id });
    const notificationsB = await Notification.find({ recipientId: userB._id });
    assert.equal(notificationsA.length, 1);
    assert.equal(notificationsB.length, 1);
    assert.equal(String(notificationsA[0].targetId), String(match._id));
    assert.equal(String(notificationsB[0].targetId), String(match._id));
    assert.equal(notificationsA[0].payload.url, '/tin-tuc/e2e-bat-dong-san-hoa-lac');

    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({ recipientId: userA._id }), 1);
    assert.equal(await Notification.countDocuments({ recipientId: userB._id }), 1);
    // Reset cursor as would happen on a retry after a worker crash.
    await SavedSearch.updateMany({}, { $set: {
      lastScannedAt: new Date(now - 60000), lastScannedContentId: null,
    } });
    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({ recipientId: userA._id }), 1);
    assert.equal(await Notification.countDocuments({ recipientId: userB._id }), 1);
  });

  await t.test('notification read/delete endpoints are scoped to the logged-in user', async () => {
    const doc = await Notification.findOne({ recipientId: userA._id });
    const id = String(doc._id);
    const unreadA = await request(app).get('/api/v1/notifications?unread=true').set(a).expect(200);
    const unreadB = await request(app).get('/api/v1/notifications?unread=true').set(b).expect(200);
    assert.equal(unreadA.body.meta.total, 1);
    assert.equal(unreadB.body.meta.total, 1);
    assert.equal(unreadA.body.data[0].url, '/tin-tuc/e2e-bat-dong-san-hoa-lac');
    await request(app).patch('/api/v1/notifications/' + id + '/read').set(b).expect(404);
    await request(app).delete('/api/v1/notifications/' + id).set(b).expect(404);
    const read = await request(app).patch('/api/v1/notifications/' + id + '/read').set(a).expect(200);
    assert.ok(read.body.data.readAt);
    assert.equal((await request(app).get('/api/v1/notifications/unread-count').set(a).expect(200)).body.data.count, 0);
    assert.equal((await request(app).get('/api/v1/notifications/unread-count').set(b).expect(200)).body.data.count, 1);
  });

  await t.test('notification preferences disable delivery for one user only', async () => {
    await NotificationPreference.create({
      userId: userA._id, notificationType: 'saved_search_match', inAppEnabled: false,
    });
    const next = await Content.create({
      authorId: userA._id, contentType: 'article', title: 'Bất động sản Hòa Lạc tin thứ hai',
      slug: 'e2e-next-property', primaryAreaId: area._id,
      status: 'published', visibility: 'public', publishedAt: new Date(Date.now() - 1000),
    });
    await SavedSearch.updateMany({}, { $set: {
      lastScannedAt: new Date(now - 60000), lastScannedContentId: null,
    } });
    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({ recipientId: userA._id }), 1);
    assert.equal(await Notification.countDocuments({ recipientId: userB._id }), 2);
    assert.equal(await Notification.countDocuments({ recipientId: userB._id, targetId: next._id }), 1);
  });

  await t.test('leased search is skipped across workers, expired lease recovers and pause clears lease', async () => {
    const initialCount = await Notification.countDocuments({ recipientId: userB._id });
    const pending = await Content.create({
      authorId: userA._id, contentType: 'article', title: 'Bất động sản Hòa Lạc tin mới có khóa quét',
      slug: 'e2e-leased-property', primaryAreaId: area._id,
      status: 'published', visibility: 'public', publishedAt: new Date(Date.now() - 1500),
    });
    const cursor = new Date(Date.now() - 3000);
    await SavedSearch.updateOne({ _id: savedB._id }, {
      $set: {
        lastScannedAt: cursor, lastScannedContentId: null,
        scanLeaseToken: 'another-pm2-process',
        scanLeaseUntil: new Date(Date.now() + 60000),
      },
    });
    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({ recipientId: userB._id }), initialCount);
    assert.equal((await SavedSearch.findById(savedB._id).select('+scanLeaseToken')).scanLeaseToken, 'another-pm2-process');

    // Simulate a crashed worker: only expired leases can be acquired again.
    await SavedSearch.updateOne({ _id: savedB._id }, {
      $set: { scanLeaseUntil: new Date(Date.now() - 1000) },
    });
    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({
      recipientId: userB._id, targetId: pending._id,
    }), 1);
    const afterScan = await SavedSearch.findById(savedB._id).select('+scanLeaseToken +scanLeaseUntil');
    assert.equal(afterScan.scanLeaseToken, null);
    assert.equal(afterScan.scanLeaseUntil, null);

    // Pause while another worker holds an unexpired lease: invalidate its token.
    await SavedSearch.updateOne({ _id: savedB._id }, { $set: {
      scanLeaseToken: 'running-worker',
      scanLeaseUntil: new Date(Date.now() + 60000),
    } });
    await request(app).patch(endpoint + '/' + savedB._id).set(b).send({ isActive: false }).expect(200);
    const paused = await SavedSearch.findById(savedB._id).select('+scanLeaseToken +scanLeaseUntil');
    assert.equal(paused.isActive, false);
    assert.equal(paused.scanLeaseToken, null);
    assert.equal(paused.scanLeaseUntil, null);
    const before = await Notification.countDocuments({ recipientId: userB._id });
    await Content.create({
      authorId: userA._id, contentType: 'article', title: 'Bất động sản Hòa Lạc khi tạm dừng',
      slug: 'e2e-paused-property', primaryAreaId: area._id,
      status: 'published', visibility: 'public', publishedAt: new Date(Date.now() - 100),
    });
    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({ recipientId: userB._id }), before);

    await request(app).patch(endpoint + '/' + savedB._id).set(b).send({ isActive: true }).expect(200);
    await sendSavedSearchAlerts({ articleOnly: true });
    // Resume starts at "now", it must not backfill paused content.
    assert.equal(await Notification.countDocuments({ recipientId: userB._id }), before);
  });

  await t.test('backlog of 20 items with identical publishedAt is fully paged without losing the cursor', async () => {
    const timestamp = new Date(Date.now() - 500);
    const batch = await Content.insertMany(Array.from({ length: 20 }, (_, i) => ({
      authorId: userA._id, contentType: 'article',
      title: 'Bất động sản Hòa Lạc lô test ' + i,
      slug: 'e2e-backlog-property-' + i, primaryAreaId: area._id,
      status: 'published', visibility: 'public', publishedAt: timestamp,
    })));
    await SavedSearch.updateOne({ _id: savedB._id }, { $set: {
      lastScannedAt: new Date(timestamp.getTime() - 1000),
      lastScannedContentId: null,
    } });
    for (let i = 0; i < 3; i += 1) await sendSavedSearchAlerts({ articleOnly: true });
    const matching = await Notification.find({
      recipientId: userB._id,
      targetId: { $in: batch.map((item) => item._id) },
    }).lean();
    assert.equal(matching.length, batch.length);
    assert.equal(new Set(matching.map((item) => String(item.targetId))).size, batch.length);
    const finished = await SavedSearch.findById(savedB._id)
      .select('+scanLeaseToken +scanLeaseUntil').lean();
    assert.equal(finished.lastScannedContentId, null);
    assert.equal(finished.scanLeaseToken, null);
    assert.equal(finished.scanLeaseUntil, null);
  });

  await t.test('read-only preflight finds duplicate keys and worker pauses until both MongoDB unique indexes are present', async () => {
    const publishedAt = new Date(Date.now() - 1000);
    const content = await Content.create({
      authorId: userA._id, contentType: 'article',
      title: 'Bất động sản Hòa Lạc tin cần khóa unique index',
      slug: 'e2e-index-gated-property',
      primaryAreaId: area._id, status: 'published', visibility: 'public',
      publishedAt,
    });
    await SavedSearch.updateOne({ _id: savedB._id }, { $set: {
      lastScannedAt: new Date(publishedAt.getTime() - 1000),
      lastScannedContentId: null,
    } });
    const before = await Notification.countDocuments({ recipientId: userB._id });
    const cursorBefore = (await SavedSearch.findById(savedB._id).lean()).lastScannedAt;

    // This CI database is disposable and contains only test fixtures.
    await Notification.collection.dropIndex('unique_notification_dedupe');
    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({ recipientId: userB._id }), before);
    assert.equal((await SavedSearch.findById(savedB._id).lean()).lastScannedAt.getTime(), cursorBefore.getTime());
    let report = await readDiscoveryPreflight(mongoose.connection.db);
    assert.equal(report.status, 'FAIL');
    assert.equal(report.notificationDedupeUnique, false);

    const key = 'ci-collision:' + new mongoose.Types.ObjectId();
    const fake = {
      recipientId: userA._id,
      notificationType: 'saved_search_match',
      dedupeKey: key,
      title: 'Test duplicate key only',
      deletedAt: null, readAt: null,
      createdAt: new Date(), updatedAt: new Date(),
    };
    const duplicateRows = await Notification.collection.insertMany([{ ...fake }, { ...fake }]);
    report = await readDiscoveryPreflight(mongoose.connection.db);
    assert.equal(report.notificationDuplicates.groups, 1);
    assert.equal(report.notificationDuplicates.extraRecords, 1);
    await Notification.collection.deleteMany({
      _id: { $in: Object.values(duplicateRows.insertedIds) },
    });
    await Notification.collection.createIndex(
      { recipientId: 1, dedupeKey: 1 },
      {
        name: 'unique_notification_dedupe',
        unique: true,
        partialFilterExpression: { dedupeKey: { $type: 'string' } },
      },
    );
    report = await readDiscoveryPreflight(mongoose.connection.db);
    assert.equal(report.status, 'PASS');
    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({ recipientId: userB._id, targetId: content._id }), 1);
    await sendSavedSearchAlerts({ articleOnly: true });
    assert.equal(await Notification.countDocuments({ recipientId: userB._id, targetId: content._id }), 1);
  });

  await t.test('preflight detects duplicate saved searches without exposing account or query keys', async () => {
    const source = await SavedSearch.findById(savedB._id).lean();
    await SavedSearch.collection.dropIndex('saved_search_per_user_unique');
    const testDuplicate = await SavedSearch.collection.insertOne({
      userId: source.userId, queryNormalized: source.queryNormalized,
      contentType: source.contentType, areaId: source.areaId,
      query: 'CI duplicate record', isActive: false,
    });
    let report = await readDiscoveryPreflight(mongoose.connection.db);
    assert.equal(report.savedSearchUnique, false);
    assert.equal(report.savedSearchDuplicates.groups, 1);
    assert.equal(report.savedSearchDuplicates.extraRecords, 1);
    assert.equal(JSON.stringify(report).includes('CI duplicate record'), false);
    assert.equal(JSON.stringify(report).includes(String(userB._id)), false);
    await SavedSearch.collection.deleteOne({ _id: testDuplicate.insertedId });
    await SavedSearch.collection.createIndex(
      { userId: 1, queryNormalized: 1, contentType: 1, areaId: 1 },
      { name: 'saved_search_per_user_unique', unique: true },
    );
    report = await readDiscoveryPreflight(mongoose.connection.db);
    assert.equal(report.status, 'PASS');
  });

  await t.test('newsroom public discovery excludes archived listings; internal legacy search retains correct filters', async () => {
    const publishedAt = new Date(Date.now() - 2000);
    const fixtures = await Content.insertMany([
      {
        authorId: userA._id, contentType: 'property',
        title: 'Đất nền Thạch Thất giá hai tỷ',
        summary: 'Đất nền tốt cho thuê hay mua bán',
        slug: 'v2-search-sale-two-billion', primaryAreaId: area._id,
        status: 'published', visibility: 'public', publishedAt,
      },
      {
        authorId: userA._id, contentType: 'property',
        title: 'Đất nền Thạch Thất giá bốn tỷ',
        slug: 'v2-search-sale-four-billion', primaryAreaId: area._id,
        status: 'published', visibility: 'public', publishedAt,
      },
      {
        authorId: userA._id, contentType: 'property',
        title: 'Mật danh riêng Chỉ Quản trị',
        slug: 'v2-search-private-secret', primaryAreaId: area._id,
        status: 'published', visibility: 'private', publishedAt,
      },
    ]);
    const common = {
      transactionType: 'sale', propertyType: 'land', ownerType: 'owner',
      landArea: 120, priceUnit: 'total',
      addressText: 'Test-only address', contactName: 'Test', contactPhone: '0000000000',
      expiresAt: new Date(Date.now() + 86400000),
    };
    await PropertyListing.insertMany([
      { ...common, contentId: fixtures[0]._id, price: 2000000000 },
      { ...common, contentId: fixtures[1]._id, price: 4000000000 },
      { ...common, contentId: fixtures[2]._id, price: 1000000000 },
    ]);
    const fromPublic = await request(app).get('/api/v1/search/suggest')
      .query({ q: 'Đất nền Thạch Thất' }).expect(200);
    assert.ok(fromPublic.body.data.items.every((entry) => !entry.label.includes('hai tỷ') && entry.type !== 'property'));
    const { suggestSearch } = await import('../../src/modules/search/search.suggestions.js');
    const legacySuggestions = await suggestSearch('Đất nền Thạch Thất');
    assert.ok(legacySuggestions.items.some((entry) => entry.label.includes('hai tỷ')));
    assert.ok(legacySuggestions.items.every((entry) => !entry.label.includes('Mật danh riêng')));
    assert.ok(fromPublic.body.data.items.every((entry) =>
      entry.href.startsWith('/') && !entry.label.includes('Mật danh riêng')));

    const fromPrivate = await request(app).get('/api/v1/search/suggest')
      .query({ q: 'Mật danh riêng' }).expect(200);
    assert.equal(fromPrivate.body.data.items.length, 0);
    const typo = await request(app).get('/api/v1/search/suggest')
      .query({ q: 'hoa lak' }).expect(200);
    assert.equal(typo.body.data.correction, 'Hòa Lạc');

    // No keyword/area: filter-only searches must work and exclude private and
    // out-of-range listings without loading a capped subset into memory.
    const { search } = await import('../../src/modules/search/search.service.js');
    const filters = { type: 'property', minPrice: '1000000000', maxPrice: '3000000000', minArea: '100', maxArea: '200', propertyType: 'land', sort: 'price_asc', limit: 10 };
    await request(app).get('/api/v1/search').query(filters).expect(404);
    await request(app).get('/api/v1/search').set(a).query(filters).expect(404);
    const filtered = await search(filters);
    assert.equal(filtered.items.length, 1);
    assert.equal(filtered.items[0].slug, 'v2-search-sale-two-billion');
    assert.equal(filtered.meta.total, 1);
    assert.equal(filtered.items[0].bodyText, undefined);
    assert.equal(filtered.items[0].listing, undefined);
    assert.equal(filtered.items[0].contactPhone, undefined);
    await assert.rejects(() => search({type:'property',minPrice:400,maxPrice:200}), error => error.code === 'SEARCH_FILTER_RANGE');
    const byTime = await search({q:'Đất nền Thạch Thất',type:'property',days:7});
    assert.ok(byTime.items.some(item=>item.slug==='v2-search-sale-two-billion'));
    const publicNews = await request(app).get('/api/v1/search').query({q:'Đất nền Thạch Thất',type:'all'}).expect(200);
    assert.ok(publicNews.body.data.contents.every(item=>item.contentType==='article'));
    assert.equal(publicNews.body.data.facets.property,0);
    assert.equal(publicNews.body.data.facets.community,0);
    assert.equal(publicNews.body.data.facets.job,0);
    assert.equal(publicNews.body.data.facets.user,0);
    assert.deepEqual(publicNews.body.data.users,[]);
  });

  await t.test('on-demand saved-search preview does not create implicit search-history events', async () => {
    const before = await UserActivity.countDocuments({
      userId: userB._id, activityType: 'search',
    });
    await request(app).get('/api/v1/search').set(b).query({
      q: 'Đất nền Thạch Thất', type: 'article',
      preview: 'saved-search', sort: 'newest',
    }).expect(200);
    const after = await UserActivity.countDocuments({
      userId: userB._id, activityType: 'search',
    });
    assert.equal(after, before);
  });

  await t.test('related properties only return active published public cards without contact PII', async () => {
    await request(app).get('/api/v1/properties/v2-search-sale-two-billion/related').expect(404);
    await request(app).get('/api/v1/properties/v2-search-sale-two-billion/related').set(a).expect(404);
    const { relatedProperties } = await import('../../src/modules/properties/property.related.service.js');
    const cards = await relatedProperties('v2-search-sale-two-billion');
    assert.ok(cards.some((entry) => entry.slug === 'v2-search-sale-four-billion'));
    assert.ok(cards.every((entry) =>
      entry.slug !== 'v2-search-private-secret' &&
      !entry.property?.contactPhone && !entry.property?.contactEmail));
  });

  await t.test('notification preferences are per-user, with validated payloads and no privilege escalation', async () => {
    await request(app).get('/api/v1/admin/system/discovery-overview').expect(401);
    const forbidden = await request(app)
      .get('/api/v1/admin/system/discovery-overview').set(b).expect(403);
    assert.equal(forbidden.body.code, 'PERMISSION_FORBIDDEN');

    const prefUrl = '/api/v1/notification-preferences';
    const turnedOff = await request(app).patch(prefUrl).set(b).send({
      preferences: [{
        notificationType: 'saved_search_match', inAppEnabled: false,
        userId: userA._id, _id: new mongoose.Types.ObjectId(),
      }],
    }).expect(200);
    assert.ok(turnedOff.body.data.find((p) => p.notificationType === 'saved_search_match' && p.inAppEnabled === false));
    const stored = await NotificationPreference.findOne({ userId: userB._id, notificationType: 'saved_search_match' }).lean();
    assert.equal(stored.inAppEnabled, false);
    assert.equal(await NotificationPreference.countDocuments({
      userId: userA._id, notificationType: 'saved_search_match', inAppEnabled: true,
    }), 0);

    const invalid = await request(app).patch(prefUrl).set(b).send({
      preferences: [{ notificationType: 'saved_search_match', inAppEnabled: 'false' }],
    }).expect(422);
    assert.equal(invalid.body.code, 'NOTIFICATION_PREFERENCES_INVALID');
    await request(app).patch(prefUrl).set(b).send({
      preferences: [{ notificationType: 'saved_search_match', inAppEnabled: true }],
    }).expect(200);
    const read = await request(app).get(prefUrl).set(b).expect(200);
    assert.ok(read.body.data.some((p) => p.notificationType === 'saved_search_match' && p.inAppEnabled === true));
  });

  await t.test('fairness index missing fails closed, leaves scan cursor and attempts untouched', async () => {
    const before = await SavedSearch.findById(savedB._id)
      .select('+lastScanAttemptAt').lean();
    await SavedSearch.collection.dropIndex('saved_search_fair_scan_order');
    try {
      await sendSavedSearchAlerts();
      const current = await SavedSearch.findById(savedB._id)
        .select('+lastScanAttemptAt').lean();
      assert.equal(current.lastScannedAt.getTime(), before.lastScannedAt.getTime());
      assert.equal(
        current.lastScanAttemptAt?.getTime() ?? null,
        before.lastScanAttemptAt?.getTime() ?? null,
      );
      const report = await readDiscoveryPreflight(mongoose.connection.db);
      assert.equal(report.status, 'FAIL');
      assert.equal(report.savedSearchFairScanIndex, false);
      assert.equal(report.savedSearchUnique, true);
      assert.equal(report.notificationDedupeUnique, true);
    } finally {
      await SavedSearch.collection.createIndex(
        { isActive: 1, lastScanAttemptAt: 1, _id: 1 },
        { name: 'saved_search_fair_scan_order' },
      );
    }
    assert.equal((await readDiscoveryPreflight(mongoose.connection.db)).status, 'PASS');
  });

  await t.test('fair scheduler rotates through 100 filters and atomic PM2-like claims do not collide', async () => {
    const oldActive = await SavedSearch.find({ isActive: true }).select('_id').lean();
    const oldIds = oldActive.map((row) => row._id);
    await SavedSearch.updateMany({ _id: { $in: oldIds } }, { $set: { isActive: false } });
    const extraUsers = await User.insertMany(Array.from({ length: 5 }, (_, i) => ({
      email: 'fair-' + i + '@example.invalid',
      username: 'fairtestuser' + i,
      displayName: 'Fair scan CI ' + i,
      passwordHash: 'test-only-hash',
    })));
    let created = [];
    try {
      const initialCursor = new Date(Date.now() - 120_000);
      created = await SavedSearch.insertMany(extraUsers.flatMap((user, userIndex) =>
        Array.from({ length: 20 }, (_, i) => ({
          userId: user._id,
          query: 'fair scan ' + userIndex + ' ' + i,
          queryNormalized: 'fair scan ' + userIndex + ' ' + i,
          contentType: 'job',
          isActive: true,
          lastScannedAt: initialCursor,
          // No legacy attempt stamp: old subscriptions also start at null.
          lastScanAttemptAt: null,
        })),
      ));
      const ids = created.map((row) => row._id);
      assert.equal(await SavedSearch.countDocuments({ _id: { $in: ids } }), 100);

      await sendSavedSearchAlerts();
      const firstAttempted = await SavedSearch.countDocuments({
        _id: { $in: ids }, lastScanAttemptAt: { $type: 'date' },
      });
      assert.equal(firstAttempted, 80, 'one scan must claim at most 80 distinct filters');

      // Keep the first 80 content cursors deliberately old to simulate a
      // continuously backlogged feed. Fair scheduling must still reach the 20.
      await SavedSearch.updateMany({
        _id: { $in: ids }, lastScanAttemptAt: { $type: 'date' },
      }, { $set: { lastScannedAt: initialCursor } });

      await sendSavedSearchAlerts();
      const allAttempted = await SavedSearch.countDocuments({
        _id: { $in: ids }, lastScanAttemptAt: { $type: 'date' },
      });
      assert.equal(allAttempted, 100, 'remaining filters must be scanned on the next run');

      // Two different workers call the SAME atomic claim concurrently. Even
      // when both start together, neither can own the same active DB lease.
      const runStartedAt = new Date();
      const [left, right] = await Promise.all([
        claimNextSavedSearch(runStartedAt),
        claimNextSavedSearch(runStartedAt),
      ]);
      assert.ok(left && right);
      assert.notEqual(String(left._id), String(right._id));
      assert.ok(left.scanLeaseToken && right.scanLeaseToken);
      assert.notEqual(left.scanLeaseToken, right.scanLeaseToken);
      const leased = await SavedSearch.countDocuments({
        _id: { $in: [left._id, right._id] },
        scanLeaseUntil: { $gt: new Date() },
      });
      assert.equal(leased, 2);

      const scoped = await request(app).get(endpoint).set(b).expect(200);
      assert.ok(scoped.body.data.every((entry) =>
        !Object.hasOwn(entry, 'lastScanAttemptAt') &&
        !Object.hasOwn(entry, 'scanLeaseToken')));
    } finally {
      await SavedSearch.deleteMany({ _id: { $in: created.map((row) => row._id) } });
      await User.deleteMany({ _id: { $in: extraUsers.map((user) => user._id) } });
      await SavedSearch.updateMany({ _id: { $in: oldIds } }, { $set: { isActive: true } });
    }
  });

  await t.test('same-user duplicate subscriptions are rejected by MongoDB index, not only application code', async () => {
    const existing = await SavedSearch.findById(savedB._id).lean();
    await assert.rejects(
      () => SavedSearch.create({
        userId: existing.userId,
        query: existing.query,
        queryNormalized: existing.queryNormalized,
        contentType: existing.contentType,
        areaId: existing.areaId,
        lastScannedAt: new Date(),
      }),
      (err) => err.code === 11000,
    );
  });

  await t.test('newsroom shared interactions reject archived/private targets and paginate only saved public articles', async () => {
    const { default: Comment } = await import('../../src/modules/comments/comment.model.js');
    const { default: Bookmark } = await import('../../src/modules/bookmarks/bookmark.model.js');
    await Promise.all([Comment.init(), Bookmark.init()]);
    const [article, legacy, hidden] = await Content.insertMany([
      { authorId: userA._id, contentType: 'article', title: 'Newsroom article test', slug: 'nw01-article-test', status: 'published', visibility: 'public', publishedAt: new Date() },
      { authorId: userA._id, contentType: 'community', title: 'Newsroom archive test', slug: 'nw01-legacy-test', status: 'published', visibility: 'public', publishedAt: new Date() },
      { authorId: userA._id, contentType: 'article', title: 'Newsroom private test', slug: 'nw01-private-test', status: 'published', visibility: 'private', publishedAt: new Date() },
    ]);
    const [validComment, oldComment] = await Comment.create([
      { contentId: article._id, userId: userA._id, body: 'Public article comment' },
      { contentId: legacy._id, userId: userA._id, body: 'Archived comment' },
    ]);
    await request(app).get('/api/v1/contents/' + article._id + '/comments').expect(200);
    for (const target of [legacy, hidden]) {
      const id = String(target._id);
      await request(app).get('/api/v1/contents/' + id + '/comments').expect(404);
      await request(app).post('/api/v1/contents/' + id + '/comments').set(b).send({ body: 'Must not be created' }).expect(404);
      await request(app).put('/api/v1/reactions/content/' + id).set(b).send({ reactionType: 'like' }).expect(404);
      await request(app).delete('/api/v1/reactions/content/' + id).set(b).expect(404);
      await request(app).put('/api/v1/bookmarks/' + id).set(b).expect(404);
      await request(app).delete('/api/v1/bookmarks/' + id).set(b).expect(404);
      await request(app).post('/api/v1/reports').set(b).send({ targetType: 'content', targetId: id, reason: 'spam' }).expect(404);
    }
    await request(app).patch('/api/v1/comments/' + oldComment._id).set(a).send({ body: 'Blocked legacy edit' }).expect(404);
    await request(app).delete('/api/v1/comments/' + oldComment._id).set(a).expect(404);
    await request(app).put('/api/v1/reactions/comment/' + oldComment._id).set(b).send({ reactionType: 'like' }).expect(404);
    await request(app).post('/api/v1/reports').set(b).send({ targetType: 'comment', targetId: String(oldComment._id), reason: 'spam' }).expect(404);
    await request(app).patch('/api/v1/comments/' + validComment._id).set(b).send({ body: 'Not owner' }).expect(403);
    await request(app).patch('/api/v1/comments/' + validComment._id).set(a).send({ body: 'Owner can edit' }).expect(200);
    await request(app).put('/api/v1/bookmarks/' + article._id).set(b).expect(200);
    await Bookmark.create([{ userId: userB._id, contentId: legacy._id }, { userId: userB._id, contentId: hidden._id }, { userId: userA._id, contentId: article._id }]);
    const saved = await request(app).get('/api/v1/users/me/bookmarks?limit=1').set(b).expect(200);
    assert.equal(saved.body.meta.total, 1);
    assert.equal(saved.body.data[0].contentId.slug, article.slug);
    assert.equal(saved.body.data[0].contentId.bodyText, undefined);
    await request(app).delete('/api/v1/bookmarks/' + article._id).set(b).expect(200);
    assert.equal((await request(app).get('/api/v1/users/me/bookmarks').set(b).expect(200)).body.meta.total, 0);
    assert.equal(await Bookmark.countDocuments({ userId: userB._id }), 2, 'archived rows remain untouched');
    assert.equal(await Bookmark.countDocuments({ userId: userA._id, contentId: article._id }), 1);
  });

  await t.test('newsroom scheduler leaves archived records and subscriptions unchanged', async () => {
    const { publishScheduledContent } = await import('../../src/jobs/publishScheduledContent.job.js');
    const scheduledAt = new Date(Date.now() - 1000);
    const [news, legacy] = await Content.create([
      { authorId: userA._id, title: 'Newsroom scheduled article', slug: 'nw01-schedule-article', contentType: 'article', status: 'scheduled', scheduledAt },
      { authorId: userA._id, title: 'Newsroom scheduled archive', slug: 'nw01-schedule-legacy', contentType: 'community', status: 'scheduled', scheduledAt },
    ]);
    await publishScheduledContent({ articleOnly: true });
    assert.equal((await Content.findById(news._id)).status, 'published');
    assert.equal((await Content.findById(legacy._id)).status, 'scheduled');
    // Isolate the scheduler claim test from the pre-existing fairness fixtures.
    const activeIds = (await SavedSearch.find({ isActive: true }).select('_id').lean()).map(item => item._id);
    await SavedSearch.updateMany({ _id: { $in: activeIds } }, { $set: { isActive: false } });
    const rows = await SavedSearch.create([
      { userId: userA._id, query: 'NW01 worker only', queryNormalized: 'nw01 worker only', contentType: 'property', lastScannedAt: scheduledAt },
      { userId: userA._id, query: 'NW01 worker only', queryNormalized: 'nw01 worker only', contentType: 'all', lastScannedAt: scheduledAt },
    ]);
    try {
      const claim = await claimNextSavedSearch(new Date(), { articleOnly: true });
      assert.equal(String(claim._id), String(rows[1]._id));
      assert.equal(await claimNextSavedSearch(new Date(), { articleOnly: true }), null);
      assert.equal((await SavedSearch.findById(rows[0]._id).select('+lastScanAttemptAt')).lastScanAttemptAt, null);
    } finally {
      await SavedSearch.deleteMany({ _id: { $in: rows.map(row => row._id) } });
      await SavedSearch.updateMany({ _id: { $in: activeIds } }, { $set: { isActive: true } });
    }
  });

  await t.test('newsroom notification and saved-search scope preserve hidden historical data', async () => {
    const legacy = await Content.create({ authorId: userA._id, title: 'Archived notification target', slug: 'nw01-notify-legacy', contentType: 'property', status: 'published', visibility: 'public' });
    const news = await Content.create({ authorId: userA._id, title: 'Public notification target', slug: 'nw01-notify-news', contentType: 'article', status: 'published', visibility: 'public' });
    const hidden = await SavedSearch.create({ userId: userB._id, query: 'Archived subscription', queryNormalized: 'archived subscription', contentType: 'property' });
    await request(app).post(endpoint).set(b).send({ query: 'Archived subscription', contentType: 'property' }).expect(404);
    await request(app).patch(endpoint + '/' + hidden._id).set(b).send({ isActive: false }).expect(404);
    await request(app).delete(endpoint + '/' + hidden._id).set(b).expect(404);
    assert.ok((await request(app).get(endpoint).set(b).expect(200)).body.data.every(item => ['article','all'].includes(item.contentType)));
    assert.equal((await SavedSearch.findById(hidden._id)).isActive, true);
    const before = (await request(app).get('/api/v1/notifications/unread-count').set(b).expect(200)).body.data.count;
    const [oldNote, goodNote] = await Notification.create([
      { recipientId: userB._id, notificationType: 'saved_search_match', targetType: 'content', targetId: legacy._id, title: 'Archived notification title', payload: { url: '/bat-dong-san/old' } },
      { recipientId: userB._id, notificationType: 'saved_search_match', targetType: 'content', targetId: news._id, title: 'Newsroom notification title', payload: { url: '/bat-dong-san/spoof' } },
    ]);
    const notes = await request(app).get('/api/v1/notifications?limit=100').set(b).expect(200);
    assert.ok(!JSON.stringify(notes.body).includes('Archived notification title'));
    const visible = notes.body.data.find(item => String(item._id) === String(goodNote._id));
    assert.equal(visible.url, '/tin-tuc/nw01-notify-news');
    assert.equal(visible.payload, undefined);
    assert.equal((await request(app).get('/api/v1/notifications/unread-count').set(b).expect(200)).body.data.count, before + 1);
    await request(app).patch('/api/v1/notifications/' + oldNote._id + '/read').set(b).expect(404);
    await request(app).delete('/api/v1/notifications/' + oldNote._id).set(b).expect(404);
    await request(app).patch('/api/v1/notifications/read-all').set(b).expect(200);
    assert.equal((await Notification.findById(oldNote._id)).readAt, null);
    assert.equal((await Notification.findById(oldNote._id)).deletedAt, null);
    assert.ok((await Notification.findById(goodNote._id)).readAt);
    const posts = await request(app).get('/api/v1/users/me/posts?type=property&limit=100').set(a).expect(200);
    assert.ok(posts.body.data.every(item => item.contentType === 'article'));
    for (const path of ['/me/activity', '/me/reports', '/me/listings']) await request(app).get('/api/v1/users'+path).set(a).expect(404);
  });

  await t.test('newsroom taxonomy, banners, CMS links and contact scope do not expose legacy modules', async () => {
    const Category = (await import('../../src/modules/taxonomy/category.model.js')).default;
    const Tag = (await import('../../src/modules/taxonomy/tag.model.js')).default;
    const Banner = (await import('../../src/modules/system/banner.model.js')).default;
    const StaticPage = (await import('../../src/modules/system/staticPage.model.js')).default;
    const [articleCategory, archivedCategory] = await Category.create([
      { name: 'NW01 editorial category', slug: 'nw01-article-category', contentScope: 'article' },
      { name: 'NW01 archived category', slug: 'nw01-legacy-category', contentScope: 'property' },
    ]);
    const tag = await Tag.create({ name: 'NW01 shared tag', slug: 'nw01-shared-tag', usageCount: 99 });
    await Content.create({ authorId:userA._id,title:'Archived taxonomy row',slug:'nw01-taxonomy-archive',contentType:'community',status:'published',visibility:'public',primaryCategoryId:archivedCategory._id,tagIds:[tag._id] });
    const taxonomy = await request(app).get('/api/v1/taxonomy/bootstrap').expect(200);
    assert.ok(taxonomy.body.data.categories.some(item=>String(item._id)===String(articleCategory._id)));
    assert.ok(taxonomy.body.data.categories.every(item=>['all','article'].includes(item.contentScope)&&item.communityCount===undefined));
    assert.equal(taxonomy.body.data.tags.find(item=>String(item._id)===String(tag._id)).usageCount,0);
    assert.deepEqual((await request(app).get('/api/v1/taxonomy/categories?scope=property').expect(200)).body.data,[]);
    const [bad, good] = await Banner.create([
      { title:'Archived banner',slotKey:'news_top',targetUrl:'/nha-dat/old',creativeType:'text',headline:'Old' },
      { title:'News banner',slotKey:'news_top',targetUrl:'/tin-tuc',creativeType:'text',headline:'News' },
    ]);
    const banners = await request(app).get('/api/v1/system/banners?slotKey=news_top').expect(200);
    assert.ok(banners.body.data.some(item=>String(item._id)===String(good._id)));
    assert.ok(!banners.body.data.some(item=>String(item._id)===String(bad._id)));
    await request(app).post('/api/v1/system/banners/'+bad._id+'/click').expect(404);
    await request(app).post('/api/v1/system/banners/'+good._id+'/impression').expect(200);
    assert.equal((await Banner.findById(bad._id)).clickCount,0);
    await StaticPage.findOneAndUpdate({slug:'gioi-thieu'},{$set:{title:'Newsroom',body:'<p><a href="/nha-dat/old">Archived link</a> <a href="/tin-tuc">News</a></p>',updatedBy:userA._id,status:'published'}},{upsert:true,new:true});
    const page = await request(app).get('/api/v1/system/pages/gioi-thieu').expect(200);
    assert.doesNotMatch(page.body.data.body,/href="\/nha-dat/);
    assert.match((await StaticPage.findOne({slug:'gioi-thieu'})).body,/href="\/nha-dat/);
    await request(app).post('/api/v1/leads').send({leadType:'construction',assignedBrand:'kientruchoalac',fullName:'CI contact',phone:'0900000000',consent:true,sourcePage:'/tu-van'}).expect(404);
    await request(app).post('/api/v1/leads/referrals').send({}).expect(404);
  });

  await t.test('public article reading excludes editorial connector secrets and does not modify edit timestamps',async()=>{
    const Article=(await import('../../src/modules/articles/article.model.js')).default;
    const article=await Content.create({authorId:userA._id,title:'NW05 article reader test',slug:'nw05-reader-test',contentType:'article',status:'published',visibility:'public',publishedAt:new Date('2026-12-01T00:00:00Z')});
    await Article.create({contentId:article._id,sourceUrl:'https://example.org/source',googleDraftToken:'fixture-private-draft-token',googleDocId:'fixture-private-document-id',sourceNote:'Nguồn kiểm thử'});
    const original=await Content.findById(article._id);
    const response=await request(app).get('/api/v1/articles/nw05-reader-test').expect(200);
    assert.equal(response.body.data.article.sourceUrl,'https://example.org/source');
    assert.equal(response.body.data.article.googleDraftToken,undefined);
    assert.equal(response.body.data.article.googleDocId,undefined);
    assert.equal(response.body.data.viewCount,original.viewCount+1);
    assert.match(response.headers['cache-control'],/no-store/);
    const after=await Content.findById(article._id);
    assert.equal(after.updatedAt.toISOString(),original.updatedAt.toISOString());
  });

  await t.test('NW06: latest, popular and related use actual public articles and fail closed on unknown topic',async()=>{
    const Category=(await import('../../src/modules/taxonomy/category.model.js')).default;
    const category=await Category.create({name:'NW06 chuyên mục',slug:'nw06-test-category',contentScope:'article'});
    const base={authorId:userA._id,contentType:'article',status:'published',visibility:'public',primaryCategoryId:category._id,publishedAt:new Date('2026-11-01')};
    const [source,older,recent,hidden,archived,zero]=await Content.create([
      {...base,title:'NW06 source article',slug:'nw06-source',viewCount:0},
      {...base,title:'NW06 related older article',slug:'nw06-older',viewCount:9,publishedAt:new Date('2026-10-01')},
      {...base,title:'NW06 related recent article',slug:'nw06-recent',viewCount:3,publishedAt:new Date('2026-12-01')},
      {...base,title:'NW06 private article',slug:'nw06-private',viewCount:900,visibility:'private'},
      {...base,title:'NW06 archived content',slug:'nw06-archived',viewCount:1000,contentType:'community'},
      {...base,title:'NW06 zero views article',slug:'nw06-zero',viewCount:0,publishedAt:new Date('2026-12-02')},
    ]);
    const latest=await request(app).get('/api/v1/articles').query({category:category.slug,limit:10}).expect(200);
    assert.equal(latest.body.data[0].slug,zero.slug);
    const popular=await request(app).get('/api/v1/articles').query({category:category.slug,sort:'popular',limit:10}).expect(200);
    assert.deepEqual(popular.body.data.map(item=>item.slug),[older.slug,recent.slug]);
    assert.equal(popular.body.meta.total,2);
    const recommendations=await request(app).get('/api/v1/articles/'+source.slug+'/related').expect(200);
    const slugs=recommendations.body.data.map(item=>item.slug);
    assert.ok(slugs.includes(older.slug)&&slugs.includes(recent.slug));
    assert.ok(!slugs.includes(source.slug)&&!slugs.includes(hidden.slug)&&!slugs.includes(archived.slug));
    assert.ok(recommendations.body.data.every(item=>item.contentType==='article'));
    assert.equal(new Set(slugs).size,slugs.length);
    assert.deepEqual((await request(app).get('/api/v1/articles?tag=nw06-tag-not-found').expect(200)).body.data,[]);
  });

  await t.test('NW07 editorial profiles are opt-in, public, article-only and projected',async()=>{
    const Project=(await import('../../src/modules/projects/project.model.js')).default;
    const Tag=(await import('../../src/modules/taxonomy/tag.model.js')).default;
    const tag=await Tag.create({name:'NW07 dự án',slug:'nw07-project-topic'});
    const [active,hidden,legacy]=await Project.create([
      {name:'NW07 hồ sơ công khai',slug:'nw07-profile',isPublic:true,editorialTagId:tag._id,editorialSummary:'Mô tả đã biên tập',risks:'private risk'},
      {name:'NW07 nội bộ',slug:'nw07-hidden',isPublic:false,editorialTagId:tag._id,editorialSummary:'Nội bộ'},
      {name:'NW07 tracker cũ',slug:'nw07-legacy',isPublic:true},
    ]);
    await Content.create([
      {authorId:userA._id,title:'NW07 public timeline story',slug:'nw07-public-story',contentType:'article',status:'published',visibility:'public',tagIds:[tag._id],publishedAt:new Date()},
      {authorId:userA._id,title:'NW07 private timeline story',slug:'nw07-private-story',contentType:'article',status:'published',visibility:'private',tagIds:[tag._id]},
      {authorId:userA._id,title:'NW07 archived story',slug:'nw07-community-story',contentType:'community',status:'published',visibility:'public',tagIds:[tag._id]},
    ]);
    const listing=await request(app).get('/api/v1/editorial-projects').expect(200);
    assert.ok(listing.body.data.some(item=>item.slug===active.slug));
    assert.ok(!listing.body.data.some(item=>[hidden.slug,legacy.slug].includes(item.slug)));
    const result=await request(app).get('/api/v1/editorial-projects/'+active.slug).expect(200);
    assert.equal(result.body.data.profile.summary,'Mô tả đã biên tập');
    assert.equal(result.body.data.profile.risks,undefined);
    assert.deepEqual(result.body.data.items.map(item=>item.slug),['nw07-public-story']);
    await request(app).get('/api/v1/editorial-projects/'+hidden.slug).expect(404);
    await request(app).get('/api/v1/editorial-projects/'+legacy.slug).expect(404);
    await Tag.updateOne({_id:tag._id},{$set:{isActive:false}});
    await request(app).get('/api/v1/editorial-projects/'+active.slug).expect(404);
  });

  await t.test('NW09 editorial desk scope and real permission guards',async()=>{
    const Role=(await import('../../src/modules/roles/role.model.js')).default;
    const Permission=(await import('../../src/modules/roles/permission.model.js')).default;
    const RolePermission=(await import('../../src/modules/roles/rolePermission.model.js')).default;
    const UserRole=(await import('../../src/modules/roles/userRole.model.js')).default;
    const role=await Role.create({name:'NW09 test editor',slug:'nw09-test-editor'});
    const permission=await Permission.findOneAndUpdate({slug:'edit_article'},{$setOnInsert:{name:'Edit article',slug:'edit_article'}},{upsert:true,new:true});
    await RolePermission.create({roleId:role._id,permissionId:permission._id});
    await UserRole.create({userId:userA._id,roleId:role._id});
    const item=await Content.create({authorId:userA._id,title:'NW09 draft article test',slug:'nw09-draft',contentType:'article',status:'draft',visibility:'public'});
    const live=await Content.create({authorId:userA._id,title:'NW09 published article test',slug:'nw09-live',contentType:'article',status:'published',visibility:'public',publishedAt:new Date()});
    try {
      await request(app).get('/api/v1/admin/articles/newsroom-overview').expect(401);
      await request(app).get('/api/v1/admin/articles/newsroom-overview').set(b).expect(403);
      const overview=await request(app).get('/api/v1/admin/articles/newsroom-overview').set(a).expect(200);
      assert.ok(overview.body.data.counts.draft>=1);
      await request(app).patch('/api/v1/admin/articles/'+item._id+'/metadata').set(a).send({status:'pending_review'}).expect(200);
      await request(app).patch('/api/v1/admin/articles/'+item._id+'/metadata').set(a).send({status:'approved'}).expect(403);
      await request(app).patch('/api/v1/admin/articles/'+item._id+'/metadata').set(a).send({status:'scheduled',scheduledAt:new Date(Date.now()+3600000)}).expect(403);
      await request(app).patch('/api/v1/admin/articles/'+live._id+'/metadata').set(a).send({status:'draft'}).expect(403);
      await request(app).patch('/api/v1/admin/articles/'+live._id+'/metadata').set(a).send({visibility:'private'}).expect(403);
      await request(app).patch('/api/v1/admin/articles/'+live._id+'/metadata').set(a).send({sourceNote:'Updated source note'}).expect(200);
      assert.equal((await Content.findById(live._id)).status,'published');
      const Log=(await import('../../src/modules/system/adminActivityLog.model.js')).default;
      assert.ok(await Log.exists({targetId:item._id,action:'article.metadata.update','newData.status':'pending_review'}));
    } finally {await UserRole.deleteMany({roleId:role._id});await RolePermission.deleteMany({roleId:role._id});await Role.deleteOne({_id:role._id});}
  });
  await t.test('NW09 scheduled publish is atomic, does not publish future posts or archived module',async()=>{
    const {publishScheduledContent}=await import('../../src/jobs/publishScheduledContent.job.js');
    const base={authorId:userA._id,status:'scheduled'};
    const [due,future,legacy]=await Content.create([
      {...base,title:'NW09 due article',slug:'nw09-due',contentType:'article',scheduledAt:new Date(Date.now()-1000)},
      {...base,title:'NW09 future article',slug:'nw09-future',contentType:'article',scheduledAt:new Date(Date.now()+3600000)},
      {...base,title:'NW09 archived due',slug:'nw09-legacy',contentType:'community',scheduledAt:new Date(Date.now()-1000)},
    ]);
    await Promise.all([publishScheduledContent({articleOnly:true}),publishScheduledContent({articleOnly:true})]);
    const result=await Content.findById(due._id);
    assert.equal(result.status,'published');assert.equal(result.scheduledAt,null);
    assert.equal((await Content.findById(future._id)).status,'scheduled');
    assert.equal((await Content.findById(legacy._id)).status,'scheduled');
    assert.equal(await Notification.countDocuments({targetId:due._id}),1);
  });

  await t.test('NW10 approved editorial records only; history retained and article binding enforced',async()=>{
    const {submitEditorialRecord,reviewEditorialRecord,publicEditorialRecords}=await import('../../src/modules/articles/article.editorialRecord.service.js');
    const Record=(await import('../../src/modules/articles/article.editorialRecord.model.js')).default;
    const item=await Content.create({authorId:userA._id,title:'NW10 editorial correction test',slug:'nw10-correction',contentType:'article',status:'published',visibility:'public',publishedAt:new Date()});
    const row=await submitEditorialRecord(item._id,userA._id,{kind:'correction',text:'Đính chính thông tin đã đăng.'});
    await request(app).post('/api/v1/admin/articles/'+item._id+'/editorial-records').set(b).send({kind:'correction',text:'Unauthorized correction'}).expect(403);
    assert.deepEqual(await publicEditorialRecords(item._id),[]);
    await reviewEditorialRecord(item._id,row._id,userA._id,'approved');
    const result=await publicEditorialRecords(item._id);
    assert.equal(result.length,1);assert.equal(result[0].text,'Đính chính thông tin đã đăng.');
    assert.equal(result[0].submittedBy,undefined);assert.equal(result[0].reviewedBy,undefined);
    await assert.rejects(()=>reviewEditorialRecord(item._id,row._id,userA._id,'rejected'),e=>e.code==='EDITORIAL_RECORD_CONFLICT');
    assert.equal((await Record.findById(row._id)).status,'approved');
    const pub=await request(app).get('/api/v1/articles/'+item.slug).expect(200);
    assert.equal(pub.body.data.editorialRecords.length,1);
  });
  await t.test('NW12 and NW13 actual Mongo API prevents archived moderation mutations',async()=>{
    const Role=(await import('../../src/modules/roles/role.model.js')).default;
    const Permission=(await import('../../src/modules/roles/permission.model.js')).default;
    const RolePermission=(await import('../../src/modules/roles/rolePermission.model.js')).default;
    const UserRole=(await import('../../src/modules/roles/userRole.model.js')).default;
    const role=await Role.create({name:'NW13 reviewer',slug:'nw13-reviewer'});
    for(const slug of ['approve_article','publish_article','moderate_property']){
      const permission=await Permission.findOneAndUpdate({slug},{$setOnInsert:{name:slug,slug}},{upsert:true,new:true});
      await RolePermission.create({roleId:role._id,permissionId:permission._id});
    }
    await UserRole.create({userId:userA._id,roleId:role._id});
    const [article,legacy]=await Content.create([
      {authorId:userA._id,title:'NW13 article review',slug:'nw13-review',contentType:'article',status:'pending_review',visibility:'public'},
      {authorId:userA._id,title:'NW13 old listing',slug:'nw13-old',contentType:'property',status:'pending_review',visibility:'public'},
    ]);
    try{
      const queue=await request(app).get('/api/v1/admin/moderation/queue').set(a).query({limit:100}).expect(200);
      assert.ok(queue.body.data.every(item=>item.contentType==='article'));
      assert.ok(queue.body.data.some(item=>String(item._id)===String(article._id)));
      const filtered=await request(app).get('/api/v1/admin/moderation/queue').set(a).query({type:'property'}).expect(200);
      assert.deepEqual(filtered.body.data,[]);
      await request(app).post('/api/v1/admin/contents/'+legacy._id+'/approve').set(a).send({publishNow:true}).expect(404);
      await request(app).patch('/api/v1/admin/contents/property/'+legacy._id+'/status').set(a).send({status:'published'}).expect(404);
      await request(app).get('/api/v1/admin/contents/property/'+legacy._id).set(a).expect(200);
      await request(app).post('/api/v1/admin/contents/'+article._id+'/approve').set(a).send({publishNow:false}).expect(200);
      await request(app).post('/api/v1/admin/contents/'+article._id+'/approve').set(a).send({publishNow:true}).expect(409);
      assert.equal((await Content.findById(legacy._id)).status,'pending_review');
      assert.equal((await Content.findById(article._id)).status,'approved');
    }finally{await UserRole.deleteMany({roleId:role._id});await RolePermission.deleteMany({roleId:role._id});await Role.deleteOne({_id:role._id});}
  });

});
