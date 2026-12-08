import { Link } from 'react-router-dom';
import { useTaxonomy } from '../../context/TaxonomyContext';
import useNewsroomFeed from '../../hooks/useNewsroomFeed';
import { NewsroomStoryMedia, NewsroomStoryMeta } from './NewsroomStoryCard';
import { uniqueNewsroomStories, allocateNewsroomRail } from '../../utils/newsroomEditorial.mjs';

function feedLink({category='',area='',sort=''}) {
  const params=new URLSearchParams();
  if(category)params.set('category',category);
  if(area)params.set('area',area);
  if(sort)params.set('sort',sort);
  return '/tin-tuc'+(params.size?'?'+params.toString():'');
}
function RailStory({item,views=false}) {
  return <article className="nr-rail-story"><Link to={'/tin-tuc/'+encodeURIComponent(item.slug)} aria-label={item.title}><NewsroomStoryMedia item={item}/></Link><div><h3><Link className="newsroom-card-title__link" to={'/tin-tuc/'+encodeURIComponent(item.slug)}>{item.title}</Link></h3><NewsroomStoryMeta item={item} showCategory={false} showViews={views}/></div></article>;
}
function RailSection({title,to,result,items,views=false}) {
  return <section className="nr-rail-section">
    <header><h2>{title}</h2><Link to={to}>Xem thêm</Link></header>
    {views?<p className="nr-rail-caption">Theo tổng lượt xem ghi nhận</p>:null}
    {result.loading?<p role="status">Đang tải tin…</p>:result.error?<div role="alert"><p>Chưa thể tải tin.</p><button type="button" onClick={result.reload}>Thử lại</button></div>:items.length?items.map(item=><RailStory key={item._id||item.slug} item={item} views={views}/>):<p>{views?'Chưa có thêm tin có lượt xem phù hợp.':'Bạn đã xem các tin hiện có.'}</p>}
  </section>;
}
export default function NewsroomContextRail({category='',area='',excludeIds=[],excludeSlugs=[]}) {
  const {areas,tags}=useTaxonomy();
  const topics=tags.filter(tag=>tag.slug&&tag.isActive!==false&&Number(tag.usageCount)>0).slice(0,10);
  const popular=useNewsroomFeed({category,area,sort:'popular'});
  const latest=useNewsroomFeed({category,area});
  const selected=allocateNewsroomRail(popular.items,latest.items,{excludeIds,excludeSlugs});
  return <aside className="nr-reading-rail" aria-label="Đọc thêm tin tức">
    <RailSection title="Đọc nhiều" to={feedLink({category,area,sort:'popular'})} result={popular} items={selected.popular} views/>
    <RailSection title="Tin mới" to={feedLink({category,area})} result={latest} items={selected.latest}/>
    <section className="nr-rail-section"><header><h2>Hồ sơ & chủ đề</h2></header><div className="nr-rail-areas"><Link to="/ho-so-du-an">Hồ sơ dự án</Link>{topics.map(tag=><Link key={tag.slug} to={'/tin-tuc?tag='+encodeURIComponent(tag.slug)}>{tag.name}</Link>)}</div></section>
    {areas.length?<section className="nr-rail-section"><header><h2>Tin theo khu vực</h2></header><div className="nr-rail-areas">{areas.filter(item=>item.slug&&item.isActive!==false).slice(0,8).map(item=><Link key={item.slug} to={'/khu-vuc/'+encodeURIComponent(item.slug)}>{item.name}</Link>)}</div></section>:null}
  </aside>;
}
export function NewsroomPopularSection({excludeIds=[],excludeSlugs=[]}) {
  const result=useNewsroomFeed({sort:'popular',limit:36});
  const items=uniqueNewsroomStories(result.items,{excludeIds,excludeSlugs,positiveViews:true,limit:4});
  if(!result.loading&&!result.error&&!items.length)return null;
  return <div className="nr-home-popular"><RailSection title="Đọc nhiều" to="/tin-tuc?sort=popular" result={result} items={items} views/></div>;
}
