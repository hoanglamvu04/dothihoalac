import { Link } from 'react-router-dom';
import ContentImage from './ContentImage';
import HomeMediaFallback from './HomeMediaFallback';
import { newsroomPublishedTime } from '../../utils/newsroomEditorial.mjs';
import { truncate } from '../../utils/formatters';
import './NewsroomReading.css';

export function NewsroomStoryMedia({item,eager=false}) {
  return <span className="nr-story-media">
    <ContentImage media={item.thumbnailMediaId} alt={item.thumbnailMediaId?.altText||item.title||''} ratio="wide" loading={eager?'eager':'lazy'} sizes="(max-width: 760px) calc(100vw - 28px), 280px" fallback={<HomeMediaFallback item={item}/>}/>
  </span>;
}
export function NewsroomStoryMeta({item,showCategory=true,showViews=false}) {
  const time=newsroomPublishedTime(item);
  const views=Number(item.viewCount);
  return <div className="nr-story-meta">
    {showCategory?<span className="nr-story-category">{item.primaryCategoryId?.name||'Tin Hòa Lạc'}</span>:null}
    {time?<time dateTime={time.dateTime}>{time.label}</time>:null}
    {showViews&&Number.isFinite(views)&&views>0?<span>{views.toLocaleString('vi-VN')} lượt xem</span>:null}
    {item.isSponsored?<span>Tài trợ</span>:null}
  </div>;
}
export default function NewsroomStoryCard({item,eager=false,summary=true}) {
  const to='/tin-tuc/'+encodeURIComponent(item.slug);
  return <article className="nr-story-row">
    <Link to={to} className="nr-story-image-link" aria-label={item.title}><NewsroomStoryMedia item={item} eager={eager}/></Link>
    <div className="nr-story-copy">
      <h2 className="newsroom-card-title"><Link className="newsroom-card-title__link" to={to}>{item.title}</Link></h2>
      <NewsroomStoryMeta item={item}/>
      {summary&&item.summary?<p>{truncate(item.summary,210)}</p>:null}
    </div>
  </article>;
}
