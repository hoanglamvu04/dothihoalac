import { Router } from 'express';
import { z } from 'zod';
import { listEditorialRecords,submitEditorialRecord,reviewEditorialRecord } from './article.editorialRecord.service.js';
import * as c from './article.controller.js';
import { articleSeoOverview } from './article.seo.service.js';
import { newsroomOverview } from './article.newsroomOverview.service.js';
import { requireAuth } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/role.middleware.js';
import { uploadSingleDocument } from '../../middlewares/upload.middleware.js';
import { PERMISSIONS } from '../../constants/permissions.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  articleBodySchema,
  articleBulkDeleteSchema,
  articleDeleteSchema,
  articleMetadataSchema,
  articleUrlImportSchema,
  articleUrlPreviewSchema,
} from './article.validation.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../../utils/apiResponse.js';
import { importAdminArticleDocument } from './article.documentImport.service.js';
import {
  importAdminArticleUrl,
  previewAdminArticleUrl,
} from './article.urlImport.service.js';
import {
  articleQualityReport,
  listArticleRevisions,
  articleRevisionDetail,
  restoreArticleRevision,
} from './article.editorSupport.service.js';

const r = Router();
const editorialReadPermissions = [
  PERMISSIONS.CREATE_ARTICLE,
  PERMISSIONS.EDIT_ARTICLE,
  PERMISSIONS.APPROVE_ARTICLE,
  PERMISSIONS.PUBLISH_ARTICLE,
  PERMISSIONS.MANAGE_SYSTEM,
];

r.use(requireAuth);

r.get('/', requirePermission(...editorialReadPermissions), asyncHandler(c.adminList));
r.get('/newsroom-overview',requirePermission(...editorialReadPermissions),asyncHandler(async(_req,res)=>{
  res.set('Cache-Control','private, no-store');
  return sendSuccess(res,{data:await newsroomOverview()});
}));
r.get(
  '/seo/overview',
  requirePermission(...editorialReadPermissions),
  asyncHandler(async (req, res) => sendSuccess(res, {
    data: await articleSeoOverview(req.query),
  })),
);

r.get(
  '/:id/quality',
  requirePermission(...editorialReadPermissions),
  asyncHandler(async (req, res) => sendSuccess(res, {
    data: await articleQualityReport(req.params.id),
  })),
);

r.get(
  '/:id/revisions',
  requirePermission(...editorialReadPermissions),
  asyncHandler(async (req, res) => sendSuccess(res, {
    data: await listArticleRevisions(req.params.id, req.query.limit),
  })),
);

r.get(
  '/:id/revisions/:version',
  requirePermission(...editorialReadPermissions),
  asyncHandler(async (req, res) => sendSuccess(res, {
    data: await articleRevisionDetail(req.params.id, req.params.version),
  })),
);

r.post(
  '/:id/revisions/:version/restore',
  requirePermission(PERMISSIONS.EDIT_ARTICLE, PERMISSIONS.MANAGE_SYSTEM),
  asyncHandler(async (req, res) => sendSuccess(res, {
    data: await restoreArticleRevision(
      req.params.id,
      req.params.version,
      req.user._id,
    ),
    message: 'Đã khôi phục nội dung phiên bản trước.',
  })),
);

