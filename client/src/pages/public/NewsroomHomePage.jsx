import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Newspaper, RefreshCw } from 'lucide-react';
import Seo from '../../components/common/Seo';
import ContentImage from '../../components/content/ContentImage';
import HomeMediaFallback from '../../components/content/HomeMediaFallback';
import { NewsroomPopularSection } from '../../components/content/NewsroomContextRail';
import NewsroomAreaCarousel from '../../components/content/NewsroomAreaCarousel';
import { articleApi } from '../../api/content.api';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { newsroomTopics, newsroomArticleRows, allocateNewsroomStories, newsroomPublishedTime, newsroomCommuneAreas } from '../../utils/newsroomEditorial.mjs';
import './NewsroomEditorialHome.css';

const articleHref = item => '/tin-tuc/' + encodeURIComponent(item.slug);
const articleKey = item => String(item._id || item.id || item.slug);

function ArticleMeta({ item, category = true }) {
  const time=newsroomPublishedTime(item);
  return <div className="editorial-meta">
    {category ? <span className="editorial-category">{item.primaryCategoryId?.name || 'Tin Hòa Lạc'}</span>:null}
    {time?<time dateTime={time.dateTime}>{time.label}</time>:null}
  </div>;
}

function StoryImage({ item, lead = false, compact = false }) {
  return <Link className="editorial-image" to={articleHref(item)} aria-label={item.title}>
    <ContentImage
      media={item.thumbnailMediaId}
      alt={item.thumbnailMediaId?.altText || item.title}
      ratio="wide"
      loading={lead?'eager':'lazy'}
      sizes={lead?'(max-width: 760px) calc(100vw - 28px), (max-width: 1100px) 65vw, 610px':compact?'(max-width: 760px) 29vw, (max-width: 900px) 33vw, 310px':'(max-width: 760px) calc(100vw - 28px), (max-width: 900px) 33vw, 310px'}
      fallback={<HomeMediaFallback item={item}/>}
    />
  </Link>;
}
function StoryCard({ item, lead = false, summary = false, compact = false }) {
  return <article className={'editorial-story'+(lead?' editorial-story--lead':'')}>
    <StoryImage item={item} lead={lead} compact={compact}/>
    <div className="editorial-story__body">
      <h3 className="newsroom-card-title"><Link className="newsroom-card-title__link" to={articleHref(item)}>{item.title}</Link></h3>
      <ArticleMeta item={item}/>
      {summary && item.summary ? <p>{item.summary}</p>:null}
    </div>
  </article>;
}
function SectionHeading({ title, children, to }) {
  return <header className="editorial-section-heading">
    <h2>{title}</h2>
    <div className="editorial-section-links">{children}{to?<Link to={to}>Xem tất cả <ArrowRight aria-hidden="true" size={14}/></Link>:null}</div>
  </header>;
}
function LoadingState({ title='Đang tải tin tức…' }) {
  return <div className="editorial-loading" role="status" aria-live="polite">
    <span className="editorial-loading__placeholder"/><span>{title}</span>
  </div>;
}
function ErrorState({ onRetry }) {
  return <div className="editorial-feed-state" role="alert">
    <p>Chưa thể tải tin. Vui lòng thử lại.</p>
    <button type="button" onClick={onRetry}><RefreshCw size={15} aria-hidden="true"/> Thử lại</button>
  </div>;
}
function EmptyState() {
  return <div className="editorial-feed-state"><Newspaper aria-hidden="true" size={24}/><p>Chưa có tin được xuất bản.</p><Link to="/tin-tuc">Xem trang tin tức</Link></div>;
}

