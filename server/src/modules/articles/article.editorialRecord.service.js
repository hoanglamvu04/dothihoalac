import mongoose from 'mongoose';
import Content from '../contents/content.model.js';
import Record from './article.editorialRecord.model.js';
import ApiError from '../../utils/ApiError.js';
import { isArchivedInternalHref } from '../../utils/newsroomPublicPolicy.js';

export function safeRecordSource(value) {
  if(!value)return '';
  try {
    const url=new URL(value);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||isArchivedInternalHref(url.href))return '';
    return url.href;
  } catch{return '';}
}
async function article(id,requirePublished=false) {
  if(!mongoose.isValidObjectId(id))throw new ApiError(400,'ID bài viết không hợp lệ.','INVALID_ARTICLE_ID');
  const item=await Content.findOne({_id:id,contentType:'article',deletedAt:null,...(requirePublished?{status:'published',visibility:'public'}:{})}).select('_id').lean();
  if(!item)throw new ApiError(404,'Không tìm thấy bài viết phù hợp.','ARTICLE_NOT_FOUND');
  return item;
}
export async function listEditorialRecords(id) {
  await article(id);
  return Record.find({contentId:id}).sort({createdAt:-1,_id:-1}).limit(100).lean();
}
export async function submitEditorialRecord(id,actor,data) {
  await article(id,data.kind==='correction');
  const sourceUrl=safeRecordSource(data.sourceUrl);
  if(data.sourceUrl&&!sourceUrl)throw new ApiError(422,'Liên kết nguồn không hợp lệ.','EDITORIAL_SOURCE_INVALID');
  if(data.kind==='source_review'&&!sourceUrl)throw new ApiError(422,'Cần đường dẫn nguồn để kiểm chứng.','EDITORIAL_SOURCE_REQUIRED');
  return Record.create({contentId:id,kind:data.kind,text:data.text,sourceUrl,submittedBy:actor,status:'pending'});
}
export async function reviewEditorialRecord(id,recordId,actor,status) {
  await article(id);
  if(!mongoose.isValidObjectId(recordId))throw new ApiError(400,'ID bản ghi không hợp lệ.','EDITORIAL_RECORD_INVALID');
  const match=await Record.findOne({_id:recordId,contentId:id,status:'pending'}).lean();
  if(!match)throw new ApiError(409,'Bản ghi không còn chờ duyệt.','EDITORIAL_RECORD_CONFLICT');
  if(match.kind==='correction'&&status==='approved')await article(id,true);
  const row=await Record.findOneAndUpdate({_id:recordId,contentId:id,status:'pending'},{$set:{status,reviewedBy:actor,reviewedAt:new Date()}},{new:true}).lean();
  if(!row)throw new ApiError(409,'Bản ghi đã được xử lý.','EDITORIAL_RECORD_CONFLICT');
  return row;
}
export async function publicEditorialRecords(contentId) {
  const rows=await Record.find({contentId,status:'approved'}).sort({reviewedAt:-1,_id:-1}).limit(30).select('kind text sourceUrl reviewedAt').lean();
  return rows.map(({kind,text,sourceUrl,reviewedAt})=>({kind,text,sourceUrl:safeRecordSource(sourceUrl),reviewedAt}));
}