const recordId=z.string().regex(/^[a-f0-9]{24}$/i);
const recordParams=z.object({id:recordId});
const recordQuery=z.object({}).passthrough();
r.get('/:id/editorial-records',requirePermission(...editorialReadPermissions),asyncHandler(async(req,res)=>{
  res.set('Cache-Control','private, no-store');
  return sendSuccess(res,{data:await listEditorialRecords(req.params.id)});
}));
r.post('/:id/editorial-records',requirePermission(PERMISSIONS.EDIT_ARTICLE,PERMISSIONS.APPROVE_ARTICLE,PERMISSIONS.PUBLISH_ARTICLE,PERMISSIONS.MANAGE_SYSTEM),validate(z.object({params:recordParams,query:recordQuery,body:z.object({kind:z.enum(['source_review','correction']),text:z.string().trim().min(10).max(2000),sourceUrl:z.string().trim().max(2000).optional()})})),asyncHandler(async(req,res)=>sendCreated(res,await submitEditorialRecord(req.params.id,req.user._id,req.body))));
r.patch('/:id/editorial-records/:recordId',requirePermission(PERMISSIONS.PUBLISH_ARTICLE,PERMISSIONS.MANAGE_SYSTEM),validate(z.object({params:recordParams.extend({recordId}),query:recordQuery,body:z.object({status:z.enum(['approved','rejected'])})})),asyncHandler(async(req,res)=>sendSuccess(res,{data:await reviewEditorialRecord(req.params.id,req.params.recordId,req.user._id,req.body.status)})));
r.get('/:id', requirePermission(...editorialReadPermissions), asyncHandler(c.adminDetail));
r.post(
  '/',
  requirePermission(PERMISSIONS.CREATE_ARTICLE, PERMISSIONS.MANAGE_SYSTEM),
  validate(articleBodySchema),
  asyncHandler(c.adminCreate),
);
r.post(
  '/import-document',
  requirePermission(PERMISSIONS.CREATE_ARTICLE, PERMISSIONS.MANAGE_SYSTEM),
  uploadSingleDocument,
  asyncHandler(async (req, res) => {
    const result = await importAdminArticleDocument(
      req.user._id,
      req.file,
    );

    return sendCreated(
      res,
      result,
      'Đã nhập tài liệu và tạo bản nháp Google Docs.',
    );
  }),
);
r.post(
  '/import-url/preview',
  requirePermission(PERMISSIONS.CREATE_ARTICLE, PERMISSIONS.MANAGE_SYSTEM),
  validate(articleUrlPreviewSchema),
  asyncHandler(async (req, res) => {
    const result = await previewAdminArticleUrl(req.body.url);

    return sendSuccess(res, {
      data: result,
      message: 'Đã phân tích URL bài viết.',
    });
  }),
);
r.post(
  '/import-url',
  requirePermission(PERMISSIONS.CREATE_ARTICLE, PERMISSIONS.MANAGE_SYSTEM),
  validate(articleUrlImportSchema),
  asyncHandler(async (req, res) => {
    const result = await importAdminArticleUrl(req.user._id, req.body);

    return sendCreated(
      res,
      result,
      'Đã nhập URL và tạo bản nháp Google Docs.',
    );
  }),
);
r.post(
  '/bulk-delete',
  requirePermission(PERMISSIONS.PUBLISH_ARTICLE, PERMISSIONS.MANAGE_SYSTEM),
  validate(articleBulkDeleteSchema),
  asyncHandler(c.adminBulkDelete),
);
r.delete(
  '/:id',
  requirePermission(PERMISSIONS.PUBLISH_ARTICLE, PERMISSIONS.MANAGE_SYSTEM),
  validate(articleDeleteSchema),
  asyncHandler(c.adminDelete),
);

/*
 * Google Docs giữ nội dung; endpoint này chỉ cập nhật metadata CMS
 * như loại tin, taxonomy, hiển thị, lịch đăng và ghi chú biên tập.
 */
r.patch(
  '/:id/metadata',
  requirePermission(
    PERMISSIONS.EDIT_ARTICLE,
    PERMISSIONS.APPROVE_ARTICLE,
    PERMISSIONS.PUBLISH_ARTICLE,
    PERMISSIONS.MANAGE_SYSTEM,
  ),
  validate(articleMetadataSchema),
  asyncHandler(c.adminUpdateMetadata),
);

r.patch(
  '/:id',
  requirePermission(PERMISSIONS.EDIT_ARTICLE, PERMISSIONS.MANAGE_SYSTEM),
  validate(articleBodySchema),
  asyncHandler(c.adminUpdate),
);

export default r;
