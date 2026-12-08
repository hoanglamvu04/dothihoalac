import Content from '../contents/content.model.js';
import { env } from '../../config/env.js';
export async function newsroomOverview(now=new Date()) {
  const filter={contentType:'article',deletedAt:null};
  const [rows,due,pinned,upcoming]=await Promise.all([
    Content.aggregate([{$match:filter},{$group:{_id:'$status',count:{$sum:1}}}]).option({maxTimeMS:8000}),
    Content.countDocuments({...filter,status:'scheduled',scheduledAt:{$lte:now}}).maxTimeMS(8000),
    Content.countDocuments({...filter,status:'published',visibility:'public',isFeatured:true}).maxTimeMS(8000),
    Content.find({...filter,status:'scheduled',scheduledAt:{$gt:now}}).sort({scheduledAt:1,_id:1}).limit(6).select('title scheduledAt status').maxTimeMS(8000).lean(),
  ]);
  const counts=Object.fromEntries(rows.map(row=>[row._id,row.count]));
  return {counts,total:rows.reduce((sum,row)=>sum+row.count,0),due,pinned,upcoming,schedulerConfigured:Boolean(env.SCHEDULER_ENABLED)};
}
