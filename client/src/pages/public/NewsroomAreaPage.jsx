import { useParams } from 'react-router-dom';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { LoadingBlock } from '../../components/common/Loading';
import ArticlesPage from './ArticlesPage';
import Seo from '../../components/common/Seo';
import NotFoundPage from './NotFoundPage';
export default function NewsroomAreaPage() {
  const {slug}=useParams();
  const {areaBySlug,initialized,loading}=useTaxonomy();
  const area=areaBySlug(slug);
  if(!area&&(!initialized||loading))return <><Seo title="Đang tải khu vực" noindex/><LoadingBlock/></>;
  if(!area)return <NotFoundPage/>;
  return <ArticlesPage key={area.slug} fixedArea={area}/>;
}
