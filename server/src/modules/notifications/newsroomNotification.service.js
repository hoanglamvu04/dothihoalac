import mongoose from 'mongoose';
import Notification from './notification.model.js';
import { NOTIFICATION_TYPES as N } from '../../constants/notificationTypes.js';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination.js';
import ApiError from '../../utils/ApiError.js';
import * as legacy from './notification.service.js';

const allowedTypes = [
  N.POST_APPROVED, N.POST_REJECTED, N.POST_NEEDS_REVISION, N.POST_PUBLISHED,
  N.NEW_REACTION, N.NEW_COMMENT, N.COMMENT_REPLY, N.MENTION, N.REPORT_RESOLVED,
  N.ACCOUNT_WARNING, N.SYSTEM_NOTICE, N.SAVED_SEARCH_MATCH,
];
const editorialTypes = [N.POST_APPROVED, N.POST_REJECTED, N.POST_NEEDS_REVISION, N.POST_PUBLISHED];
const safeAccountTypes = [N.ACCOUNT_WARNING, N.SYSTEM_NOTICE];
const notFound = () => new ApiError(404, 'Không tìm thấy thông báo.', 'NOTIFICATION_NOT_FOUND');

// Resolve actual references rather than trusting historical payload URLs or contentType.
// For reports, retain access to the resolution of an article report even after takedown.
function articleNotificationPipeline(userId, extra = {}) {
  return [
    { $match: { recipientId: userId, deletedAt: null, notificationType: { $in: allowedTypes }, ...extra } },
    { $lookup: { from: 'reports', localField: 'targetId', foreignField: '_id', as: '_report' } },
    { $set: { _report: { $first: '$_report' } } },
    { $set: {
      _commentId: { $switch: { branches: [
        { case: { $eq: ['$targetType', 'comment'] }, then: '$targetId' },
        { case: { $and: [{ $eq: ['$targetType', 'report'] }, { $eq: ['$_report.targetType', 'comment'] }, { $eq: ['$_report.reporterId', userId] }] }, then: '$_report.targetId' },
      ], default: null } },
    } },
    { $lookup: { from: 'comments', localField: '_commentId', foreignField: '_id', as: '_comment' } },
    { $set: { _comment: { $first: '$_comment' } } },
    { $set: {
      _articleId: { $switch: { branches: [
        { case: { $eq: ['$targetType', 'content'] }, then: '$targetId' },
        { case: { $and: [{ $eq: ['$targetType', 'report'] }, { $eq: ['$_report.targetType', 'content'] }, { $eq: ['$_report.reporterId', userId] }] }, then: '$_report.targetId' },
        { case: { $ne: [{ $ifNull: ['$_commentId', null] }, null] }, then: '$_comment.contentId' },
      ], default: null } },
    } },
    { $lookup: { from: 'contents', localField: '_articleId', foreignField: '_id', as: '_article' } },
    { $set: { _article: { $first: '$_article' } } },
    { $set: {
      _public: { $and: [
        { $eq: ['$_article.contentType', 'article'] }, { $eq: ['$_article.status', 'published'] },
        { $eq: ['$_article.visibility', 'public'] }, { $eq: [{ $ifNull: ['$_article.deletedAt', null] }, null] },
      ] },
    } },
    { $match: { $expr: { $or: [
      { $and: [{ $in: ['$notificationType', safeAccountTypes] }, { $in: [{ $ifNull: ['$targetType', ''] }, ['', 'user', 'system']] }] },
      { $and: [{ $eq: ['$notificationType', N.REPORT_RESOLVED] }, { $eq: ['$targetType', 'report'] }, { $eq: ['$_report.reporterId', userId] }, { $eq: ['$_article.contentType', 'article'] }] },
      { $and: [{ $in: ['$notificationType', editorialTypes] }, { $eq: ['$_article.contentType', 'article'] }, { $eq: ['$_article.authorId', userId] }, { $eq: ['$targetType', 'content'] }] },
      { $and: ['$_public', { $or: [
        { $eq: ['$targetType', 'content'] },
        { $and: [{ $eq: ['$targetType', 'comment'] }, { $eq: ['$_comment.status', 'published'] }, { $eq: [{ $ifNull: ['$_comment.deletedAt', null] }, null] }] },
      ] }] },
    ] } } },
  ];
}
function extraFilter(q) {
  const extra = {};
  if (q.unread === 'true') extra.readAt = null;
  if (q.type) extra.notificationType = allowedTypes.includes(q.type) ? q.type : { $in: [] };
  return extra;
}
function toPublicNotification(item) {
  const slug = item._public && item._article?.slug;
  const url = slug ? '/tin-tuc/' + encodeURIComponent(slug) : '/tai-khoan/thong-bao';
  return {
    _id: item._id, type: item.notificationType, notificationType: item.notificationType,
    title: item.title, message: item.message, actorId: item.actorId,
    createdAt: item.createdAt, updatedAt: item.updatedAt, readAt: item.readAt, url,
  };
}
export async function listNewsroomNotifications(userId, q) {
  const { page, limit, skip } = parsePagination(q);
  const [result] = await Notification.aggregate([
    ...articleNotificationPipeline(userId, extraFilter(q)),
    { $facet: {
      items: [
        { $sort: { createdAt: -1, _id: -1 } }, { $skip: skip }, { $limit: limit },
        { $project: { notificationType: 1, title: 1, message: 1, actorId: 1, createdAt: 1, updatedAt: 1, readAt: 1, _public: 1, '_article.slug': 1 } },
      ],
      total: [{ $count: 'count' }],
    } },
  ]).option({ maxTimeMS: 8000 });
  const rows = result?.items || [];
  await Notification.populate(rows, { path: 'actorId', select: 'username displayName' });
  return { items: rows.map(toPublicNotification), meta: buildPaginationMeta({ page, limit, total: result?.total?.[0]?.count || 0 }) };
}
export async function newsroomUnreadCount(userId) {
  const [result] = await Notification.aggregate([
    ...articleNotificationPipeline(userId, { readAt: null }), { $count: 'count' },
  ]).option({ maxTimeMS: 8000 });
  return result?.count || 0;
}
async function eligibleId(userId, id) {
  if (typeof id !== 'string' || !/^[0-9a-f]{24}$/i.test(id)) throw notFound();
  const [row] = await Notification.aggregate([
    ...articleNotificationPipeline(userId, { _id: new mongoose.Types.ObjectId(id) }),
    { $project: { _id: 1 } },
  ]).option({ maxTimeMS: 8000 });
  if (!row) throw notFound();
}
export async function readNewsroomNotification(userId, id) {
  await eligibleId(userId, id);
  const row = await legacy.readOne(userId, id);
  return { _id: row._id, readAt: row.readAt };
}
export async function removeNewsroomNotification(userId, id) {
  await eligibleId(userId, id);
  const row = await legacy.remove(userId, id);
  return { _id: row._id, deletedAt: row.deletedAt };
}
export async function readAllNewsroomNotifications(userId) {
  // Select only visible notification IDs; do not mark archived history as read.
  const cursor = Notification.aggregate([
    ...articleNotificationPipeline(userId, { readAt: null }),
    { $project: { _id: 1 } },
  ]).option({ maxTimeMS: 15000 }).cursor({ batchSize: 200 });
  let ids = [], updated = 0;
  async function flush() {
    if (!ids.length) return;
    const result = await Notification.updateMany({ _id: { $in: ids }, recipientId: userId, readAt: null, deletedAt: null }, { $set: { readAt: new Date() } });
    updated += result.modifiedCount;
    ids = [];
  }
  try {
    for await (const row of cursor) {
      ids.push(row._id);
      if (ids.length >= 200) await flush();
    }
    await flush();
  } finally {
    await cursor.close();
  }
  return { updated };
}
export async function newsroomPreferences(userId) {
  return (await legacy.getPreferences(userId)).filter(item => allowedTypes.includes(item.notificationType));
}
export async function updateNewsroomPreferences(userId, items) {
  const checked = legacy.validateNotificationPreferences(items);
  if (checked.some(item => !allowedTypes.includes(item.notificationType))) throw new ApiError(422, 'Loại thông báo đã ngừng hoạt động.', 'NOTIFICATION_PREFERENCES_INVALID');
  return (await legacy.updatePreferences(userId, checked)).filter(item => allowedTypes.includes(item.notificationType));
}
