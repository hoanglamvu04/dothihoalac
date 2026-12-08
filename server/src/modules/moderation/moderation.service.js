import Content from '../contents/content.model.js';
import { annotateModerationQueue } from './moderationRisk.service.js';
import User from '../users/user.model.js';
import Report from '../reports/report.model.js';
import ModerationAction from './moderationAction.model.js';
import UserViolation from './userViolation.model.js';
import LeadRequest from '../leads/leadRequest.model.js';
import Comment from '../comments/comment.model.js';
import UserRole from '../roles/userRole.model.js';
import Role from '../roles/role.model.js';
import {
  getUserAuthorization,
  STAFF_ROLE_SLUGS,
} from '../roles/role.service.js';
import { createNotification } from '../../services/notification.service.js';
import { NOTIFICATION_TYPES } from '../../constants/notificationTypes.js';
import { PERMISSIONS } from '../../constants/permissions.js';
import { ROLES } from '../../constants/roles.js';
import { writeAuditLog } from '../../services/audit.service.js';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination.js';
import { isVietnamesePhone, normalizePhone } from '../../utils/normalizePhone.js';
import ApiError from '../../utils/ApiError.js';

const transitionMap = {
  approve: 'approved',
  request_revision: 'needs_revision',
  reject: 'rejected',
  hide: 'hidden',
  restore: 'published',
};

const moderationPermissionByContentType = {
  community: PERMISSIONS.MODERATE_COMMUNITY,
  property: PERMISSIONS.MODERATE_PROPERTY,
  job: PERMISSIONS.MODERATE_JOB,
};

function hasPermission(auth, permission) {
  return Boolean(auth?.permissions?.includes(permission));
}

function allowedModerationContentTypes(auth) {
  const allowed = [];
  if (
    hasPermission(auth, PERMISSIONS.APPROVE_ARTICLE) ||
    hasPermission(auth, PERMISSIONS.PUBLISH_ARTICLE)
  ) {
    allowed.push('article');
  }
  Object.entries(moderationPermissionByContentType).forEach(([type, permission]) => {
    if (hasPermission(auth, permission)) allowed.push(type);
  });
  return allowed;
}

function assertContentActionPermission(auth, content, actionType) {
  let requiredPermission = moderationPermissionByContentType[content.contentType];

  if (content.contentType === 'article') {
    requiredPermission = ['hide', 'restore'].includes(actionType)
      ? PERMISSIONS.PUBLISH_ARTICLE
      : PERMISSIONS.APPROVE_ARTICLE;
  }

  if (!requiredPermission || !hasPermission(auth, requiredPermission)) {
    throw new ApiError(
      403,
      'Bạn không có quyền kiểm duyệt loại nội dung này.',
      'CONTENT_MODERATION_FORBIDDEN',
      { contentType: content.contentType, requiredPermission },
    );
  }
}

export async function dashboard({articleOnly=false}={}) {
  const [userCount, pendingContent, pendingReports, newLeads, comments] = await Promise.all([
    User.countDocuments({ deletedAt: null }),
    Content.countDocuments({ status: 'pending_review', deletedAt: null, ...(articleOnly?{contentType:'article'}:{}) }),
    Report.countDocuments({ status: 'pending' }),
    LeadRequest.countDocuments({ status: 'new' }),
    Comment.countDocuments({ status: 'published' }),
  ]);
  return { userCount, pendingContent, pendingReports, newLeads, comments };
}

export async function queue(q, auth,{articleOnly=false}={}) {
  const { page, limit, skip } = parsePagination(q);
  const allowedTypes = articleOnly ? (['approve_article','publish_article','manage_system'].some(permission=>hasPermission(auth,permission))?['article']:[]) : allowedModerationContentTypes(auth);

  if (!allowedTypes.length) {
    return { items: [], meta: buildPaginationMeta({ page, limit, total: 0 }) };
  }

  if (q.type && !allowedTypes.includes(q.type)) {
    return { items: [], meta: buildPaginationMeta({ page, limit, total: 0 }) };
  }

  const f = {
    status: 'pending_review',
    deletedAt: null,
    contentType: q.type || { $in: allowedTypes },
  };
  const [items, total] = await Promise.all([
    Content.find(f)
      .populate('authorId', 'username displayName emailVerifiedAt phoneVerifiedAt status')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Content.countDocuments(f),
  ]);
  return { items: await annotateModerationQueue(items, allowedTypes), meta: buildPaginationMeta({ page, limit, total }) };
}

