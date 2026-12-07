import { lazy, Suspense, useEffect } from 'react';
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Outlet,
  Route,
  RouterProvider,
  useLocation,
  useParams,
} from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { TaxonomyProvider } from '../context/TaxonomyContext';
import { BrandingProvider } from '../context/BrandingContext';
import ScrollToTop from '../components/layout/ScrollToTop';
import PublicLayout from '../components/layout/PublicLayout';
import AccountLayout from '../components/layout/AccountLayout';
import AdminLayout from '../components/layout/AdminLayout';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import GuestRoute from '../components/auth/GuestRoute';
import AdminRoute from '../components/auth/AdminRoute';
import EditorRouteId from '../components/routing/EditorRouteId';
import { PageLoading } from '../components/common/Loading';
import ErrorBoundary from '../components/common/ErrorBoundary';
import { trackPageView } from '../utils/analytics';
import { trackXHubPageView } from '../utils/xhubAnalytics.mjs';
import { isPublicStaticSlug, newsSearchLocation } from '../utils/newsroomScope.mjs';

const HomePage = lazy(() => import('../pages/public/NewsroomHomePage'));
const ArticlesPage = lazy(() => import('../pages/public/ArticlesPage'));
const ArticleDetailPage = lazy(() => import('../pages/public/ArticleDetailPage'));
const AreaPage = lazy(() => import('../pages/public/NewsroomAreaPage'));
const StaticPage = lazy(() => import('../pages/public/StaticPage'));
const ContactPage = lazy(() => import('../pages/public/ContactPage'));
const NotFoundPage = lazy(() => import('../pages/public/NotFoundPage'));
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('../pages/auth/VerifyEmailPage'));
const VerifyPhonePage = lazy(() => import('../pages/auth/VerifyPhonePage'));

const NewsTipPage = lazy(() => import('../pages/create/NewsTipPage'));

const AccountOverviewPage = lazy(() => import('../pages/account/AccountOverviewPage'));
const ProfileSettingsPage = lazy(() => import('../pages/account/ProfileSettingsPage'));
const SecurityPage = lazy(() => import('../pages/account/SecurityPage'));
const SessionsPage = lazy(() => import('../pages/account/SessionsPage'));
const NotificationsPage = lazy(() => import('../pages/account/NotificationsPage'));
const SavedSearchesPage = lazy(() => import('../pages/account/SavedSearchesPage'));
const MyContentPage = lazy(() => import('../pages/account/MyContentPage'));
const BookmarksPage = lazy(() => import('../pages/account/BookmarksPage'));
const ReportsPage = lazy(() => import('../pages/account/ReportsPage'));
const ActivityPage = lazy(() => import('../pages/account/ActivityPage'));

const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'));
const ModerationQueuePage = lazy(() => import('../pages/admin/ModerationQueuePage'));
const AdminArticlesPage = lazy(() => import('../pages/admin/AdminArticlesPage'));
const AdminSeoPage = lazy(() => import('../pages/admin/AdminSeoPage'));
const AdminMediaPage = lazy(() => import('../pages/admin/AdminMediaPage'));
const AdminProjectsPage = lazy(() => import('../pages/admin/AdminProjectsPage'));
const ProjectWorkspacePage = lazy(() => import('../pages/admin/ProjectWorkspacePage'));
const AdminManagedContentPage = lazy(() => import('../pages/admin/AdminManagedContentPage'));
const AdminCommentsPage = lazy(() => import('../pages/admin/AdminCommentsPage'));
const AdminSourceWatchPage = lazy(() => import('../pages/admin/AdminSourceWatchPage'));
const ArticleWorkspacePage = lazy(() => import('../pages/admin/ArticleWorkspacePage'));
const GoogleDocsArticleLauncher = lazy(() => import('../pages/admin/GoogleDocsArticleLauncher'));
const GoogleWorkspacePage = lazy(() => import('../pages/admin/GoogleWorkspacePage'));
const AdminUsersPage = lazy(() => import('../pages/admin/AdminUsersPage'));
const AdminReportsPage = lazy(() => import('../pages/admin/AdminReportsPage'));
const AdminLeadsPage = lazy(() => import('../pages/admin/AdminLeadsPage'));
const AdminAdsPage = lazy(() => import('../pages/admin/AdminAdsPage'));
const AdminTaxonomyPage = lazy(() => import('../pages/admin/AdminTaxonomyPage'));
const AdminSystemPage = lazy(() => import('../pages/admin/AdminSystemPage'));
const AdminBrandingPage = lazy(() => import('../pages/admin/AdminBrandingPage'));
const AdminLogsPage = lazy(() => import('../pages/admin/AdminLogsPage'));

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

