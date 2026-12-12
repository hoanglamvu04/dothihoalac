// URL is the sole source of applied filters. Forms keep local, unsubmitted drafts.
export function readNewsFilters(search='') {
  const params=new URLSearchParams(search);
  const text=key=>String(params.get(key)||'').trim();
  const page=Number(text('page'));
  const date=text('date');
  return {
    category:text('category'),area:text('area'),tag:text('tag'),q:text('q').slice(0,200),
    date:newsDateRange(date)?date:'',sort:text('sort')==='popular'?'popular':text('q')&&text('sort')==='newest'?'newest':'',
    page:Number.isSafeInteger(page)&&page>0?Math.min(page,10000):1,
  };
}
export function newsDateRange(value) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||'')) return null;
  const start=new Date(value+'T00:00:00+07:00');
  if(!Number.isFinite(start.getTime()))return null;
  // Reject overflow dates, e.g. 30 February.
  const localDate=new Date(start.getTime()+7*3600000).toISOString().slice(0,10);
  if(localDate!==value)return null;
  return {publishedFrom:start.toISOString(),publishedTo:new Date(start.getTime()+86400000-1).toISOString()};
}
export function newsFilterSearch(filters={}) {
  const params=new URLSearchParams();
  for(const key of ['category','area','tag','q','date','sort']) if(filters[key]) params.set(key,String(filters[key]));
  if(filters.page>1)params.set('page',String(filters.page));
  return params.toString();
}
export function newsListParams(filters, fixedArea='') {
  const params={page:filters.page,limit:12};
  for(const key of ['category','tag','q','sort']) if(filters[key])params[key]=filters[key];
  if(filters.q&&!filters.sort)params.sort='relevance';
  if(fixedArea||filters.area)params.area=fixedArea||filters.area;
  return {...params,...(newsDateRange(filters.date)||{})};
}
export function listingSeo(filters,{path='/tin-tuc',fixedArea='',categoryKnown=true,areaKnown=true,tagKnown=true,ready=true}={}) {
  const noindex=!ready || !categoryKnown || !areaKnown || !tagKnown || Boolean(filters.q||filters.date||filters.sort||filters.tag||(!fixedArea&&filters.area));
  const canonical=new URLSearchParams();
  if(filters.category&&categoryKnown)canonical.set('category',filters.category);
  if(!noindex&&filters.page>1)canonical.set('page',String(filters.page));
  return {noindex,canonical:path+(canonical.size?'?'+canonical.toString():'')};
}
export function pageLinks(page,totalPages) {
  const max=Math.max(1,Number(totalPages)||1);
  const current=Math.max(1,Math.min(max,Number(page)||1));
  return [...new Set([1,...Array.from({length:5},(_,index)=>current-2+index).filter(n=>n>0&&n<=max),max])].sort((a,b)=>a-b);
}
