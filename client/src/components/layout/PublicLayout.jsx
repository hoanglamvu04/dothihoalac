import { useEffect } from 'react';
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

function loadRouteEnhancements(pathname) {
  if (pathname.startsWith('/tin-tuc')) {
    const modules = [
      import('../../styles/newsroom-mobile-v2.css'),
      import('../../styles/articles-modern-v2.css'),
      import('../../styles/articles-newsroom-v3.css'),
      import('../../styles/articles-newsroom-v4.css'),
      import('../../styles/news-project-tracker-rail.css'),
    ];

    modules.push(
      pathname === '/tin-tuc'
        ? import('../../styles/news-listing-readable-polish.css')
        : import('../../pages/public/ArticleDetailReadablePolish.css'),
    );

    return Promise.all(modules);
  }

  return Promise.resolve();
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
  const isHome = normalizedPath === '/';

  useEffect(() => {
    void loadRouteEnhancements(normalizedPath).catch(() => {});
  }, [normalizedPath]);

  return (
    <div
      className={[
        'app-shell',
        authRoute ? 'app-shell--auth-route' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <SiteHeader />

      {!authRoute && !isHome ? (
        <>
          <AdSlot slotKey="site_below_header" layout="strip" deferMs={450} />
          {topSlot ? <AdSlot slotKey={topSlot} layout="strip" deferMs={650} /> : null}
        </>
      ) : null}

      <main className="main-content">
        <Outlet />
      </main>

      {!authRoute && !isHome ? <AdSlot slotKey="site_before_footer" layout="strip" /> : null}
      <DeferredSiteFooter />

    </div>
  );
}
