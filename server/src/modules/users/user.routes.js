import { Router } from 'express';
import * as c from './user.controller.js';
import { requireAuth } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import asyncHandler from '../../utils/asyncHandler.js';
import {
  updateProfileSchema,
  changeUsernameSchema,
  sessionParamSchema,
} from './user.validation.js';

const r = Router();

r.get('/me/profile', requireAuth, asyncHandler(c.myProfile));
r.patch('/me/profile', requireAuth, validate(updateProfileSchema), asyncHandler(c.updateMyProfile));
r.patch(
  '/me/username',
  requireAuth,
  validate(changeUsernameSchema),
  asyncHandler(c.updateUsername),
);
r.get('/me/sessions', requireAuth, asyncHandler(c.sessions));
r.delete(
  '/me/sessions/:id',
  requireAuth,
  validate(sessionParamSchema),
  asyncHandler(c.revokeSession),
);
r.get('/me/posts', requireAuth, asyncHandler(c.myPosts));
// Legacy marketplace account view is unmounted; historical data stays in storage.
r.get('/me/bookmarks', requireAuth, asyncHandler(c.myBookmarks));
// Mixed report/activity listing routes are dormant; reports may still be submitted for articles.
// Keep the explicit search-history erasure endpoint for account privacy.
r.delete(
  '/me/activity/searches',
  requireAuth,
  asyncHandler(c.clearMySearchActivity),
);
// Public member profiles are archived; authenticated profile/security routes remain.

export default r;
