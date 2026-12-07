import { House, MapPinned, Newspaper, Search, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { isNewsroomNavActive, NEWSROOM_NAV_ITEMS } from '../../utils/newsroomScope.mjs';
import './PrimaryNavigation.css';
const ICONS = { home:House, news:Newspaper, planning:MapPinned, search:Search, account:UserRound };
const PREFETCH = {
  home: () => import('../../pages/public/NewsroomHomePage'),
  news: () => import('../../pages/public/ArticlesPage'),
  planning: () => import('../../pages/public/ArticlesPage'),
  search: () => import('../../pages/public/ArticlesPage'),
  account: () => import('../../pages/account/NewsroomAccountOverview'),
};
function warm(key) { void PREFETCH[key]?.().catch(() => {}); }
export default function PrimaryNavigation({ mobile = false, onNavigate }) {
  const { pathname, search } = useLocation();
  return (
    <nav className={mobile ? 'dthl-primary-mobile' : 'dthl-primary-nav'} aria-label="Điều hướng tin tức">
      {NEWSROOM_NAV_ITEMS.map(({ key,to,label }) => {
        const Icon = ICONS[key];
        const active = isNewsroomNavActive(key,pathname,search);
        return <Link key={key} to={to} className={(mobile ? 'dthl-primary-mobile__item' : 'dthl-primary-nav__link') + (active ? ' is-active' : '')} aria-current={active ? 'page' : undefined} onPointerEnter={() => warm(key)} onFocus={() => warm(key)} onTouchStart={() => warm(key)} onClick={onNavigate}>
          <span className={mobile ? 'dthl-primary-mobile__icon' : 'dthl-primary-nav__icon'} aria-hidden="true"><Icon size={mobile ? 21 : 17} /></span><span>{label}</span>
        </Link>;
      })}
    </nav>
  );
}
