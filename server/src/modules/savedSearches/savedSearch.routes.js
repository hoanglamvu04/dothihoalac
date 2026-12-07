import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../../utils/apiResponse.js';
import * as service from './savedSearch.service.js';

const router = Router();
router.use(requireAuth);
const scope = { articleOnly: true };
router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
router.get('/', asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: await service.listSavedSearches(req.user._id, scope) });
}));
router.post('/', asyncHandler(async (req, res) => {
  return sendCreated(res, await service.createSavedSearch(req.user._id, req.body, scope), 'Đã lưu tìm kiếm.');
}));
router.patch('/:id', asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    data: await service.setSavedSearchActive(req.user._id, req.params.id, req.body?.isActive, scope),
  });
}));
router.delete('/:id', asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: await service.deleteSavedSearch(req.user._id, req.params.id, scope) });
}));
export default router;
