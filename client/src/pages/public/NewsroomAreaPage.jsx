import { Link, useParams, useSearchParams } from 'react-router-dom';
import { articleApi } from '../../api/content.api';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { useListPage } from '../../hooks/useListPage';
import { contentPath } from '../../utils/content';
import Seo from '../../components/common/Seo';
import ContentImage from '../../components/content/ContentImage';
import HomeMediaFallback from '../../components/content/HomeMediaFallback';
import { LoadingBlock } from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import NotFoundPage from './NotFoundPage';
import './HomeUrbanPortal.css';
import './NewsroomIsolation.css';
function AreaNews({ area }) {
  const [params,setParams] = useSearchParams();
  const page = Math.max(1,Number.parseInt(params.get('page'),10)||1);
  const result = useListPage(articleApi.list,{area:area._id||area.id||area.slug,page,limit:12});
  const items = (result.items||[]).filter(item => item?.contentType === 'article');
  return <section className="container newsroom-area home-reference-v2">
    <Seo title={area.name} description={`Tin tức, quy hoạch và đời sống tại ${area.name}.`} canonical={`/khu-vuc/${area.slug}`} />
    <h1>Tin tức {area.name}</h1><p><Link to="/tin-tuc">Tất cả tin tức</Link></p>
    {result.loading ? <LoadingBlock /> : result.error ? <p role="alert">Không thể tải tin. Vui lòng tải lại trang.</p> : items.length ? <>
      <div className="newsroom-area-list">{items.map(item => <article className="newsroom-area-card" key={item._id||item.slug}>
        <Link to={contentPath(item)} className="newsroom-area-image" aria-label={item.title}><ContentImage media={item.thumbnailMediaId} alt={item.title} ratio="wide" fallback={<HomeMediaFallback item={item} />} /></Link>
        <h2><Link to={contentPath(item)}>{item.title}</Link></h2>
      </article>)}</div><Pagination meta={result.meta} onPageChange={next => setParams({page:String(next)})} />
    </> : <EmptyState title="Chưa có tin tại khu vực này" />}
  </section>;
}
export default function NewsroomAreaPage() {
  const {slug} = useParams();
  const {areaBySlug,initialized,loading} = useTaxonomy();
  const area = areaBySlug(slug);
  if (!initialized || loading) return <LoadingBlock />;
  if (!area) return <NotFoundPage />;
  return <AreaNews key={area.slug} area={area} />;
}
