import Content from '../modules/contents/content.model.js';
import Comment from '../modules/comments/comment.model.js';
import ApiError from '../utils/ApiError.js';

// Scope public interactions independently from legacy service and admin routes.
export const publicArticleFilter = Object.freeze({
  contentType: 'article', status: 'published', visibility: 'public', deletedAt: null,
});

function notFound() {
  return new ApiError(404, 'Không tìm thấy nội dung công khai.', 'NEWSROOM_TARGET_NOT_FOUND');
}

export async function assertNewsroomTarget(type, id, { editableComment = false } = {}) {
  if (typeof id !== 'string' || !/^[0-9a-f]{24}$/i.test(id)) throw notFound();
  let contentId = id;
  if (type === 'comment') {
    const comment = await Comment.findOne({
      _id: id, deletedAt: null,
      ...(editableComment ? { status: { $ne: 'deleted' } } : { status: 'published' }),
    }).select('contentId').lean();
    if (!comment?.contentId) throw notFound();
    contentId = comment.contentId;
  } else if (type !== 'content') {
    throw notFound();
  }
  if (!await Content.exists({ ...publicArticleFilter, _id: contentId })) throw notFound();
}

// Authorization, validation and ownership checks in existing routes still apply.
export function requireNewsroomTarget(resolve, options = {}) {
  return async (req, _res, next) => {
    try {
      const { type, id } = resolve(req);
      await assertNewsroomTarget(type, id, options);
      next();
    } catch (error) {
      next(error);
    }
  };
}
