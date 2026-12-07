import Content from '../contents/content.model.js';
import ApiError from '../../utils/ApiError.js';
import { tokenSimilarity } from '../../utils/vietnameseSearch.js';

const publicFilter={contentType:'article',status:'published',visibility:'public',deletedAt:null};
const key=value=>String(value?._id||value||'');
function keys(primary,additional=[]) {
  return [...new Set([primary,...(Array.isArray(additional)?additional:[])].map(key).filter(Boolean))];
}
function shared(left,right) {
  const candidates=new Set(right);
  return left.filter(value=>candidates.has(value)).length;
}
function topicScore(source,candidate) {
  const category=shared(keys(source.primaryCategoryId,source.categoryIds),keys(candidate.primaryCategoryId,candidate.categoryIds))?5:0;
  const area=shared(keys(source.primaryAreaId,source.areaIds),keys(candidate.primaryAreaId,candidate.areaIds))?4:0;
  const tags=Math.min(3,shared(keys(null,source.tagIds),keys(null,candidate.tagIds)))*2;
  const similarity=tokenSimilarity(source.title,candidate.title);
  return category+area+tags+(similarity>=0.25?similarity*3:0);
}
const publishedTime=item=>{const value=Date.parse(item?.publishedAt||'');return Number.isFinite(value)?value:0;};
export function articleRelevance(source,candidate,now=Date.now()) {
  const days=Math.max(0,(now-publishedTime(candidate))/86400000);
  return topicScore(source,candidate)+2/(1+days/14);
}
export function rankRelatedArticles(source,candidates,now=Date.now(),limit=8) {
  const usedIds=new Set([key(source._id)]),usedSlugs=new Set([String(source.slug||'').toLowerCase()]);
  return candidates.filter(item=>item?.contentType==='article'&&item.slug&&item.title&&topicScore(source,item)>0)
    .map(item=>({item,score:articleRelevance(source,item,now)}))
    .sort((a,b)=>b.score-a.score||publishedTime(b.item)-publishedTime(a.item)||key(a.item._id).localeCompare(key(b.item._id)))
    .filter(({item})=>{
      const id=key(item._id),slug=String(item.slug).toLowerCase();
      if(usedIds.has(id)||usedSlugs.has(slug))return false;
      usedIds.add(id);usedSlugs.add(slug);return true;
    }).slice(0,limit).map(({item})=>item);
}
export async function relatedArticles(slug) {
  const source=await Content.findOne({...publicFilter,slug:String(slug).trim().toLowerCase()})
    .select('title slug primaryCategoryId categoryIds primaryAreaId areaIds tagIds').lean();
  if(!source)throw new ApiError(404,'Không tìm thấy bài viết.','ARTICLE_NOT_FOUND');
  const base={...publicFilter,_id:{$ne:source._id}};
  const categories=keys(source.primaryCategoryId,source.categoryIds),areas=keys(source.primaryAreaId,source.areaIds),tags=keys(null,source.tagIds);
  const matches=[];
  if(categories.length)matches.push({primaryCategoryId:{$in:categories}},{categoryIds:{$in:categories}});
  if(areas.length)matches.push({primaryAreaId:{$in:areas}},{areaIds:{$in:areas}});
  if(tags.length)matches.push({tagIds:{$in:tags}});
  // Bounded candidate pool includes real topics beyond the recent window.
  const find=filter=>Content.find(filter)
    .select('contentType title slug summary primaryCategoryId categoryIds primaryAreaId areaIds tagIds thumbnailMediaId publishedAt viewCount isSponsored')
    .sort({publishedAt:-1,_id:-1}).limit(100).maxTimeMS(8000)
    .populate('primaryCategoryId','name slug').populate('primaryAreaId','name slug')
    .populate({path:'thumbnailMediaId',match:{status:'active',deletedAt:null},select:'url secureUrl altText width height'}).lean();
  const [targeted,recent]=await Promise.all([matches.length?find({...base,$or:matches}):[],find(base)]);
  return rankRelatedArticles(source,[...targeted,...recent]);
}
