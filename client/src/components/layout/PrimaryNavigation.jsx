import { useMemo, useEffect, useRef } from 'react';
import { House, Newspaper, Search, UserRound, MapPin } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTaxonomy } from '../../context/TaxonomyContext';
import { newsroomNavigation, newsroomNavActive, newsroomCommuneAreas } from '../../utils/newsroomEditorial.mjs';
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
  const { categories, areas, loading } = useTaxonomy();
  const communes=useMemo(()=>newsroomCommuneAreas(areas).filter(area=>area.slug),[areas]);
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
  const renderItem=item=>{
    const Icon=ICONS[item.key];
    const active=newsroomNavActive(item,pathname,search);
    return <Link key={item.key} to={item.to} className={'dthl-primary-mobile__item'+(active?' is-active':'')} aria-current={active?'page':undefined} onClick={onNavigate}>
      {Icon?<Icon size={18} aria-hidden="true"/>:null}<span>{item.label}</span>
    </Link>;
  };
  if(mobile)return <nav className="dthl-primary-mobile newsroom-drawer-nav newsroom-v4-drawer" aria-label="Danh mục tin tức và tài khoản">
    <section className="newsroom-v4-drawer-group" aria-label="Tin tức"><h3>Tin tức</h3><div className="newsroom-v4-drawer-grid">{items.filter(item=>item.key==='home'||item.key==='news'||item.key.startsWith('category:')).map(renderItem)}</div></section>
    {communes.length>0?<section className="newsroom-v4-drawer-group" aria-label="Tin theo xã"><h3>Tin theo xã</h3><div className="newsroom-v4-drawer-grid">{communes.map(area=>{const to='/khu-vuc/'+encodeURIComponent(area.slug);const active=pathname===to;return <Link key={area.key} to={to} className={'dthl-primary-mobile__item'+(active?' is-active':'')} aria-current={active?'page':undefined} onClick={onNavigate}><MapPin size={16} aria-hidden="true"/><span>{area.name}</span></Link>;})}</div></section>:null}
    <section className="newsroom-v4-drawer-group" aria-label="Tiện ích"><h3>Tiện ích</h3><div className="newsroom-v4-drawer-grid">{items.filter(item=>item.key==='search').map(renderItem)}<Link to="/gui-tin" className={'dthl-primary-mobile__item'+(pathname==='/gui-tin'?' is-active':'')} aria-current={pathname==='/gui-tin'?'page':undefined} onClick={onNavigate}>Gửi thông tin</Link>{[{to:'/ho-so-du-an',label:'Hồ sơ dự án'},{to:'/lien-he',label:'Liên hệ'}].map(item=><Link key={item.to} to={item.to} className={'dthl-primary-mobile__item'+(pathname===item.to?' is-active':'')} aria-current={pathname===item.to?'page':undefined} onClick={onNavigate}>{item.label}</Link>)}</div></section>
    {loading&&items.length<3?<span className="newsroom-nav-loading" role="status">Đang tải chuyên mục…</span>:null}
  </nav>;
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
