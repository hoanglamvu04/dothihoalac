// NW02. Keep the existing taxonomy identifiers. These definitions are editorial
// ordering/grouping only; do not seed or migrate categories from the frontend.
export const EDITORIAL_TOPICS = Object.freeze([
  { key:'planning', title:'Quy hoạch & Hạ tầng', categories:[
    { label:'Quy hoạch', slugs:['quy-hoach','quy-hoach-ha-tang'] },
    { label:'Hạ tầng', slugs:['ha-tang-giao-thong','ha-tang'] },
    { label:'Dự án', slugs:['du-an-dtxd','kien-truc-xay-dung'] },
  ] },
  { key:'economy', title:'Kinh tế & Bất động sản', categories:[
    { label:'Kinh tế', slugs:['kinh-te-doanh-nghiep','kinh-te'] },
    { label:'Bất động sản', slugs:['bat-dong-san-hoa-lac','bat-dong-san'] },
  ] },
  { key:'science', title:'Khoa học & Giáo dục', categories:[
    { label:'Khoa học - Công nghệ', slugs:['khoa-hoc-cong-nghe','khu-cong-nghe-cao'] },
    { label:'Giáo dục', slugs:['giao-duc'] },
  ] },
  { key:'current', title:'Thời sự & Chính sách', categories:[
    { label:'Thời sự', slugs:['thoi-su'] },
    { label:'Hành chính', slugs:['hanh-chinh','chinh-sach-hanh-chinh'] },
    { label:'Chính sách', slugs:['chinh-sach'] },
  ] },
  { key:'life', title:'Đời sống & Đô thị', categories:[
    { label:'Đời sống', slugs:['doi-song-dan-cu','doi-song','doi-song-cu-dan'] },
    { label:'Môi trường', slugs:['moi-truong-do-thi'] },
    { label:'Khám phá', slugs:['kham-pha','du-lich-nghi-duong'] },
  ] },
  { key:'visual', title:'Ảnh & Video', categories:[
    { label:'Ảnh & Video', slugs:['anh-video'] },
  ] },
]);

export function categoryHref(slug) {
  return '/tin-tuc?category=' + encodeURIComponent(slug);
}
const preferred = EDITORIAL_TOPICS.flatMap(topic => topic.categories.flatMap(category =>
  category.slugs.map((slug,index) => ({ slug, label: index === 0 ? category.label : null, topic:topic.key }))
));
const order = new Map(preferred.map((entry,index)=>[entry.slug,{...entry,index}]));

// Accept only the active article/all taxonomy actually returned by the API.
// Distinct active slugs remain distinct (including old aliases still in use).
export function newsroomCategories(items = []) {
  const bySlug = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    const slug = typeof item?.slug === 'string' ? item.slug.trim() : '';
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !name ||
        item.isActive === false || !['article','all'].includes(item.contentScope)) continue;
    const previous = bySlug.get(slug);
    if (previous && (previous.contentScope === 'article' || item.contentScope !== 'article')) continue;
    const meta = order.get(slug);
    bySlug.set(slug,{ slug, name, label:meta?.label || name, topic:meta?.topic || 'other', contentScope:item.contentScope, displayOrder:Number(item.displayOrder)||0, to:categoryHref(slug) });
  }
  return [...bySlug.values()].sort((a,b)=>
    (order.get(a.slug)?.index ?? 999) - (order.get(b.slug)?.index ?? 999) ||
    a.displayOrder - b.displayOrder || a.name.localeCompare(b.name,'vi') || a.slug.localeCompare(b.slug)
  );
}
export function newsroomTopics(items) {
  const categories = newsroomCategories(items);
  return EDITORIAL_TOPICS.map(({key,title})=>({key,title,categories:categories.filter(category=>category.topic===key)})).filter(group=>group.categories.length);
}
export function newsroomNavigation(items, { compact = false } = {}) {
  const links = [
    {key:'home',label:'Trang chủ',to:'/'},
    {key:'news',label:'Mới nhất',to:'/tin-tuc'},
    ...newsroomCategories(items).map(category=>({...category,key:'category:'+category.slug})),
  ];
  if (!compact) links.push({key:'search',label:'Tìm kiếm',to:'/tim-kiem'},{key:'account',label:'Tài khoản',to:'/tai-khoan'});
  return links;
}
export function newsroomNavActive(item, pathname, search = '') {
  const path = String(pathname || '/').replace(/\/+$/,'') || '/';
  const category = new URLSearchParams(search).get('category') || '';
  if (item.key === 'home') return path === '/';
  if (item.key === 'news') return (path === '/tin-tuc' && !category) || path.startsWith('/tin-tuc/');
  if (item.key === 'search') return path === '/tim-kiem';
  if (item.key === 'account') return path === '/tai-khoan' || path.startsWith('/tai-khoan/');
  return Boolean(item.slug && ((path === '/tin-tuc' && category===item.slug) || (path === '/quy-hoach' && item.slug==='quy-hoach')));
}

