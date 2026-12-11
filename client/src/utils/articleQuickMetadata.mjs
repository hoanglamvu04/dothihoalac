import {newsroomCommuneAreas} from './newsroomEditorial.mjs';

// Metadata only: Docs body, media ownership, permissions and status are not JSON-controlled.
const ALLOWED=new Set(['articleType','category','area','tags','sourceNote','visibility','allowComments','isFeatured','isSponsored']);
const TYPES=['news','analysis','guide','interview','photo','sponsored'];
const normalize=value=>String(value??'').normalize('NFC').trim().toLocaleLowerCase('vi-VN');
const idOf=item=>String(item?._id||item?.id||'');
function resolve(value,items,label) {
  if(typeof value!=='string'||!value.trim())throw Error(label+': cần tên hoặc slug hợp lệ.');
  const key=normalize(value);
  const exact=items.filter(item=>normalize(item.slug)===key||idOf(item)===key);
  const matches=exact.length?exact:items.filter(item=>normalize(item.name)===key);
  if(matches.length!==1||!idOf(matches[0]))throw Error(label+': không tìm thấy hoặc trùng tên "'+value+'". Hãy dùng slug chính xác.');
  return idOf(matches[0]);
}
export function parseArticleQuickMetadata(text,{categories=[],areas=[],tags=[]}={}) {
  if(typeof text!=='string'||text.length>30000)throw Error('JSON tối đa 30.000 ký tự.');
  let value;
  try{value=JSON.parse(text);}catch{throw Error('JSON không hợp lệ. Chỉ dán đối tượng JSON, không kèm dấu Markdown.');}
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Cần một đối tượng JSON.');
  const keys=Object.keys(value);
  if(!keys.length)throw Error('JSON chưa có dữ liệu.');
  for(const key of keys)if(!ALLOWED.has(key))throw Error('Trường không hỗ trợ: '+key);
  const out={};
  if('articleType' in value){if(!TYPES.includes(value.articleType))throw Error('Loại tin không hợp lệ.');out.articleType=value.articleType;}
  if('category' in value)out.primaryCategoryId=resolve(value.category,categories.filter(item=>item.isActive!==false&&['article','all'].includes(item.contentScope)),'Chuyên mục');
  if('area' in value){
    const active=areas.filter(item=>item.isActive!==false);
    const key=normalize(value.area).replace(/^xã\s+/u,'');
    const commune=newsroomCommuneAreas(active).find(item=>normalize(item.name)===key);
    if(commune){
      if(!commune.slug)throw Error('Xã '+commune.name+' chưa có danh mục Newsroom duy nhất. Kiểm tra phân loại địa bàn.');
      out.primaryAreaId=resolve(commune.slug,active,'Khu vực');
    }else out.primaryAreaId=resolve(value.area,active,'Khu vực');
  }
  if('tags' in value){
    if(!Array.isArray(value.tags)||value.tags.length>50)throw Error('tags phải là mảng tối đa 50 tên/slug.');
    out.tagIds=[...new Set(value.tags.map(tag=>resolve(tag,tags.filter(item=>item.isActive!==false),'Thẻ chủ đề')))];
  }
  if('sourceNote' in value){if(typeof value.sourceNote!=='string'||value.sourceNote.length>2000)throw Error('Ghi chú nguồn tối đa 2.000 ký tự.');out.sourceNote=value.sourceNote.trim();}
  if('visibility' in value){if(!['public','members','private'].includes(value.visibility))throw Error('Quyền xem không hợp lệ.');out.visibility=value.visibility;}
  for(const key of ['allowComments','isFeatured','isSponsored'])if(key in value){if(typeof value[key]!=='boolean')throw Error(key+' phải là true hoặc false.');out[key]=value[key];}
  return out;
}
export function articleCommuneMembership(areaId,areas=[]) {
  const selected=areas.find(item=>idOf(item)===String(areaId||''));
  const commune=newsroomCommuneAreas(areas).find(item=>item.slug&&item.slug===selected?.slug);
  return {selected,commune};
}