export default function NewsroomHomePage() {
  const { categories, areas, initialized, loading:taxonomyLoading, reload:reloadTaxonomy }=useTaxonomy();
  const communes=useMemo(()=>newsroomCommuneAreas(areas),[areas]);
  const groups=useMemo(()=>newsroomTopics(categories),[categories]);
  const groupKey=JSON.stringify(groups.map(group=>[group.key,group.categories.map(category=>category.slug)]));
  const [revision,setRevision]=useState(0);
  const [topicRevision,setTopicRevision]=useState(0);
  const [latest,setLatest]=useState({items:[],loading:true,error:false});
  const [topicState,setTopicState]=useState({key:'',rows:{}});
  const retry=()=>setRevision(value=>value+1);
  const retryTopics=()=>setTopicRevision(value=>value+1);

  useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    setLatest({items:[],loading:true,error:false});
    articleApi.list({limit:36},{signal:controller.signal,cache:false}).then(response=>{
      if(active) setLatest({items:newsroomArticleRows(response),loading:false,error:false});
    },()=>{if(active) setLatest({items:[],loading:false,error:true});});
    return ()=>{active=false;controller.abort();};
  },[revision]);

  useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    const definitions=JSON.parse(groupKey);
    setTopicState({key:groupKey,rows:{}});
    // Separate latest from sections; bounded parallelism and no query for a
    // category absent from the real taxonomy. One group request per topic.
    async function load() {
      for(let start=0;start<definitions.length;start+=3) {
        if(!active) return;
        await Promise.all(definitions.slice(start,start+3).map(async ([key,slugs])=>{
          let row;
          try {
            const response=await articleApi.list({categories:slugs.join(','),limit:20},{signal:controller.signal,cache:false});
            row={items:newsroomArticleRows(response),error:false};
          } catch { row={items:[],error:true}; }
          if(active) setTopicState(previous=>previous.key===groupKey?{key:groupKey,rows:{...previous.rows,[key]:row}}:previous);
        }));
      }
    }
    void load();
    return ()=>{active=false;controller.abort();};
  },[groupKey,topicRevision]);

  const topicRows=topicState.key===groupKey?topicState.rows:{};
  // Wait for all topic queries to settle before assigning cards: allocation
  // order is independent of network timing and no article moves between sections.
  const topicLoading=groups.some(group=>!topicRows[group.key]);
  const stories=useMemo(()=>allocateNewsroomStories(latest.items,
    topicLoading?[]:groups.map(group=>({...group,...topicRows[group.key]}))
  ),[latest.items,groups,topicRows,topicLoading]);
  const occupied=[stories.lead,...stories.secondary,...stories.timeline,...stories.sections.flatMap(section=>section.items)].filter(Boolean);
  const dateLabel=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',weekday:'long',day:'numeric',month:'numeric',year:'numeric'}).format(new Date());

  return <div className="newsroom-home">
    <Seo title="Đô Thị Hòa Lạc – Tin tức địa phương" description="Tin tức Hòa Lạc về quy hoạch, hạ tầng, khoa học, kinh tế và đời sống." canonical="/"/>
    <div className="editorial-container">
      <h1 className="newsroom-home__page-title">Đô Thị Hòa Lạc – Tin tức địa phương</h1>
      <div className="editorial-dateline"><span>Hòa Lạc & vùng lân cận</span><time>{dateLabel}</time></div>
      <section className="editorial-main-section" aria-label="Tiêu điểm và tin mới">
        <SectionHeading title="Tiêu điểm" to="/tin-tuc"/>
        {latest.loading ? <LoadingState/>:latest.error?<ErrorState onRetry={retry}/>:!stories.lead?<EmptyState/>:
          <div className="editorial-top-grid">
            <StoryCard item={stories.lead} lead summary/>
            {stories.secondary.length>0?<div className="editorial-secondary">{stories.secondary.map(item=><StoryCard key={articleKey(item)} item={item} compact summary/>)}</div>:null}
            <aside className="editorial-timeline" aria-label="Tin mới nhất">
              <div className="editorial-timeline__heading"><h2>Tin mới nhất</h2><Link className="editorial-timeline__more" to="/tin-tuc">Xem tất cả <ArrowRight size={14} aria-hidden="true"/></Link></div>
              {stories.timeline.length?<ol>{stories.timeline.map(item=><li key={articleKey(item)}>
                <h3><Link className="newsroom-card-title__link" to={articleHref(item)}>{item.title}</Link></h3>
                <ArticleMeta item={item} category={false}/>
              </li>)}</ol>:<p className="editorial-muted">Các tin mới hiện có đã được hiển thị ở phần tiêu điểm.</p>}
            </aside>
          </div>}
      </section>
      <div className="editorial-content-grid">
      <div className="editorial-main-feed">
      {initialized&&!taxonomyLoading&&!latest.loading&&!topicLoading?<div className="editorial-commune-feeds" aria-label="Tin theo xã">
        {communes.map(area=><NewsroomAreaCarousel key={area.key+':'+(area.slug||'missing')} area={area}
          renderStory={item=><StoryCard item={item} summary/>}/>)}
      </div>:null}
      {!initialized || taxonomyLoading&&!groups.length?<LoadingState title="Đang tải chuyên mục…"/>:null}
      {initialized&&!taxonomyLoading&&!groups.length?<div className="editorial-feed-state">
        <p>Chưa có chuyên mục phù hợp để hiển thị.</p>
        <button type="button" onClick={()=>void reloadTaxonomy({fresh:true}).catch(()=>{})}>Tải lại chuyên mục</button>
      </div>:null}
      {!latest.loading&&!latest.error&&topicLoading?<LoadingState title="Đang tải tin theo chuyên mục…"/>:null}
      {!latest.loading&&!latest.error&&!topicLoading?stories.sections.map(section=>{
        if(!section.items.length&&!section.error) return null;
        return <section className="editorial-topic" key={section.key}>
          <SectionHeading title={section.title}>{section.categories.map(category=><Link key={category.slug} to={category.to}>{category.label}</Link>)}</SectionHeading>
          {section.error?<ErrorState onRetry={retryTopics}/>:<div className="editorial-topic-grid">
            {section.items.map(item=><StoryCard key={articleKey(item)} item={item} summary/>)}
          </div>}
        </section>;
      }):null}
      </div>
      {!latest.loading&&!latest.error&&!topicLoading&&initialized?<NewsroomPopularSection excludeIds={occupied.map(item=>item._id||item.id)} excludeSlugs={occupied.map(item=>item.slug)}/>:null}
      </div>
      <div className="editorial-more"><Link to="/ho-so-du-an">Hồ sơ dự án <ArrowRight size={16} aria-hidden="true"/></Link> <Link to="/tin-tuc">Đọc tất cả tin tức <ArrowRight size={16} aria-hidden="true"/></Link></div>
    </div>
  </div>;
}