// Only article records with a real title and canonical slug may become cards.
export function newsroomArticleRows(response) {
  return (Array.isArray(response?.items)?response.items:[]).filter(item =>
    item?.contentType==='article' && typeof item.slug==='string' &&
    item.slug.trim() && typeof item.title==='string' && item.title.trim()
  );
}
function timeOf(item) {
  const timestamp=Date.parse(item?.publishedAt || item?.createdAt || '');
  return Number.isFinite(timestamp)?timestamp:0;
}
function newestFirst(a,b) { return timeOf(b)-timeOf(a); }
function articleKeys(item) {
  const id=String(item?._id || item?.id || '').trim();
  return [id?'id:'+id:'','slug:'+item.slug.trim().toLowerCase()].filter(Boolean);
}
export function allocateNewsroomStories(latestRows, groups = []) {
  const used=new Set();
  const latest=newsroomArticleRows({items:latestRows}).sort(newestFirst);
  const take=(items,limit)=>{
    const result=[];
    for(const item of newsroomArticleRows({items})) {
      if(result.length>=limit) break;
      const keys=articleKeys(item);
      if(keys.some(key=>used.has(key))) continue;
      keys.forEach(key=>used.add(key));
      result.push(item);
    }
    return result;
  };
  // A CMS featured flag is respected within the bounded recent response only.
  // Never present an old or fabricated featured story as today's newest.
  const lead=take([...latest.filter(item=>item.isFeatured===true),...latest],1)[0] || null;
  const secondary=take(latest,2);
  // M01.11: three recent headlines on the homepage; full news list unchanged.
  const timeline=take(latest,3);
  const sections=groups.map(group=>({...group,items:take([...(group.items||[])].sort(newestFirst),4)}));
  return {lead,secondary,timeline,sections};
}
export function newsroomPublishedTime(item) {
  const raw=item?.publishedAt || item?.createdAt;
  const date=new Date(raw || '');
  if(!Number.isFinite(date.getTime())) return null;
  return {
    dateTime:date.toISOString(),
    label:new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date),
  };
}

export function uniqueNewsroomStories(items, {excludeIds=[],excludeSlugs=[],limit=Infinity,positiveViews=false}={}) {
  const ids=new Set(excludeIds.filter(Boolean).map(String));
  const slugs=new Set(excludeSlugs.filter(Boolean).map(value=>String(value).trim().toLowerCase()));
  const result=[];
  for(const item of newsroomArticleRows({items})) {
    if(result.length>=limit)break;
    const id=String(item._id||item.id||'');
    const slug=item.slug.trim().toLowerCase();
    if((id&&ids.has(id))||slugs.has(slug))continue;
    if(positiveViews&&(!Number.isFinite(Number(item.viewCount))||Number(item.viewCount)<=0))continue;
    if(id)ids.add(id);
    slugs.add(slug);
    result.push(item);
  }
  return result;
}
export function editorialSourceUrl(value) {
  if(typeof value!=='string')return '';
  try {
    const url=new URL(value.trim());
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return '';
    return url.href;
  } catch {return '';}
}
export function articleEditorialUpdatedAt(item) {
  const dates=[item?.article?.updatedAt,item?.body?.updatedAt,...(Array.isArray(item?.editorialRecords)?item.editorialRecords.map(record=>record.reviewedAt):[])].map(value=>Date.parse(value||'')).filter(Number.isFinite);
  const published=Date.parse(item?.publishedAt||'');
  // Content.updatedAt also changes on interactions. Do not present those as edits.
  const last=dates.length?Math.max(...dates):NaN;
  return Number.isFinite(last)&&Number.isFinite(published)&&last>published+60000?new Date(last).toISOString():null;
}

export function allocateNewsroomRail(popularRows,latestRows,options={}) {
  const popular=uniqueNewsroomStories(popularRows,{...options,positiveViews:true,limit:4});
  const latest=uniqueNewsroomStories(latestRows,{
    excludeIds:[...(options.excludeIds||[]),...popular.map(item=>item._id||item.id)],
    excludeSlugs:[...(options.excludeSlugs||[]),...popular.map(item=>item.slug)],
    limit:4,
  });
  return {popular,latest};
}

// M01.6: editorial order is explicit; use only active taxonomy matches, never
// guess a slug or assign a news item to a commune from its title.
export const NEWSROOM_COMMUNE_NAMES=Object.freeze(['Yên Xuân','Hòa Lạc','Yên Bài','Đoài Phương','Thạch Thất','Hạ Bằng','Tây Phương','Kiều Phú','Phú Cát']);
export const AREA_STORIES_PER_COLUMN=2;
export const AREA_INITIAL_COLUMNS=5;
function communeKey(value) {
  return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').replace(/^xa-/,'');
}
export function newsroomCommuneAreas(areas=[]) {
  const candidates=(Array.isArray(areas)?areas:[]).filter(area=>area?.isActive!==false&&typeof area?.slug==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(area.slug)&&(!area.areaType||area.areaType==='commune'));
  return NEWSROOM_COMMUNE_NAMES.map(name=>{
    const key=communeKey(name);
    const matches=candidates.filter(area=>communeKey(area.name)===key||communeKey(area.slug)===key);
    const selected=matches.length===1&&!NEWSROOM_COMMUNE_NAMES.some(other=>{
      const otherKey=communeKey(other);
      return otherKey!==key&&(communeKey(matches[0].name)===otherKey||communeKey(matches[0].slug)===otherKey);
    })?matches[0]:null;
    return {key,name,slug:selected?.slug||null};
  });
}
export function newsroomAreaRequest(area,nextPage,snapshot) {
  return {area,page:nextPage||1,limit:nextPage?AREA_STORIES_PER_COLUMN:AREA_INITIAL_COLUMNS*AREA_STORIES_PER_COLUMN,publishedTo:snapshot};
}
export function newsroomAreaNeedsPage(nextPage,total,targetColumn) {
  return nextPage===0||(nextPage<=targetColumn&&nextPage<=Math.ceil(total/AREA_STORIES_PER_COLUMN));
}
export function newsroomAreaColumns(items) {
  const columns=[];
  for(let index=0;index<items.length;index+=AREA_STORIES_PER_COLUMN)columns.push(items.slice(index,index+AREA_STORIES_PER_COLUMN));
  return columns;
}
