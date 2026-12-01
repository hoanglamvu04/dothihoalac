import { BriefcaseBusiness, Building2, House, Map, MapPinned, Newspaper, UserRound, UsersRound, ExternalLink } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { isPortalNavActive, PORTAL_LINKS, PORTAL_NAV_ITEMS } from '../../utils/portalNavigation.mjs';
import './PrimaryNavigation.css';

const ICONS = {
  home: House, news: Newspaper, planning: MapPinned, property: Building2,
  jobs: BriefcaseBusiness, community: UsersRound, account: UserRound,
};
const PREFETCH = {
  home: () => import('../../pages/public/HomePage'),
  news: () => import('../../pages/public/ArticlesPage'),
  planning: () => import('../../pages/public/ArticlesPage'),
  property: () => import('../../pages/public/PropertiesPage'),
  jobs: () => import('../../pages/public/JobsPage'),
  community: () => import('../../pages/public/CommunityPage'),
  account: () => import('../../pages/account/AccountOverviewPage'),
};
function warm(key) {
  void PREFETCH[key]?.().catch(() => {});
}

export default function PrimaryNavigation({ mobile = false, onNavigate }) {
  const { pathname, search } = useLocation();
  return (
    <nav className={mobile ? 'dthl-primary-mobile' : 'dthl-primary-nav'} aria-label={mobile ? 'Danh mục trên điện thoại' : 'Điều hướng nội dung chính'}>
      {PORTAL_NAV_ITEMS.map(({ key, to, label }) => {
        const Icon = ICONS[key];
        const active = isPortalNavActive(key, pathname, search);
        const className = mobile ? 'dthl-primary-mobile__item' : 'dthl-primary-nav__link';
        return (
          <Link key={key} to={to} className={className + (active ? ' is-active' : '')}
            aria-current={active ? 'page' : undefined}
            onPointerEnter={() => warm(key)} onFocus={() => warm(key)} onTouchStart={() => warm(key)}
            onClick={onNavigate}>
            <span className={mobile ? 'dthl-primary-mobile__icon' : 'dthl-primary-nav__icon'} aria-hidden="true"><Icon size={mobile ? 21 : 17} /></span>
            <span>{label}</span>
          </Link>
        );
      })}
      {mobile ? (
        <a className="dthl-primary-mobile__item" href={PORTAL_LINKS.maps} target="_blank" rel="noopener noreferrer" onClick={onNavigate}>
          <span className="dthl-primary-mobile__icon"><Map size={21} aria-hidden="true" /></span>
          <span>HOLA Maps <ExternalLink size={12} aria-hidden="true" /></span>
        </a>
      ) : null}
    </nav>
  );
}
