import { search } from './search.service.js';
import { suggestSearch } from './search.suggestions.js';
import { recordSearchActivity } from '../../services/userActivity.service.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { publicNewsSearchQuery } from '../../utils/newsroomPublicPolicy.js';

export async function run(req, res) {
  const query = publicNewsSearchQuery(req.query);
  const r = await search(query, { articleOnly: true });

  // A user-requested preview of saved filters should not create another
  // search-history event. Ordinary user-initiated search history is unchanged.
  if (req.user && req.query.preview !== 'saved-search' && String(req.query.q || '').trim()) {
    await recordSearchActivity(req.user._id, query).catch(() => null);
  }

  return sendSuccess(res, {
    data: {
      contents: r.items,
      users: r.users,
      areas: r.areas,
      facets: r.facets,
      sort: r.sort,
      suggestion: r.suggestion || null,
    },
    meta: r.meta,
  });
}

export async function suggest(req, res) {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { data: await suggestSearch(req.query.q, { articleOnly: true }) });
}
