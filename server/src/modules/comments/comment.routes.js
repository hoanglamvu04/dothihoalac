import { Router } from 'express';
import * as c from './comment.controller.js';
import {
  optionalAuth,
  requireAuth,
} from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  listSchema,
  createSchema,
  updateSchema,
  idSchema,
} from './comment.validation.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { requireNewsroomTarget } from '../../middlewares/newsroomInteraction.middleware.js';

const r = Router();
const articleTarget = requireNewsroomTarget(req => ({ type: 'content', id: req.params.contentId }));
const editableComment = requireNewsroomTarget(req => ({ type: 'comment', id: req.params.id }), { editableComment: true });

r.get(
  '/contents/:contentId/comments',
  optionalAuth,
  validate(listSchema),
  articleTarget,
  asyncHandler(c.list),
);

r.post(
  '/contents/:contentId/comments',
  requireAuth,
  validate(createSchema),
  articleTarget,
  asyncHandler(c.create),
);

r.patch(
  '/comments/:id',
  requireAuth,
  validate(updateSchema),
  editableComment,
  asyncHandler(c.update),
);

r.delete(
  '/comments/:id',
  requireAuth,
  validate(idSchema),
  editableComment,
  asyncHandler(c.remove),
);

export default r;
