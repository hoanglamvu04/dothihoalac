import * as service from './taxonomy.service.js';
import Content from '../contents/content.model.js';
import { sendCreated, sendSuccess } from '../../utils/apiResponse.js';

async function publicCategories(query = {}) {
  if (query.scope && !['article','all'].includes(query.scope)) return [];
  const categories = await service.list('categories', { scope: 'article' });
  return query.parentId ? categories.filter(item => String(item.parentId || '') === String(query.parentId)) : categories;
}
async function publicAreas(query = {}) {
  const areas = await service.list('areas', {});
  return query.parentId ? areas.filter(item => String(item.parentId || '') === String(query.parentId)) : areas;
}
async function publicArticleTags() {
  const [tags, counts] = await Promise.all([
    service.list('tags', {}),
    Content.aggregate([
      { $match: { contentType: 'article', status: 'published', visibility: 'public', deletedAt: null } },
      { $unwind: '$tagIds' },
      { $group: { _id: '$tagIds', count: { $sum: 1 } } },
    ]).option({ maxTimeMS: 8000 }),
  ]);
  const map = new Map(counts.map(row => [String(row._id), row.count]));
  // Preserve active shared tags as editorial choices; never expose counts from legacy content.
  return tags.map(tag => ({ ...tag, usageCount: map.get(String(tag._id)) || 0 }))
    .sort((a,b) => b.usageCount - a.usageCount || a.name.localeCompare(b.name, 'vi'));
}
export const bootstrap = async (req, res) => {
  const [categories, areas, tags] = await Promise.all([publicCategories(), publicAreas(), publicArticleTags()]);
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { data: { categories, areas, tags } });
};
export const categories = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { data: await publicCategories(req.query) });
};
export const tags = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { data: await publicArticleTags() });
};
export const areas = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { data: await publicAreas(req.query) });
};

export function admin(type) {
  return {
    list: async (req, res) =>
      sendSuccess(res, { data: await service.listAdmin(type, req.query) }),
    create: async (req, res) =>
      sendCreated(res, await service.create(type, req.body)),
    update: async (req, res) =>
      sendSuccess(res, {
        data: await service.update(type, req.params.id, req.body),
      }),
    remove: async (req, res) =>
      sendSuccess(res, {
        data: await service.deactivate(type, req.params.id),
      }),
  };
}
