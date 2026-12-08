import { Outlet, useLocation } from 'react-router-dom';
import SiteHeader from './SiteHeader';
import DeferredSiteFooter from './DeferredSiteFooter';
import AdSlot from '../ads/AdSlot';

import './PublicInteractionFixes.css';
import './MobileGreenConsistency.css';

function pageTopAdSlot(pathname) {
  if (pathname === '/tin-tuc') return 'news_top';
  if (pathname.startsWith('/tin-tuc/')) return 'article_top';
  if (pathname === '/tim-kiem') return 'search_top';
  return '';
}

function isAuthenticationPath(pathname) {
  const authPrefixes = [
    '/dang-nhap',
    '/dang-ky',
    '/quen-mat-khau',
    '/dat-lai-mat-khau',
    '/xac-thuc-email',
    '/xac-thuc-so-dien-thoai',
  ];

  return authPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export default function PublicLayout() {
  const location = useLocation();
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const authRoute = isAuthenticationPath(normalizedPath);
  const topSlot = pageTopAdSlot(normalizedPath);
  const showMobileDock = !authRoute && !/^\/(?:tai-khoan|gui-tin)(?:\/|$)/.test(normalizedPath);
  const isReading=/^\/(?:tin-tuc(?:\/[^/]+){0,2}|khu-vuc\/[^/]+|ho-so-du-an(?:\/[^/]+)?)$/.test(normalizedPath);

  return (
    <div
      className={[
        'app-shell',
        authRoute ? 'app-shell--auth-route' : '',
        showMobileDock ? 'app-shell--newsroom-dock' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <a className="newsroom-skip-link" href="#newsroom-main">Bỏ qua điều hướng, tới nội dung chính</a>
      <SiteHeader showMobileDock={showMobileDock} />

      {!authRoute && isReading ? (
        <>
          <AdSlot slotKey="site_below_header" layout="strip" deferMs={450} />
          {topSlot ? <AdSlot slotKey={topSlot} layout="strip" deferMs={650} /> : null}
        </>
      ) : null}

      <main className="main-content" id="newsroom-main" tabIndex={-1}>
        <Outlet />
      </main>

      {!authRoute && isReading ? <AdSlot slotKey="site_before_footer" layout="strip" /> : null}
      <DeferredSiteFooter />

    </div>
  );
}
