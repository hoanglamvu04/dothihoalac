import { Router } from 'express';
import * as c from './lead.controller.js';
import { optionalAuth } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { createSchema } from './lead.validation.js';
import { assertNewsroomLead } from '../../utils/newsroomPublicPolicy.js';
import { assertNewsroomTarget } from '../../middlewares/newsroomInteraction.middleware.js';
import asyncHandler from '../../utils/asyncHandler.js';
const r = Router();
r.post('/', optionalAuth, validate(createSchema), asyncHandler(async (req, res) => {
  assertNewsroomLead(req.body);
  if (req.body.sourceContentId) await assertNewsroomTarget('content', req.body.sourceContentId);
  return c.create(req, res);
}));
// Legacy referral route stays in source via controller/service; not mounted in Newsroom.
export default r;
