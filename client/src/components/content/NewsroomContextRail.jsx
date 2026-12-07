import { Link } from 'react-router-dom';
import { articleApi } from '../../api/content.api';
import { useListPage } from '../../hooks/useListPage';
import { contentPath } from '../../utils/content';
import ContentImage from './ContentImage';
import HomeMediaFallback from './HomeMediaFallback';
import '../../pages/public/HomeUrbanPortal.css';
export default function NewsroomContextRail({category='',excludeIds=[],areas=[]}) {
  const result = useListPage(articleApi.list,{limit:8,sort:'popular',...(category?{category}:{})});
  const excluded = new Set(excludeIds.map(String));
  const stories = (result.items||[]).filter(item => item?.contentType==='article'&&!excluded.has(String(item._id||item.id))).slice(0,4);
  return <aside className="news-context-rail" aria-label="Tin tức liên quan">
    <section className="news-rail-card"><header className="news-rail-card__head"><h2>Đọc nhiều</h2><Link to="/tin-tuc?sort=popular">Xem thêm</Link></header>
      {result.loading?<p role="status">Đang tải tin…</p>:stories.map(item=><Link className="news-rail-article" to={contentPath(item)} key={item._id||item.slug}><ContentImage media={item.thumbnailMediaId} alt="" ratio="wide" fallback={<HomeMediaFallback item={item}/>} /><strong>{item.title}</strong></Link>)}
    </section>
    <section className="news-rail-card"><header className="news-rail-card__head"><h2>Tin theo khu vực</h2></header>{areas.filter(area=>area?.slug).slice(0,8).map(area=><p key={area.slug}><Link to={`/khu-vuc/${encodeURIComponent(area.slug)}`}>{area.name}</Link></p>)}</section>
    <section className="news-tip-cta"><div><strong>Bạn có tin mới?</strong><p>Gửi nguồn tin để ban biên tập kiểm tra.</p></div><Link to="/gui-tin">Gửi tin</Link></section>
  </aside>;
}
