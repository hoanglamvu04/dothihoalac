import { useMemo, useEffect, useRef } from 'react';
import { House, Newspaper, Search, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { newsroomNavigation, newsroomNavActive } from '../../utils/newsroomEditorial.mjs';
import './PrimaryNavigation.css';

const ICONS = {home:House,news:Newspaper,search:Search,account:UserRound};
const PREFETCH = {
  home:()=>import('../../pages/public/NewsroomHomePage'),
  news:()=>import('../../pages/public/ArticlesPage'),
  account:()=>import('../../pages/account/NewsroomAccountOverview'),
};
function warm(key) {
  const load = PREFETCH[key] || (key.startsWith('category:') || key==='search' ? PREFETCH.news : null);
  void load?.().catch(()=>{});
}
export default function PrimaryNavigation({ mobile = false, compact = false, onNavigate }) {
  const { pathname, search } = useLocation();
  const { categories, loading } = useTaxonomy();
  const items = useMemo(()=>newsroomNavigation(categories,{compact:!mobile}),[categories,mobile]);
  const navRef=useRef(null);
  useEffect(()=>{
    if (mobile) return;
    const nav=navRef.current;
    const active=nav?.querySelector('[aria-current="page"]');
    if (!active) return;
    // Scroll only this navigation rail; never jump the document on navigation.
    const rail=nav.getBoundingClientRect(), link=active.getBoundingClientRect();
    if (link.left<rail.left || link.right>rail.right) nav.scrollLeft += link.left-rail.left-12;
  },[pathname,search,items,mobile]);
  return (
    <nav ref={navRef} className={mobile?'dthl-primary-mobile newsroom-drawer-nav':compact?'newsroom-mobile-rail':'dthl-primary-nav newsroom-desktop-rail'} aria-label={mobile?'Danh mục tin tức và tài khoản':'Chuyên mục tin tức'}>
      {items.map(item=>{
        const Icon=ICONS[item.key];
        const active=newsroomNavActive(item,pathname,search);
        const cls=mobile?'dthl-primary-mobile__item':'dthl-primary-nav__link';
        return <Link key={item.key} to={item.to} className={cls+(active?' is-active':'')+(item.key==='home'?' newsroom-nav-home':'')} aria-label={item.key==='home'?'Trang chủ':undefined} aria-current={active?'page':undefined} onPointerEnter={()=>warm(item.key)} onFocus={()=>warm(item.key)} onClick={onNavigate}>
          {Icon && (mobile || item.key==='home') ? <Icon aria-hidden="true" size={mobile?18:17}/> : null}<span>{item.label}</span>
        </Link>;
      })}
      {loading && items.length<3 ? <span className="newsroom-nav-loading" role="status">Đang tải chuyên mục…</span>:null}
      {mobile?<Link to="/gui-tin" className="dthl-primary-mobile__item" onClick={onNavigate}>Gửi thông tin</Link>:null}
    </nav>
  );
}
