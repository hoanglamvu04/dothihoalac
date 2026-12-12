import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import Seo from '../../components/common/Seo';
import NewsroomStoryCard from '../../components/content/NewsroomStoryCard';
import NewsContextRail from '../../components/content/NewsroomContextRail';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import { LoadingBlock } from '../../components/common/Loading';
import { articleApi } from '../../api/content.api';
import { useListPage } from '../../hooks/useListPage';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { newsroomCategories, newsroomArticleRows } from '../../utils/newsroomEditorial.mjs';
import { readNewsFilters,newsFilterSearch,newsListParams,listingSeo,pageLinks } from '../../utils/newsroomListing.mjs';
import { trackXHubEvent } from '../../utils/xhubAnalytics.mjs';
import './NewsroomListing.css';

const empty={category:'',area:'',tag:'',q:'',date:'',sort:'',page:1};
const fetchArticles=(params,config)=>articleApi.list(params,{...config,cache:false});
const find=(items,value)=>items.find(item=>String(item.slug)===value||String(item._id||item.id||'')===value);
const slugOf=(items,value)=>find(items,value)?.slug||value;
const selectOptions=(items,value)=>items.some(item=>item.slug===value)||!value?items:[...items,{slug:value,name:'Không còn trong danh mục'}];

function FilterForm({filters,categories,areas,tags,fixedArea,onApply,busy,onRefresh,openSearch}) {
  const [draft,setDraft]=useState(filters);
  const detailsRef=useRef(null);
  const mobileSearchRef=useRef(null);
  const desktopSearchRef=useRef(null);
  const change=(key,value)=>setDraft(previous=>({...previous,[key]:value}));
  const count=['category','area','tag','q','date','sort'].filter(key=>filters[key]).length;
  const extraCount=['area','tag','q','date'].filter(key=>filters[key]).length;
  useEffect(()=>{
    if(!openSearch)return;
    if(window.matchMedia('(max-width:760px)').matches){
      if(detailsRef.current)detailsRef.current.open=true;
      mobileSearchRef.current?.focus({preventScroll:true});
    }else desktopSearchRef.current?.focus({preventScroll:true});
  },[openSearch]);
  const searchRow=(mobile)=><div className={'nr-search-row nr-search-row--'+(mobile?'mobile':'desktop')}>
    <label className="nr-search-field"><Search aria-hidden="true" size={18}/><input ref={mobile?mobileSearchRef:desktopSearchRef} type="search" aria-label="Tìm tin tức" placeholder="VD: quy hoạch hôm nay, hoa lac, QL21…" maxLength={200} value={draft.q} onChange={event=>change('q',event.target.value)}/></label>
    <button className="nr-submit" type="submit">Tìm kiếm</button>
  </div>;
  return <form className="nr-filter-form" onSubmit={event=>{
    event.preventDefault();
    if(window.matchMedia('(max-width:760px)').matches&&detailsRef.current)detailsRef.current.open=false;
    onApply({...draft,q:draft.q.trim(),page:1});
  }}>
    {searchRow(false)}
    <details className="nr-filter-details" ref={detailsRef}>
      <summary><SlidersHorizontal size={16} aria-hidden="true"/><span className="nr-filter-label--desktop">Bộ lọc{count?' ('+count+')':''}</span><span className="nr-filter-label--mobile">Tìm & lọc{extraCount?' ('+extraCount+')':''}</span></summary>
      {searchRow(true)}
      <div className="nr-filter-fields">
        <label>Chuyên mục<select value={draft.category} onChange={event=>change('category',event.target.value)}><option value="">Tất cả chuyên mục</option>{selectOptions(categories,draft.category).map(item=><option key={item.slug} value={item.slug}>{item.label||item.name}</option>)}</select></label>
        {!fixedArea?<label>Khu vực<select value={draft.area} onChange={event=>change('area',event.target.value)}><option value="">Tất cả khu vực</option>{selectOptions(areas,draft.area).map(item=><option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>:null}
        <label>Từ khóa chủ đề<select value={draft.tag} onChange={event=>change('tag',event.target.value)}><option value="">Tất cả chủ đề</option>{selectOptions(tags,draft.tag).map(item=><option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
        <label>Ngày đăng<input type="date" value={draft.date} onChange={event=>change('date',event.target.value)}/></label>
        <label>Sắp xếp<select value={draft.sort} onChange={event=>change('sort',event.target.value)}><option value="">{draft.q?'Phù hợp nhất':'Mới nhất'}</option>{draft.q?<option value="newest">Mới nhất</option>:null}<option value="popular">Đọc nhiều (tổng lượt xem)</option></select></label>
      </div>
      <div className="nr-filter-actions"><button type="button" onClick={()=>setDraft(window.matchMedia('(max-width:760px)').matches?{...empty,category:filters.category,sort:filters.sort}:{...empty})}>Xóa điều kiện</button><button type="button" disabled={busy} onClick={onRefresh}>{busy?'Đang tải…':'Tải lại danh mục'}</button><button className="nr-submit" type="submit">Áp dụng</button></div>
    </details>
  </form>;
}
function ResultPage({filters,fixedArea,path,onPage}) {
  const result=useListPage(fetchArticles,newsListParams(filters,fixedArea));
  const rows=newsroomArticleRows(result);
  const total=Number(result.meta?.total)||0;
  const totalPages=Math.max(1,Number(result.meta?.totalPages)||1);
  if(result.loading)return <LoadingBlock/>;
  if(result.error)return <ErrorState error={result.error} onRetry={result.reload}/>;
  return <div className="nr-list-layout">
    <section className={'nr-results'+(filters.page===1&&!filters.q?' nr-results--lead':'')} aria-label="Danh sách tin">
      <header className="nr-results-head"><h2>{filters.q?'Kết quả tìm kiếm':filters.sort==='popular'?'Tin đọc nhiều':'Tin mới nhất'}</h2><span>{total.toLocaleString('vi-VN')} bài viết</span></header>
      {rows.length?rows.map((item,index)=><NewsroomStoryCard key={item._id||item.slug} item={item} eager={index===0}/>):<div className="nr-list-empty"><EmptyState title="Chưa có tin phù hợp" description={filters.q?'Thử từ khóa ngắn hơn, có dấu hoặc không dấu, hoặc bỏ giới hạn chuyên mục.':'Thử thay đổi điều kiện lọc hoặc xem các tin mới nhất.'} actionLabel="Xem tất cả tin" actionTo={path}/>{filters.q&&(filters.category||filters.area||fixedArea||filters.tag)?<Link className="nr-broaden-search" to={'/tin-tuc?'+newsFilterSearch({q:filters.q,date:filters.date,sort:filters.sort,page:1})}>Tìm từ khóa này trên toàn trang</Link>:null}</div>}
      {totalPages>1?<nav className="nr-pages" aria-label="Phân trang tin tức">
        {pageLinks(filters.page,totalPages).map(page=><Link key={page} to={path+(newsFilterSearch({...filters,page})?'?'+newsFilterSearch({...filters,page}):'')} aria-current={page===filters.page?'page':undefined} onClick={event=>{if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();onPage(page);}}}>{page}</Link>)}
      </nav>:null}
    </section>
    <NewsContextRail category={filters.category} area={fixedArea||filters.area} excludeIds={rows.map(item=>item._id||item.id).filter(Boolean)} excludeSlugs={rows.map(item=>item.slug)}/>
  </div>;
}
export default function ArticlesPage({fixedArea=null}) {
  const [search,setSearch]=useSearchParams();
  const location=useLocation();
  const openSearch=location.state?.openNewsFilters?location.key:'';
  const taxonomy=useTaxonomy();
  const categories=useMemo(()=>newsroomCategories(taxonomy.categories),[taxonomy.categories]);
  const areas=useMemo(()=>taxonomy.areas.filter(item=>item.slug&&item.isActive!==false),[taxonomy.areas]);
  const tags=useMemo(()=>taxonomy.tags.filter(item=>item.slug&&item.isActive!==false),[taxonomy.tags]);
  const raw=readNewsFilters(search);
  const filters={...raw,category:slugOf(taxonomy.categories,raw.category),area:fixedArea?'':slugOf(areas,raw.area),tag:slugOf(tags,raw.tag)};
  const path=fixedArea?'/khu-vuc/'+encodeURIComponent(fixedArea.slug):'/tin-tuc';
  const key=newsFilterSearch(filters);
  useEffect(()=>{
    if(taxonomy.initialized&&key!==search.toString()) setSearch(key,{replace:true});
  },[key,search,setSearch,taxonomy.initialized]);
  const category=find(categories,filters.category);
  const area=find(areas,filters.area);
  const tag=find(tags,filters.tag);
  const heading=(tag?'Chủ đề: '+tag.name:category?.name)||(fixedArea?'Tin tức '+fixedArea.name:filters.category?'Chuyên mục tin tức':filters.q?'Tìm kiếm':'Tin tức');
  const seo=listingSeo(filters,{path,fixedArea:fixedArea?.slug||'',categoryKnown:!filters.category||Boolean(category),areaKnown:!filters.area||Boolean(area),tagKnown:!filters.tag||Boolean(tag),ready:taxonomy.initialized||!filters.category});
  const apply=next=>{
    if(next.q&&next.q!==filters.q)trackXHubEvent('search_used');
    if(['category','area','tag','date','sort'].some(name=>next[name]!==filters[name]))trackXHubEvent('filter_used');
    setSearch(newsFilterSearch({...next,area:fixedArea?'':next.area,page:1}));
  };
  const page=next=>{setSearch(newsFilterSearch({...filters,page:next}));window.scrollTo({top:0,behavior:'auto'});};
  const chips=[['category',category?.label||filters.category],['area',area?.name||filters.area],['tag',tag?.name||filters.tag],['q',filters.q],['date',filters.date],['sort',filters.sort==='popular'?'Đọc nhiều':filters.sort==='newest'?'Mới nhất':'']].filter(([name])=>filters[name]);
  const contextChip=name=>name==='category'||name==='sort';
  const hasExtraFilters=chips.some(([name])=>!contextChip(name));
  return <section className="nr-reading nr-listing">
    <Seo title={heading+(filters.page>1?' – Trang '+filters.page:'')} description={'Tin mới về quy hoạch, hạ tầng và đời sống tại '+(fixedArea?.name||'Hòa Lạc')+'.'} {...seo}/>
    <div className="nr-reading-container">
      <nav className="nr-breadcrumb" aria-label="Điều hướng"><Link to="/">Trang chủ</Link><span>/</span>{fixedArea?<Link to="/tin-tuc">Tin tức</Link>:null}<span aria-current="page">{heading}</span></nav>
      <header className="nr-list-header"><h1>{heading}</h1><div className="nr-list-sort">{filters.q?<Link to={path+'?'+newsFilterSearch({...filters,sort:'',page:1})} aria-current={!filters.sort?'page':undefined}>Phù hợp</Link>:null}<Link to={path+(newsFilterSearch({...filters,sort:filters.q?'newest':'',page:1})?'?'+newsFilterSearch({...filters,sort:filters.q?'newest':'',page:1}):'')} aria-current={filters.q?filters.sort==='newest'?'page':undefined:!filters.sort?'page':undefined}>Mới nhất</Link><Link to={path+'?'+newsFilterSearch({...filters,sort:'popular',page:1})} aria-current={filters.sort==='popular'?'page':undefined}>Đọc nhiều</Link></div></header>
      <nav className="nr-category-rail" aria-label="Chuyên mục"><Link to={path+(newsFilterSearch({...filters,category:'',page:1})?'?'+newsFilterSearch({...filters,category:'',page:1}):'')} aria-current={!filters.category?'page':undefined}>Tất cả</Link>{categories.map(item=><Link key={item.slug} to={path+'?'+newsFilterSearch({...filters,category:item.slug,page:1})} aria-current={item.slug===filters.category?'page':undefined}>{item.label}</Link>)}</nav>
      <FilterForm key={key} openSearch={openSearch} filters={filters} categories={categories} areas={areas} tags={tags} fixedArea={fixedArea} onApply={apply} busy={taxonomy.loading} onRefresh={()=>void taxonomy.reload({fresh:true}).catch(()=>{})}/>
      {chips.length?<div className={'nr-filter-chips'+(hasExtraFilters?'':' nr-filter-chips--context-only')} aria-label="Bộ lọc đang áp dụng">{chips.map(([name,label])=><button key={name} className={contextChip(name)?'nr-filter-chip--context':undefined} type="button" onClick={()=>apply({...filters,[name]:''})}>{label}<X size={13} aria-hidden="true"/></button>)}<button className="nr-filter-clear--desktop" type="button" onClick={()=>apply(empty)}>Xóa tất cả</button>{hasExtraFilters?<button className="nr-filter-clear--mobile" type="button" onClick={()=>apply({...empty,category:filters.category,sort:filters.sort})}>Xóa bộ lọc</button>:null}</div>:null}
      <ResultPage key={path+'?'+key} filters={filters} fixedArea={fixedArea?.slug||''} path={path} onPage={page}/>
    </div>
  </section>;
}