export async function action(admin, auth, contentId, actionType, data, ip,{articleOnly=false}={}) {
  const content = await Content.findOne({_id:contentId,deletedAt:null,...(articleOnly?{contentType:'article'}:{})});
  if (!content) throw new ApiError(404, 'Không tìm thấy nội dung.', 'CONTENT_NOT_FOUND');

  if(articleOnly){
    const canPublish=hasPermission(auth,PERMISSIONS.PUBLISH_ARTICLE)||hasPermission(auth,PERMISSIONS.MANAGE_SYSTEM);
    const canApprove=canPublish||hasPermission(auth,PERMISSIONS.APPROVE_ARTICLE);
    if(!canApprove||((['hide','restore'].includes(actionType)||data.publishNow)&&!canPublish))throw new ApiError(403,'Bạn không có quyền kiểm duyệt hoặc xuất bản bài này.','CONTENT_MODERATION_FORBIDDEN');
    const expected=actionType==='hide'?'published':actionType==='restore'?'hidden':'pending_review';
    if(content.status!==expected)throw new ApiError(409,'Trạng thái bài đã thay đổi; hãy tải lại.','CONTENT_MODERATION_CONFLICT');
  }else assertContentActionPermission(auth, content, actionType);

  const oldStatus = content.status;
  const next = transitionMap[actionType];
  if (!next)
    throw new ApiError(422, 'Hành động kiểm duyệt không hợp lệ.', 'MODERATION_ACTION_INVALID');
  content.status = next;
  if (actionType === 'approve' && data.publishNow) {
    if (
      content.contentType === 'article' &&
      !hasPermission(auth, PERMISSIONS.PUBLISH_ARTICLE) && !(articleOnly&&hasPermission(auth,PERMISSIONS.MANAGE_SYSTEM))
    ) {
      throw new ApiError(
        403,
        'Bạn có thể duyệt bài nhưng không có quyền xuất bản ngay.',
        'ARTICLE_PUBLISH_FORBIDDEN',
      );
    }
    content.status = 'published';
    content.publishedAt = new Date();
  }
  if (actionType === 'restore' && !content.publishedAt) content.publishedAt = new Date();
  if(articleOnly){
    const changed=await Content.updateOne({_id:content._id,contentType:'article',deletedAt:null,status:oldStatus},{$set:{status:content.status,publishedAt:content.publishedAt||null,scheduledAt:null}});
    if(changed.matchedCount!==1)throw new ApiError(409,'Trạng thái bài đã thay đổi; hãy tải lại.','CONTENT_MODERATION_CONFLICT');
    content.scheduledAt=null;
  }else await content.save();
  await ModerationAction.create({
    targetType: 'content',
    targetId: contentId,
    actionType,
    reasonCode: data.reasonCode || '',
    note: data.note || '',
    performedBy: admin._id,
  });
  const notificationType =
    actionType === 'approve'
      ? NOTIFICATION_TYPES.POST_APPROVED
      : actionType === 'reject'
        ? NOTIFICATION_TYPES.POST_REJECTED
        : actionType === 'request_revision'
          ? NOTIFICATION_TYPES.POST_NEEDS_REVISION
          : NOTIFICATION_TYPES.SYSTEM_NOTICE;
  await createNotification({
    recipientId: content.authorId,
    actorId: admin._id,
    notificationType,
    targetType: 'content',
    targetId: contentId,
    title: data.note || `Trạng thái bài viết đã đổi thành ${content.status}`,
    payload: { oldStatus, newStatus: content.status },
  });
  await writeAuditLog({
    adminId: admin._id,
    action: `content.${actionType}`,
    targetType: 'content',
    targetId: contentId,
    oldData: { status: oldStatus },
    newData: { status: content.status },
    ipAddress: ip,
  });
  return content;
}

