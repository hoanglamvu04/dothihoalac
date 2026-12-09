import { Router } from 'express';
import { admin } from './taxonomy.controller.js';
import { requireAuth } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/role.middleware.js';
import { PERMISSIONS } from '../../constants/permissions.js';
import asyncHandler from '../../utils/asyncHandler.js';
import ApiError from '../../utils/ApiError.js';
import {sendSuccess} from '../../utils/apiResponse.js';
import {writeAuditLog} from '../../services/audit.service.js';
import {readNewsroomCommunePlan,ensureNewsroomCommunes} from './newsroomCommune.service.js';

const router = Router();

router.use(
  requireAuth,
  requirePermission(PERMISSIONS.MANAGE_TAXONOMY, PERMISSIONS.MANAGE_SYSTEM),
);

// Both read and write are covered by the existing taxonomy/system permission gate.
router.get('/areas/newsroom-communes',asyncHandler(async (_req,res)=>{
  res.set('Cache-Control','no-store');
  return sendSuccess(res,{data:await readNewsroomCommunePlan()});
}));
router.post('/areas/newsroom-communes',asyncHandler(async (req,res)=>{
  if(req.body?.confirm!==true)throw new ApiError(422,'Cần xác nhận bổ sung các xã còn thiếu.','COMMUNE_CONFIRM_REQUIRED');
  const data=await ensureNewsroomCommunes({onCreated:record=>writeAuditLog({
    adminId:req.user._id,action:'taxonomy.newsroom-commune.create',targetType:'area',
    targetId:record.id,newData:{name:record.name,slug:record.slug,areaType:'commune'},ipAddress:req.ip,
  })});
  return sendSuccess(res,{data});
}));

for (const [type, path] of [
  ['categories', 'categories'],
  ['tags', 'tags'],
  ['areas', 'areas'],
]) {
  const controller = admin(type);

  router.get('/' + path, asyncHandler(controller.list));
  router.post('/' + path, asyncHandler(controller.create));
  router.patch('/' + path + '/:id', asyncHandler(controller.update));
  router.delete('/' + path + '/:id', asyncHandler(controller.remove));
}

export default router;
