import mongoose from 'mongoose';

import Content from '../contents/content.model.js';
import ContentBody from '../contents/contentBody.model.js';
import ContentRevision from '../contents/contentRevision.model.js';
import Media from '../media/media.model.js';
import Article from './article.model.js';
import ApiError from '../../utils/ApiError.js';
import { updateContentWithBody } from '../contents/content.service.js';
import { adminArticleDetail } from './article.admin.detail.service.js';
import { articleQualityChecks } from './article.quality.js';
import { normalizePresentation } from './article.presentation.js';

async function getArticleContent(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'ID bài viết không hợp lệ.', 'INVALID_ARTICLE_ID');
  }

  const content = await Content.findOne({
    _id: id,
    contentType: 'article',
    deletedAt: null,
  });

  if (!content) {
    throw new ApiError(404, 'Không tìm thấy bài viết.', 'ARTICLE_NOT_FOUND');
  }
  return content;
}

export async function articleQualityReport(id) {
  const content = await getArticleContent(id);
  const body = await ContentBody.findOne({ contentId: content._id }).lean();
  const inlineMediaIds = body?.inlineMediaIds || [];
  const referencedMediaIds = [
    content.thumbnailMediaId,
    ...inlineMediaIds,
  ].filter(Boolean);
  const activeMedia = referencedMediaIds.length
    ? await Media.find({
        _id: { $in: referencedMediaIds },
        deletedAt: null,
        status: 'active',
        resourceType: 'image',
      }).select('_id secureUrl url').lean()
    : [];

  const validMediaIds = new Set(
    activeMedia
      .filter((item) => Boolean(item.secureUrl || item.url))
      .map((item) => String(item._id)),
  );
  const validInlineCount = inlineMediaIds.filter((mediaId) =>
    validMediaIds.has(String(mediaId))).length;

  const report = articleQualityChecks({
    content,
    body,
    hasCover: Boolean(
      content.thumbnailMediaId &&
      validMediaIds.has(String(content.thumbnailMediaId)),
    ),
    validInlineCount,
    invalidInlineCount: inlineMediaIds.length - validInlineCount,
  });
  const article=await Article.findOne({contentId:content._id}).select('presentation').lean();
  if (article?.presentation) {
    try {
      const presentation=normalizePresentation(article.presentation);
      if(presentation.format==='photo'&&validInlineCount===0&&!report.checks.some(check=>check.code==='inactive_cover')) {
        report.checks.push({code:'photo_content',level:'warn',message:'Phóng sự ảnh nên có ảnh trong thân bài và chú thích riêng.'});report.warnings++;
      }
    } catch {
      report.checks.push({code:'media_rights',level:'block',message:'Kiểm tra nguồn, quyền sử dụng và liên kết video trong phần trình bày.'});report.blockers++;report.ready=false;
    }
  }
  return report;
}

export async function listArticleRevisions(id, limit = 25) {
  const content = await getArticleContent(id);
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 25));
  return ContentRevision.find({ contentId: content._id })
    .sort({ revisionNumber: -1 })
    .limit(safeLimit)
    .select('revisionNumber title summary changeNote changedBy createdAt')
    .populate('changedBy', 'displayName username')
    .lean();
}

export async function articleRevisionDetail(id, revisionNumber) {
  const content = await getArticleContent(id);
  const number = Number(revisionNumber);

  if (!Number.isInteger(number) || number < 1) {
    throw new ApiError(400, 'Số phiên bản không hợp lệ.', 'INVALID_REVISION');
  }

  const revision = await ContentRevision.findOne({
    contentId: content._id,
    revisionNumber: number,
  }).lean();

  if (!revision) {
    throw new ApiError(404, 'Không tìm thấy phiên bản.', 'REVISION_NOT_FOUND');
  }

  return revision;
}

/**
 * Only standalone unpublished articles can be rolled back in the CMS.
 * Google Docs remains the source of truth for linked documents; pretending to
 * restore the CMS would be overwritten during the next sync and be misleading.
 * Publish state and permissions are intentionally NOT restored.
 */
export async function restoreArticleRevision(id, revisionNumber, actorId) {
  const content = await getArticleContent(id);
  if (!['draft', 'needs_revision', 'rejected', 'approved'].includes(content.status)) {
    throw new ApiError(
      409,
      'Chỉ có thể khôi phục nội dung của bài chưa xuất bản.',
      'ARTICLE_REVISION_RESTORE_NOT_ALLOWED',
    );
  }

  const doc = await Article.findOne({ contentId: content._id })
    .select('googleDocId')
    .lean();

  if (doc?.googleDocId) {
    throw new ApiError(
      409,
      'Bài liên kết Google Docs phải dùng lịch sử phiên bản trong Google Docs để tránh ghi đè dữ liệu.',
      'ARTICLE_REVISION_GOOGLE_DOCS_SOURCE_OF_TRUTH',
    );
  }

  const revision = await articleRevisionDetail(id, revisionNumber);
  await updateContentWithBody(
    content,
    {
      title: revision.title,
      summary: revision.summary,
      bodyHtml: revision.bodyHtml,
    },
    actorId,
    'Khôi phục nội dung từ phiên bản #' + revision.revisionNumber,
  );

  return adminArticleDetail(content._id);
}
