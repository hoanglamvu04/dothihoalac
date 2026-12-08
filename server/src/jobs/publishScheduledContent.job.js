import Content from '../modules/contents/content.model.js';
import { createNotification } from '../services/notification.service.js';
import { NOTIFICATION_TYPES } from '../constants/notificationTypes.js';
import { logger } from '../config/logger.js';

export async function publishScheduledContent({ articleOnly = false } = {}) {
  const now=new Date();
  const filter={status:'scheduled',...(articleOnly?{contentType:'article'}:{}),scheduledAt:{$lte:now,$ne:null},deletedAt:null};
  let count=0;
  // Bound each run; atomic due-date check prevents stale claims from publishing
  // an article that another editor has moved to a later date or withdrawn.
  for(let index=0;index<100;index++){
    const content=await Content.findOneAndUpdate(filter,{$set:{status:'published',publishedAt:now,scheduledAt:null}},{sort:{scheduledAt:1,_id:1},new:true}).select('_id authorId title contentType slug publishedAt').lean();
    if(!content)break;
    count++;
    try {
      await createNotification({recipientId:content.authorId,notificationType:NOTIFICATION_TYPES.POST_PUBLISHED,targetType:'content',targetId:content._id,title:'Nội dung đã được xuất bản theo lịch',message:content.title,payload:{contentType:content.contentType,slug:content.slug},dedupeKey:'scheduled-published:'+content._id+':'+content.publishedAt.toISOString()});
    } catch(error) { logger.error({err:error,contentId:content._id},'Scheduled article published; notification failed'); }
  }
  if(count)logger.info({count},'Published scheduled content');
  return count;
}
