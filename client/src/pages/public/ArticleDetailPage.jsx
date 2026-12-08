import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, Clock3, Link2, ShieldCheck } from 'lucide-react';
import Seo from '../../components/common/Seo';
import ContentImage from '../../components/content/ContentImage';
import HomeMediaFallback from '../../components/content/HomeMediaFallback';
import ArticleBody from '../../components/content/ArticleBody';
import ReactionBar from '../../components/content/ReactionBar';
import CommentsSection from '../../components/content/CommentsSection';
import NewsContextRail from '../../components/content/NewsroomContextRail';
import NewsroomStoryCard from '../../components/content/NewsroomStoryCard';
import ErrorState from '../../components/common/ErrorState';
import { PageLoading } from '../../components/common/Loading';
import { articleApi } from '../../api/content.api';
import { useAuth } from '../../context/AuthContext';
import { trackXHubEvent } from '../../utils/xhubAnalytics.mjs';
import { mediaUrl } from '../../utils/media';
import { bodyContainsVisibleMediaId } from '../../utils/articleMedia';
import { buildNewsArticleJsonLd } from '../../utils/structuredData';
import { isArchivedInternalHref } from '../../utils/newsroomScope.mjs';
import { newsroomPublishedTime, uniqueNewsroomStories, editorialSourceUrl, articleEditorialUpdatedAt } from '../../utils/newsroomEditorial.mjs';
import { canonicalEditorialVideo } from '../../utils/newsroomPresentation.mjs';
import './NewsroomArticle.css';

