import Area from './area.model.js';
import ApiError from '../../utils/ApiError.js';

export const NEWSROOM_COMMUNES = Object.freeze([
  ['Yên Xuân','yen-xuan'],['Hòa Lạc','hoa-lac'],['Yên Bài','yen-bai'],
  ['Đoài Phương','doai-phuong'],['Thạch Thất','thach-that'],['Hạ Bằng','ha-bang'],
  ['Tây Phương','tay-phuong'],['Kiều Phú','kieu-phu'],['Phú Cát','phu-cat'],
].map(([name,key])=>Object.freeze({name,key})));

function normalized(value) {
  return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/đ/g,'d').trim().replace(/[^a-z0-9]+/g,'-')
    .replace(/^-|-$/g,'').replace(/^xa-/,'');
}
function idOf(item){return String(item?._id||'');}
function describe(item){return {id:idOf(item),name:item.name,slug:item.slug,areaType:item.areaType,isActive:item.isActive===true};}
function effective(item,byId,visited=new Set()){
  if(!item||item.isActive!==true||visited.has(idOf(item)))return false;
  if(!item.parentId)return true;
  const next=new Set(visited);next.add(idOf(item));
  return effective(byId.get(String(item.parentId)),byId,next);
}

// Planning is intentionally independent of MongoDB writes. Never change an
// existing area's identity, type, hierarchy, slug, active flag or metadata.
export function planNewsroomCommunes(items=[]){
  const rows=Array.isArray(items)?items:[];
  const byId=new Map(rows.map(item=>[idOf(item),item]));
  const occupied=new Set(rows.map(item=>item.slug));
  const result=NEWSROOM_COMMUNES.map(({name,key})=>{
    const matching=rows.filter(item=>normalized(item.name)===key||normalized(item.slug)===key);
    const communes=matching.filter(item=>item.areaType==='commune');
    const legacy=matching.filter(item=>item.areaType!=='commune').map(describe);
    const entry={name,key,legacy,area:null,proposedSlug:null,status:'missing'};
    if(communes.length>1)return {...entry,status:'ambiguous',candidates:communes.map(describe)};
    if(communes.length===1){
      const area=communes[0];
      const validSlug=typeof area.slug==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(area.slug);
      const crossKey=NEWSROOM_COMMUNES.some(other=>other.key!==key&&(normalized(area.name)===other.key||normalized(area.slug)===other.key));
      return {...entry,area:describe(area),status:!validSlug||crossKey?'conflict':area.isActive!==true?'inactive':!effective(area,byId)?'hidden':'ready'};
    }
    const slug=[key,'xa-'+key].find(candidate=>!occupied.has(candidate));
    if(!slug)return {...entry,status:'conflict'};
    occupied.add(slug);
    return {...entry,proposedSlug:slug};
  });
  return {items:result,ready:result.filter(item=>item.status==='ready').length,
    missing:result.filter(item=>item.status==='missing').length,
    blocked:result.filter(item=>!['ready','missing'].includes(item.status)).length,total:result.length};
}

export async function readNewsroomCommunePlan(){
  return planNewsroomCommunes(await Area.find({}).select('name slug areaType isActive parentId').lean());
}

export async function ensureNewsroomCommunes({onCreated}={}){
  const plan=await readNewsroomCommunePlan();
  const missing=plan.items.filter(item=>item.status==='missing');
  if(!missing.length)return {...plan,created:[]};
  // A physical, unqualified unique slug index is required for safe concurrent
  // idempotent upsert. Do not silently create/drop indexes on production.
  const indexes=await Area.collection.indexes().catch(()=>[]);
  if(!indexes.some(index=>index.unique===true&&index.key?.slug===1&&Object.keys(index.key).length===1&&!index.partialFilterExpression&&!index.sparse)){
    throw new ApiError(409,'Cần kiểm tra unique index của slug địa bàn trước khi bổ sung.','AREA_SLUG_INDEX_REQUIRED');
  }
  const created=[];
  for(const item of missing){
    // Re-read before each insert so another operator's completed catalog edit
    // is respected; concurrent identical inserts remain guarded by unique slug.
    const current=(await readNewsroomCommunePlan()).items.find(row=>row.key===item.key);
    if(current?.status!=='missing')continue;
    const now=new Date();
    const document={name:'Xã '+current.name,slug:current.proposedSlug,areaType:'commune',
      parentId:null,isActive:true,description:'',thumbnailMediaId:null,createdAt:now,updatedAt:now};
    let result;
    try{
      result=await Area.updateOne({slug:document.slug},{$setOnInsert:document},{
        upsert:true,runValidators:true,setDefaultsOnInsert:false,timestamps:false,
      });
    }catch(error){
      if(error?.code===11000)continue;
      throw error;
    }
    if(result.upsertedCount===1){
      const record={id:String(result.upsertedId),name:document.name,slug:document.slug};
      created.push(record);
      if(onCreated)await onCreated(record);
    }
  }
  return {...await readNewsroomCommunePlan(),created};
}