export async function users(q) {
  const { page, limit, skip } = parsePagination(q);
  const f = { deletedAt: null };
  if (q.status) f.status = q.status;
  if (q.q) {
    f.$or = [
      { email: new RegExp(q.q, 'i') },
      { username: new RegExp(q.q, 'i') },
      { displayName: new RegExp(q.q, 'i') },
      { phone: new RegExp(q.q, 'i') },
    ];
  }

  if (q.role) {
    const role = await Role.findOne({ slug: String(q.role).trim() }).select('_id').lean();
    if (!role) {
      return { items: [], meta: buildPaginationMeta({ page, limit, total: 0 }) };
    }
    const roleLinks = await UserRole.find({
      roleId: role._id,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    })
      .select('userId')
      .lean();
    f._id = { $in: roleLinks.map((link) => link.userId) };
  }

  const [items, total] = await Promise.all([
    User.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(f),
  ]);

  const userIds = items.map((item) => item._id);
  const activeRoleLinks = userIds.length
    ? await UserRole.find({
        userId: { $in: userIds },
        $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
      })
        .populate('roleId', 'slug name')
        .lean()
    : [];
  const rolesByUserId = new Map();
  activeRoleLinks.forEach((link) => {
    const key = String(link.userId);
    const list = rolesByUserId.get(key) || [];
    if (link.roleId?.slug) list.push(link.roleId.slug);
    rolesByUserId.set(key, list);
  });

  return {
    items: items.map((item) => ({
      ...item,
      roles: [...new Set(rolesByUserId.get(String(item._id)) || [])],
    })),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function updateUserStatus(admin, auth, userId, d, ip) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'Không tìm thấy người dùng.', 'USER_NOT_FOUND');

  const targetAuthorization = await getUserAuthorization(userId);
  const targetIsStaff = targetAuthorization.roles.some((role) => STAFF_ROLE_SLUGS.includes(role));
  const actorIsSystemAdmin = auth?.roles?.includes(ROLES.SYSTEM_ADMIN);

  if (targetIsStaff && !actorIsSystemAdmin) {
    throw new ApiError(
      403,
      'Chỉ System Admin mới được thay đổi trạng thái tài khoản nhân sự quản trị.',
      'STAFF_USER_MANAGEMENT_FORBIDDEN',
    );
  }

  if (
    String(admin._id) === String(userId) &&
    ['suspended', 'banned'].includes(d.status)
  ) {
    throw new ApiError(
      409,
      'Bạn không thể tự khóa tài khoản đang đăng nhập.',
      'SELF_BLOCK_FORBIDDEN',
    );
  }

  const oldData = {
    status: user.status,
    phone: user.phone || null,
    phoneVerifiedAt: user.phoneVerifiedAt || null,
  };

  if (d.status) {
    user.status = d.status;
  }

  if (d.phone !== undefined) {
    const normalizedPhone = normalizePhone(d.phone);

    if (normalizedPhone && !isVietnamesePhone(normalizedPhone)) {
      throw new ApiError(
        422,
        'Số điện thoại không đúng định dạng số di động Việt Nam.',
        'PHONE_INVALID',
      );
    }

    if (normalizedPhone) {
      const duplicated = await User.findOne({
        _id: { $ne: userId },
        phone: normalizedPhone,
        deletedAt: null,
      })
        .select('_id')
        .lean();

      if (duplicated) {
        throw new ApiError(
          409,
          'Số điện thoại này đã được dùng bởi tài khoản khác.',
          'PHONE_ALREADY_USED',
        );
      }
    }

    const phoneChanged = normalizedPhone !== (user.phone || null);
    user.phone = normalizedPhone || null;

    if (!normalizedPhone) {
      user.phoneVerifiedAt = null;
    } else if (d.phoneVerified !== undefined) {
      user.phoneVerifiedAt = d.phoneVerified ? new Date() : null;
    } else if (phoneChanged) {
      user.phoneVerifiedAt = null;
    }
  } else if (d.phoneVerified !== undefined) {
    if (d.phoneVerified && !user.phone) {
      throw new ApiError(
        422,
        'Phải có số điện thoại trước khi đánh dấu đã xác thực.',
        'PHONE_REQUIRED',
      );
    }
    user.phoneVerifiedAt = d.phoneVerified ? new Date() : null;
  }

  await user.save();

  if (d.violationType)
    await UserViolation.create({
      userId,
      violationType: d.violationType,
      severity: d.severity || 'medium',
      note: d.note || '',
      createdBy: admin._id,
    });

  const statusChanged = oldData.status !== user.status;
  if (statusChanged || d.violationType || d.note) {
    await createNotification({
      recipientId: userId,
      actorId: admin._id,
      notificationType: NOTIFICATION_TYPES.ACCOUNT_WARNING,
      targetType: 'user',
      targetId: userId,
      title: d.note || `Trạng thái tài khoản: ${user.status}`,
    });
  }

  await writeAuditLog({
    adminId: admin._id,
    action: 'user.update',
    targetType: 'user',
    targetId: userId,
    oldData,
    newData: {
      status: user.status,
      phone: user.phone || null,
      phoneVerifiedAt: user.phoneVerifiedAt || null,
    },
    ipAddress: ip,
  });
  return user;
}

export async function reports(q) {
  const { page, limit, skip } = parsePagination(q);
  const f = {};
  if (q.status) f.status = q.status;
  const [items, total] = await Promise.all([
    Report.find(f)
      .populate('reporterId assignedTo resolvedBy', 'username displayName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Report.countDocuments(f),
  ]);
  return { items, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function resolveReport(admin, id, d) {
  const report = await Report.findById(id);
  if (!report) throw new ApiError(404, 'Không tìm thấy báo cáo.', 'REPORT_NOT_FOUND');
  report.status = d.status;
  report.resolutionNote = d.resolutionNote || '';
  report.resolvedBy = admin._id;
  report.resolvedAt = new Date();
  await report.save();
  await createNotification({
    recipientId: report.reporterId,
    actorId: admin._id,
    notificationType: NOTIFICATION_TYPES.REPORT_RESOLVED,
    targetType: 'report',
    targetId: report._id,
    title: 'Báo cáo của bạn đã được xử lý',
    message: report.resolutionNote,
  });
  return report;
}
