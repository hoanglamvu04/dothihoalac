import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { initializeSiteTheme } from './theme/siteTheme';
import { initializeSitePalette } from './theme/sitePalette';
import { initializeClientTelemetry } from './utils/telemetry';
import { initializeAnalytics } from './utils/analytics';
import './styles/tokens.css';
import './styles/reset.css';
import './styles/global.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/responsive.css';
import './styles/editorial-polish.css';
import './styles/focus-area-copy.css';
import './styles/mobile-ui-polish.css';
import './styles/header-stability-v2.css';
import './styles/header-modern-v3.css';
import './pages/public/JobsPage.mobile.css';
import './pages/public/JobDetailPage.mobile.css';
import './pages/public/PropertyDetailPage.mobile.css';
import './pages/auth/AuthMobile.css';
import './pages/auth/AuthBranding.css';
import './components/content/CommunityThreadsFeed.css';
import './styles/brand-logo-v3.css';
import './styles/theme-modes.css';
import './pages/public/HomeReferenceLayout.css';
import './styles/typography.css';
import './pages/public/HomeReferenceLayout.fix.css';
import './styles/home-community-card-clamp.css';
import './pages/public/PropertiesPage.system.css';
import './pages/public/PropertyMarketplace.reference.css';
import './pages/public/PropertyMarketplace.sidebar-full.css';
import './styles/site-palettes.css';
import './styles/header-topbar-removal.css';
import './styles/jobs-card-color-system.css';
import './styles/job-detail-green-system.css';
import './styles/article-flat-editorial-fix.css';
import './styles/property-marketplace-controls.css';
import './styles/property-reference-20260908.css';
import './styles/property-sidebar-sticky-top-fix.css';
import './styles/property-detail-reference-20260908.css';
import './styles/property-detail-reference-v2.css';
import './styles/property-detail-gallery-rail.css';
import './styles/account-profile-clean.css';
import './styles/account-security-clean.css';
import './styles/account-sessions-clean.css';
import './styles/account-notifications-clean.css';
import './styles/account-reports-clean.css';
import './styles/service-pages-clean.css';
import './styles/header-preferences-layout.css';
import './styles/comments-empty-compact.css';
import './styles/responsive-type-scale.css';
import './styles/news-category-chip-polish.css';
import './styles/job-detail-reaction-alignment.css';
import './pages/public/ArticleNewsroomStandard.css';
import './pages/public/NewsMarkedTypography.css';
import './styles/home-mobile-shortcuts-fix.css';
import './styles/job-editor-wizard.css';
import './styles/job-editor-wizard-type-scale.css';
import './styles/marketplace-green-red-final.css';
import './styles/news-mobile-type-final.css';
import './styles/jobs-mobile-card-final.css';
import './styles/job-detail-actions-final.css';
import './styles/property-mobile-layout-final.css';
import './styles/toast-mobile-final.css';
import './styles/property-mobile-search-first.css';
import './styles/home-mobile-dashboard-final.css';

/*
 * News card geometry is owned by the route-level ArticlesPage styles.
 * Do not globally import NewsReferenceSizing/NewsImageFrameFix here: those
 * legacy layers force inset padding and fixed media frames over full-bleed cards.
 */

/*
 * Single final brand contract.
 * Old earth/gold hardening layers are intentionally not imported anymore.
 * This prevents competing !important rules from reintroducing stale colors.
 */
import './styles/dthl-palette-contract.css';

/* Jobs desktop composition fixes sit after the brand contract. */
import './styles/jobs-featured-density.css';

/* Home-only composition fixes that must sit after the brand contract. */
import './styles/home-property-price-overlay.css';

/* Final phone-only shell. Keep last so mobile layout contracts stay authoritative. */
import './styles/mobile-shell-v2.css';
// Newsroom mobile V2 supersedes legacy portal header/card geometry only on phones.
import './styles/newsroom-mobile-m01.css';

import './features/propertyMarketplacePaging';
import './features/jobEditorWizard';
import './features/propertyMobileSearchFirst';

initializeSiteTheme();
initializeSitePalette();
initializeClientTelemetry();
initializeAnalytics();

const root = createRoot(document.getElementById('root'));
const enableStrictMode = import.meta.env.VITE_REACT_STRICT_MODE === 'true';

root.render(
  enableStrictMode ? (
    <StrictMode>
      <App />
    </StrictMode>
  ) : (
    <App />
  ),
);