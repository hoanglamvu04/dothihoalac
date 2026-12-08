import Content from '../contents/content.model.js';
import ContentBody from '../contents/contentBody.model.js';
import Article from './article.model.js';
import EditorialRecord from './article.editorialRecord.model.js';
import {parsePagination,buildPaginationMeta} from '../../utils/pagination.js';

export async function articleSitemapPage(query={}) {
  const {page,limit,skip}=parsePagination(query,{limit:100});
  const filter={contentType:'article',status:'published',visibility:'public',deletedAt:null};
  const [rows,total]=await Promise.all([
    Content.find(filter).select('slug title publishedAt isSponsored').sort({_id:1}).skip(skip).limit(limit).maxTimeMS(8000).lean(),
    Content.countDocuments(filter).maxTimeMS(8000),
  ]);
  const ids=rows.map(row=>row._id);
  const [bodies,articles,records]=await Promise.all([
    ContentBody.find({contentId:{$in:ids}}).select('contentId updatedAt').maxTimeMS(8000).lean(),
    Article.find({contentId:{$in:ids}}).select('contentId updatedAt articleType').maxTimeMS(8000).lean(),
    EditorialRecord.aggregate([{$match:{contentId:{$in:ids},status:'approved'}},{$group:{_id:'$contentId',updatedAt:{$max:'$reviewedAt'}}}]).option({maxTimeMS:8000}),
  ]);
  const dates=new Map();
  for(const row of [...bodies,...articles,...records]){
    const key=String(row.contentId||row._id),value=Date.parse(row.updatedAt||'');
    if(Number.isFinite(value))dates.set(key,Math.max(value,dates.get(key)||0));
  }
  const typeById=new Map(articles.map(row=>[String(row.contentId),row.articleType]));
  return {items:rows.map(row=>{const value=dates.get(String(row._id));return {contentType:'article',status:'published',visibility:'public',slug:row.slug,title:row.title,publishedAt:row.publishedAt,editorialUpdatedAt:value?new Date(value).toISOString():null,isSponsored:row.isSponsored||typeById.get(String(row._id))==='sponsored'};}),meta:buildPaginationMeta({page,limit,total})};
}
