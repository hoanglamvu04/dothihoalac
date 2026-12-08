import { useEffect,useState } from 'react';
import { Link,useParams,useSearchParams } from 'react-router-dom';
import Seo from '../../components/common/Seo';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import { LoadingBlock } from '../../components/common/Loading';
import NewsroomStoryCard from '../../components/content/NewsroomStoryCard';
import { editorialProjectApi } from '../../api/content.api';
import { newsroomArticleRows } from '../../utils/newsroomEditorial.mjs';
import { pageLinks } from '../../utils/newsroomListing.mjs';
import './NewsroomListing.css';
import './EditorialProjectsPage.css';

const base='/ho-so-du-an';
function ProfilePage({slug,page}) {
  const [state,setState]=useState({loading:true,error:null,data:null});
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true;const controller=new AbortController();
    setState({loading:true,error:null,data:null});
    const request=slug?editorialProjectApi.detail(slug,{page},{signal:controller.signal}):editorialProjectApi.list({page},{signal:controller.signal});
    request.then(data=>{if(active)setState({loading:false,error:null,data});},error=>{if(active)setState({loading:false,error,data:null});});
    return()=>{active=false;controller.abort();};
  },[slug,page,revision]);
  const profile=state.data?.profile;
  const path=slug?base+'/'+encodeURIComponent(slug):base;
  const pages=Number(state.data?.meta?.totalPages)||1;
  const items=newsroomArticleRows(state.data);
  return <section className="nr-reading nr-project-page">
    <Seo title={profile?.name||(state.error?.response?.status===404?'Không tìm thấy trang':'Hồ sơ dự án')} description={profile?.summary||'Hồ sơ biên tập và dòng tin dự án tại Hòa Lạc.'} canonical={path+(page>1?'?page='+page:'')} noindex={state.loading||Boolean(state.error)||!state.data?.items?.length||page>pages}/>
    <div className="nr-reading-container">
      <nav className="nr-breadcrumb" aria-label="Điều hướng"><Link to="/">Trang chủ</Link><span>/</span><Link to={base}>Hồ sơ dự án</Link>{profile?<><span>/</span><span>{profile.name}</span></>:null}</nav>
      <header className="nr-list-header"><h1>{profile?.name||'Hồ sơ dự án'}</h1><Link to="/tin-tuc">Tin tức</Link></header>
      {state.loading?<LoadingBlock/>:state.error?<ErrorState error={state.error} onRetry={()=>setRevision(value=>value+1)}/>:slug&&profile?<><p className="nr-project-summary">{profile.summary}</p><Link to={'/tin-tuc?tag='+encodeURIComponent(profile.topic.slug)}>Chủ đề: {profile.topic.name}</Link><h2>Dòng thời gian bài viết</h2><div className="nr-project-timeline">{items.length?items.map(item=><NewsroomStoryCard key={item._id||item.slug} item={item}/>):<EmptyState title="Chưa có tin được xuất bản trong hồ sơ"/>}</div></>:<div className="nr-project-grid">{state.data?.items?.length?state.data.items.map(item=><article key={item.slug}><p>Hồ sơ biên tập</p><h2><Link to={base+'/'+encodeURIComponent(item.slug)}>{item.name}</Link></h2><p>{item.summary}</p><Link to={base+'/'+encodeURIComponent(item.slug)}>Xem dòng thời gian</Link></article>):<EmptyState title="Chưa có hồ sơ được ban biên tập công khai"/>}</div>}
      {!state.loading&&!state.error&&pages>1?<nav className="nr-pages" aria-label="Phân trang">{pageLinks(page,pages).map(n=><Link key={n} to={path+(n>1?'?page='+n:'')} aria-current={n===page?'page':undefined}>{n}</Link>)}</nav>:null}
    </div>
  </section>;
}
export default function EditorialProjectsPage(){
  const {slug}=useParams();
  const [params]=useSearchParams();
  const raw=Number(params.get('page')||1);
  const page=Number.isSafeInteger(raw)&&raw>0&&raw<=10000?raw:1;
  return <ProfilePage key={(slug||'list')+':'+page} slug={slug} page={page}/>;
}