function AdminOnly({ children }) {
  return <AdminRoute>{children}</AdminRoute>;
}

function ProtectedEditor({ basePath, sessionPrefix, children }) {
  return (
    <Protected>
      <EditorRouteId basePath={basePath} sessionPrefix={sessionPrefix}>
        {children}
      </EditorRouteId>
    </Protected>
  );
}

function NewsSearchRedirect() {
  const { search } = useLocation();
  return <Navigate to={newsSearchLocation(search)} replace />;
}

function PublicStaticRoute() {
  const { slug } = useParams();
  return isPublicStaticSlug(slug) ? <StaticPage fixedSlug={slug.toLowerCase()} /> : <NotFoundPage />;
}

function RouterEffects() {
  const location = useLocation();

  useEffect(() => {
    trackPageView(
      location.pathname + location.search,
    );
    // Only sanitized public paths after analytics consent (off by default).
    trackXHubPageView();
  }, [location.pathname, location.search]);

  return (
    <>
      <ScrollToTop />
      <Outlet />
    </>
  );
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<RouterEffects />}>
      <Route
        path="quan-tri"
        element={
          <AdminOnly>
            <AdminLayout />
          </AdminOnly>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="kiem-duyet" element={<ModerationQueuePage />} />
        <Route path="bai-viet" element={<AdminArticlesPage />} />
        <Route path="seo" element={<AdminSeoPage />} />
        <Route path="media" element={<AdminMediaPage />} />
        <Route path="du-an" element={<AdminProjectsPage />} />
        <Route path="du-an/moi" element={<ProjectWorkspacePage />} />
        <Route path="du-an/:id" element={<ProjectWorkspacePage />} />
        <Route path="cong-dong" element={<AdminManagedContentPage type="community" />} />
        <Route path="nha-dat" element={<AdminManagedContentPage type="property" />} />
        <Route path="viec-lam" element={<AdminManagedContentPage type="job" />} />
        <Route path="binh-luan" element={<AdminCommentsPage />} />
        <Route path="theo-doi-nguon" element={<AdminSourceWatchPage />} />

        <Route path="bai-viet/moi" element={<GoogleDocsArticleLauncher />} />
        <Route path="bai-viet/docs/moi" element={<GoogleDocsArticleLauncher />} />
        <Route path="bai-viet/:id" element={<ArticleWorkspacePage />} />
        <Route path="bai-viet/:id/sua" element={<ArticleWorkspacePage />} />
        <Route path="bai-viet/:id/docs" element={<GoogleDocsArticleLauncher />} />

        <Route path="nguoi-dung" element={<AdminUsersPage />} />
        <Route path="bao-cao" element={<AdminReportsPage />} />
        <Route path="khach-hang" element={<AdminLeadsPage />} />
        <Route path="quang-cao" element={<AdminAdsPage />} />
        <Route path="phan-loai" element={<AdminTaxonomyPage />} />
        <Route path="google-workspace" element={<GoogleWorkspacePage />} />
        <Route path="thuong-hieu" element={<AdminBrandingPage />} />
        <Route path="he-thong" element={<AdminSystemPage />} />
        <Route path="nhat-ky" element={<AdminLogsPage />} />
      </Route>

      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="tin-tuc" element={<ArticlesPage />} />
        <Route path="tin-tuc/:id/:slug" element={<ArticleDetailPage />} />
        <Route path="tin-tuc/:slug" element={<ArticleDetailPage />} />

        <Route path="quy-hoach" element={<Navigate to="/tin-tuc?category=quy-hoach" replace />} />

        <Route path="tim-kiem" element={<NewsSearchRedirect />} />
        <Route path="khu-vuc/:slug" element={<AreaPage />} />
        <Route path="lien-he" element={<ContactPage />} />
        <Route path="trang/:slug" element={<PublicStaticRoute />} />
        <Route path="gioi-thieu" element={<StaticPage fixedSlug="gioi-thieu" />} />
        <Route path="dieu-khoan-su-dung" element={<StaticPage fixedSlug="dieu-khoan-su-dung" />} />
        <Route path="chinh-sach-quyen-rieng-tu" element={<StaticPage fixedSlug="chinh-sach-quyen-rieng-tu" />} />
        <Route path="quy-dinh-dang-bai" element={<StaticPage fixedSlug="quy-dinh-dang-bai" />} />
        <Route path="dieu-khoan" element={<StaticPage fixedSlug="dieu-khoan-su-dung" />} />
        <Route path="chinh-sach-quyen-rieng" element={<StaticPage fixedSlug="chinh-sach-quyen-rieng-tu" />} />

        <Route path="dang-nhap" element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="dang-ky" element={<GuestRoute><RegisterPage /></GuestRoute>} />
        <Route path="quen-mat-khau" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
        <Route path="dat-lai-mat-khau/:token" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />

        <Route path="xac-thuc-email" element={<Protected><VerifyEmailPage /></Protected>} />
        <Route path="xac-thuc-so-dien-thoai" element={<Protected><VerifyPhonePage /></Protected>} />
        <Route
          path="gui-tin"
          element={
            <ProtectedEditor basePath="/gui-tin" sessionPrefix="news-tip">
              <NewsTipPage />
            </ProtectedEditor>
          }
        />
        <Route
          path="gui-tin/:editorId"
          element={
            <ProtectedEditor basePath="/gui-tin" sessionPrefix="news-tip">
              <NewsTipPage />
            </ProtectedEditor>
          }
        />

        <Route path="tai-khoan" element={<Protected><AccountLayout /></Protected>}>
          <Route index element={<AccountOverviewPage />} />
          <Route path="ho-so" element={<ProfileSettingsPage />} />
          <Route path="bao-mat" element={<SecurityPage />} />
          <Route path="phien-dang-nhap" element={<SessionsPage />} />
          <Route path="thong-bao" element={<NotificationsPage />} />
          <Route path="tim-kiem-da-luu" element={<SavedSearchesPage />} />
          <Route path="hoat-dong" element={<ActivityPage mode="all" />} />
          <Route path="hoat-dong/tim-kiem" element={<ActivityPage mode="search" />} />
          <Route path="hoat-dong/binh-luan" element={<ActivityPage mode="comment" />} />
          <Route path="hoat-dong/da-thich" element={<ActivityPage mode="like" />} />
          <Route path="noi-dung" element={<MyContentPage />} />
          <Route path="bai-viet" element={<Navigate to="/tai-khoan/noi-dung" replace />} />
          <Route path="tin-nha-dat" element={<Navigate to="/tai-khoan/noi-dung?type=property" replace />} />
          <Route path="da-luu" element={<BookmarksPage />} />
          <Route path="bao-cao" element={<ReportsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>,
  ),
);

export default function App() {
  return (
    <ErrorBoundary>
      <BrandingProvider>
        <ToastProvider>
          <AuthProvider>
            <TaxonomyProvider>
              <Suspense fallback={<PageLoading />}>
                <RouterProvider router={router} />
              </Suspense>
            </TaxonomyProvider>
          </AuthProvider>
        </ToastProvider>
      </BrandingProvider>
    </ErrorBoundary>
  );
}
