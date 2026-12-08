import { Router } from 'express';
import { z } from 'zod';
import Project from './project.model.js';
import Tag from '../taxonomy/tag.model.js';
import { listPublicArticles } from '../articles/article.publicList.service.js';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { validate } from '../../middlewares/validate.middleware.js';
import asyncHandler from '../../utils/asyncHandler.js';
import ApiError from '../../utils/ApiError.js';

const router=Router();
const empty=z.object({}).passthrough();
const pageQuery=z.object({page:z.string().regex(/^\d{1,5}$/).optional()}).strip();
const base={isPublic:true,deletedAt:null,editorialTagId:{$ne:null},editorialSummary:{$type:'string',$ne:''}};
const projection='name slug editorialSummary editorialTagId';
const profile=item=>({name:item.name,slug:item.slug,summary:item.editorialSummary,topic:{name:item.editorialTagId.name,slug:item.editorialTagId.slug}});
async function filter() {
  const active=await Tag.distinct('_id',{isActive:true}).maxTimeMS(8000);
  return {...base,editorialTagId:{$in:active}};
}
router.get('/',validate(z.object({body:empty,params:empty,query:pageQuery})),asyncHandler(async(req,res)=>{
  const {page,limit,skip}=parsePagination({page:req.validated.query.page,limit:12});
  const match=await filter();
  const [items,total]=await Promise.all([
    Project.find(match).select(projection).sort({isFeatured:-1,sortOrder:-1,name:1,_id:1}).skip(skip).limit(limit).maxTimeMS(8000).populate({path:'editorialTagId',match:{isActive:true},select:'name slug'}).lean(),
    Project.countDocuments(match).maxTimeMS(8000),
  ]);
  res.set('Cache-Control','no-store');
  return sendSuccess(res,{data:items.filter(item=>item.editorialTagId).map(profile),meta:buildPaginationMeta({page,limit,total})});
}));
router.get('/:slug',validate(z.object({body:empty,params:z.object({slug:z.string().min(1).max(320)}),query:pageQuery})),asyncHandler(async(req,res)=>{
  const item=await Project.findOne({...await filter(),slug:req.params.slug.toLowerCase()}).select(projection).maxTimeMS(8000).populate({path:'editorialTagId',match:{isActive:true},select:'name slug'}).lean();
  if(!item?.editorialTagId)throw new ApiError(404,'Không tìm thấy hồ sơ biên tập.','EDITORIAL_PROFILE_NOT_FOUND');
  const result=await listPublicArticles({tag:item.editorialTagId.slug,page:req.validated.query.page,limit:'12'});
  res.set('Cache-Control','no-store');
  return sendSuccess(res,{data:{profile:profile(item),items:result.items,meta:result.meta}});
}));
export default router;
