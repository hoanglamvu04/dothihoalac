import ApiError from '../../utils/ApiError.js';
import { PERMISSIONS } from '../../constants/permissions.js';

export function assertEditorialWorkflow(permissions=[],current=null,data={},now=Date.now()) {
  const has=permission=>permissions.includes(permission);
  const publish=has(PERMISSIONS.PUBLISH_ARTICLE)||has(PERMISSIONS.MANAGE_SYSTEM);
  const approve=publish||has(PERMISSIONS.APPROVE_ARTICLE);
  const status=data.status;
  const live=['scheduled','published'].includes(current?.status);
  const liveMutation=live&&((status!==undefined&&status!==current.status)||(data.visibility!==undefined&&data.visibility!==current.visibility)||(data.isFeatured!==undefined&&data.isFeatured!==Boolean(current.isFeatured)));
  if((['scheduled','published'].includes(status)||liveMutation)&&!publish)
    throw new ApiError(403,'Cần quyền xuất bản để lên lịch, đổi hiển thị hoặc thay trạng thái bài đang phát hành.','ARTICLE_PUBLISH_FORBIDDEN');
  if(['approved','needs_revision','rejected'].includes(status)&&!approve)
    throw new ApiError(403,'Bạn không có quyền duyệt hoặc trả bài.','ARTICLE_APPROVE_FORBIDDEN');
  if(status==='scheduled'){
    const date=data.scheduledAt?new Date(data.scheduledAt):null;
    if(!date||!Number.isFinite(date.getTime())||date.getTime()<=now)
      throw new ApiError(422,'Thời gian lên lịch phải ở tương lai.','ARTICLE_SCHEDULE_FUTURE_REQUIRED');
  }
}
export function editorialAuditShape(item={}) {
  return {status:item.status,visibility:item.visibility,isFeatured:Boolean(item.isFeatured),scheduledAt:item.scheduledAt||null,articleType:item.article?.articleType||null,presentationFormat:item.article?.presentation?.format||'standard'};
}