function plain(value) { return String(value||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim(); }
function text(value) { return String(value||'').normalize('NFC').replace(/[\u200B-\u200D\u2060\uFEFF]/g,'').trim(); }
function time(value) { return value?newsroomPublishedTime({publishedAt:value}):null; }
function ArticleTime({value,label}) {
  const date=time(value);
  return date?<span>{label?<span>{label} </span>:null}<time dateTime={date.dateTime}>{date.label}</time></span>:null;
}
function ArticleSource({article}) {
  const source=[article?.sourceCanonicalUrl,article?.sourceUrl].map(editorialSourceUrl).find(url=>url&&!isArchivedInternalHref(url))||'';
  const original=article?.originalPublishedAt;
  if(!source&&!article?.sourceNote&&!original)return null;
  return <section className="nr-source" aria-label="Nguồn bài viết">
    <h2><Link2 size={17} aria-hidden="true"/> Nguồn và ghi chú</h2>
    {article?.sourceNote?<p>{article.sourceNote}</p>:null}
    {source?<a href={source} target="_blank" rel="noopener noreferrer nofollow">Xem nguồn gốc bài viết ({new URL(source).hostname})</a>:null}
    {original?<ArticleTime value={original} label="Ngày đăng tại nguồn:"/>:null}
  </section>;
}
function useRelatedNews(item, enabled) {
  const [state,setState]=useState({items:[],loading:true,error:null});
  const [revision,setRevision]=useState(0);
  const slug=item?.slug;
  const id=item?._id;
  useEffect(()=>{
    if(!enabled||!slug)return undefined;
    const controller=new AbortController();let active=true;
    setState({items:[],loading:true,error:null});
    articleApi.related(slug,{signal:controller.signal}).then(items=>{
      if(active)setState({items:uniqueNewsroomStories(items,{excludeIds:[id],excludeSlugs:[slug],limit:4}),loading:false,error:null});
    },error=>{if(active)setState({items:[],loading:false,error});});
    return()=>{active=false;controller.abort();};
  },[id,slug,enabled,revision]);
  return {...state,reload:()=>setRevision(value=>value+1)};
}
function RelatedNews({state}) {
  return <section className="nr-related" aria-label="Bài viết liên quan">
    <header><h2>Bài viết liên quan</h2><Link to="/tin-tuc">Xem tất cả</Link></header>
    {state.loading?<p role="status">Đang tải bài liên quan…</p>:state.error?<ErrorState compact error={state.error} onRetry={state.reload}/>:state.items.length?<div>{state.items.map(article=><NewsroomStoryCard key={article._id||article.slug} item={article} summary={false}/>)}</div>:<p>Chưa có bài liên quan. <Link to="/tin-tuc">Xem tin mới</Link></p>}
  </section>;
}
function ArticleReading({slug}) {
  const [state,setState]=useState({item:null,error:null});
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true;const controller=new AbortController();
    setState({item:null,error:null});
    window.scrollTo({top:0,left:0,behavior:'auto'});
    articleApi.detail(encodeURIComponent(slug),{signal:controller.signal}).then(item=>{
      if(active)setState({item,error:null});
    },error=>{if(active)setState({item:null,error});});
    return()=>{active=false;controller.abort();};
  },[slug,revision]);
  const item=state.item;
  const preview=Boolean(item?.viewerAccess?.preview);
  const publicArticle=Boolean(item?.contentType==='article'&&item.status==='published'&&item.visibility==='public'&&!preview);
  const related=useRelatedNews(item,publicArticle);
  useEffect(()=>{
    if(publicArticle&&item?.slug)trackXHubEvent('content_view',{entityKey:item.slug});
  },[publicArticle,item?.slug]);
  const html=item?.body?.bodyHtml||item?.bodyHtml||'';
  const title=text(item?.title);
  const image=mediaUrl(item?.thumbnailMediaId);
  const mediaId=String(item?.thumbnailMediaId?._id||item?.thumbnailMediaId?.id||item?.thumbnailMediaId||'');
  const cover=Boolean(image)&&!bodyContainsVisibleMediaId(html,mediaId);
  const summary=text(item?.summary);
  const description=summary||plain(html).slice(0,180);
  const category=item?.primaryCategoryId;
  const categorySlug=category?.slug;
  const author=text(item?.authorId?.displayName);
  const updated=articleEditorialUpdatedAt(item);
  const canonical='/tin-tuc/'+encodeURIComponent(item?.slug||slug);
  const jsonLd=useMemo(()=>publicArticle?buildNewsArticleJsonLd({item,title,description,imageUrl:image,authorName:author,publishedAt:item.publishedAt,updatedAt:updated||item.publishedAt}):null,[publicArticle,item,title,description,image,author,updated]);
  const reading=Number(item?.body?.readingTime)||Math.max(1,Math.ceil(plain(html).split(/\s+/).filter(Boolean).length/220));
  const views=Number(item?.viewCount);
  const presentation=item?.article?.presentation;
  const format=['photo','longform','video'].includes(presentation?.format)?presentation.format:'standard';
  const videoUrl=format==='video'?canonicalEditorialVideo(presentation?.videoUrl):'';
  const credit=text(presentation?.credit);
  if(state.error)return <section className="nr-article-page"><Seo title={state.error?.response?.status===404?'Không tìm thấy trang':'Không thể tải bài viết'} noindex/><div className="nr-article-container"><ErrorState error={state.error} onRetry={()=>setRevision(value=>value+1)}/><Link to="/tin-tuc">Quay lại tin tức</Link></div></section>;
  if(!item)return <><Seo title="Đang tải bài viết" noindex/><PageLoading/></>;
  return <section className={"nr-article-page nr-format-"+format}>
    {publicArticle?<Seo title={title} description={description} canonical={canonical} image={image} type="article" jsonLd={jsonLd}/>:<Seo title="Bản xem trước bài viết" description="Nội dung chưa xuất bản." noindex/>}
    <div className="nr-article-container">
      <nav className="nr-breadcrumb" aria-label="Điều hướng bài viết"><Link to="/">Trang chủ</Link><span>/</span><Link to="/tin-tuc">Tin tức</Link>{categorySlug&&['all','article'].includes(category?.contentScope)?<><span>/</span><Link to={'/tin-tuc?category='+encodeURIComponent(categorySlug)}>{category.name}</Link></>:null}</nav>
      <div className="nr-article-grid">
        <article className="nr-article-main">
          {preview?<div className="nr-preview"><ShieldCheck size={18} aria-hidden="true"/> Bản xem trước · Chưa công khai</div>:null}
          <header className="nr-article-head">
            <div className="nr-article-labels"><span>{category?.name||'Tin Hòa Lạc'}</span>{format!=='standard'?<span>{({photo:'Phóng sự ảnh',video:'Video',longform:'Longform'})[format]}</span>:null}{item.isSponsored?<span>Nội dung tài trợ</span>:null}</div>
            <h1>{title}</h1>
            {summary?<p className="nr-article-summary">{summary}</p>:null}
            <div className="nr-article-byline">
              <strong>{author||'Đô Thị Hòa Lạc'}</strong>
              {item.publishedAt?<span><CalendarDays size={15} aria-hidden="true"/><ArticleTime value={item.publishedAt}/></span>:null}
              <span><Clock3 size={15} aria-hidden="true"/>{Math.ceil(reading)} phút đọc (ước tính)</span>
              {publicArticle&&Number.isFinite(views)&&views>0?<span>{views.toLocaleString('vi-VN')} lượt xem</span>:null}
            </div>
            {updated?<p className="nr-article-updated"><ArticleTime value={updated} label="Cập nhật nội dung:"/></p>:null}
          </header>
          {cover?<figure className="nr-article-cover"><ContentImage media={item.thumbnailMediaId} alt={item.thumbnailMediaId?.altText||title} ratio="hero" loading="eager" sizes="(max-width: 980px) 100vw, 850px" fallback={<HomeMediaFallback item={item}/>}/></figure>:null}
          {videoUrl?<section className="nr-video-source"><strong>Video tại nguồn</strong><p>Video được mở tại nền tảng cung cấp; website không tự tải trình phát.</p><a href={videoUrl} target="_blank" rel="noopener noreferrer nofollow">Xem video trên {videoUrl.includes("youtube.com")?"YouTube":"Vimeo"}</a></section>:null}
          <div className="nr-article-body"><ArticleBody html={html} withOutline={format==='longform'} readerMode/></div>
          {credit?<p className="nr-media-credit">Nguồn ảnh / video: {credit}</p>:null}
          <ArticleSource article={item.article}/>
          {publicArticle&&item.editorialRecords?.length?<section className="nr-source nr-editorial-records" aria-label="Lịch sử kiểm chứng và đính chính"><h2>Kiểm chứng nguồn & đính chính</h2>{item.editorialRecords.map((row,index)=><article key={index}><strong>{row.kind==='correction'?'Đính chính':'Nguồn đã được biên tập viên xác nhận'}</strong><p>{row.text}</p><ArticleTime value={row.reviewedAt} label="Công khai:"/>{editorialSourceUrl(row.sourceUrl)&&!isArchivedInternalHref(row.sourceUrl)?<a href={editorialSourceUrl(row.sourceUrl)} target="_blank" rel="noopener noreferrer nofollow">Nguồn tham chiếu</a>:null}</article>)}</section>:null}
          {Array.isArray(item.tagIds)&&item.tagIds.some(tag=>tag?.slug&&tag?.name)?<nav className="nr-tags" aria-label="Chủ đề bài viết">{item.tagIds.filter(tag=>tag?.slug&&tag?.name).map(tag=><Link key={tag.slug} to={'/tin-tuc?tag='+encodeURIComponent(tag.slug)}>{tag.name}</Link>)}</nav>:null}
          <div className="nr-reactions"><ReactionBar key={item._id} content={item}/></div>
          {publicArticle?<><RelatedNews state={related}/><section className="nr-comments"><CommentsSection contentId={item._id} allowComments={item.allowComments}/></section></>:null}
        </article>
        {publicArticle&&!related.loading?<NewsContextRail excludeIds={[item._id,...related.items.map(article=>article._id)]} excludeSlugs={[item.slug,...related.items.map(article=>article.slug)]}/>:null}
      </div>
    </div>
  </section>;
}
export default function ArticleDetailPage() {
  const {slug}=useParams();
  const {user}=useAuth();
  return <ArticleReading key={slug+':'+String(user?._id||user?.id||'guest')} slug={slug}/>;
}
