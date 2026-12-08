# NEWSROOM V1 — Kiểm kê bề mặt legacy và kế hoạch cô lập

**Ngày:** 07/12/2026. **Đối chiếu source:** main `f7a8dc88f15eb6fd6d46a575d14917546ac2c63d`. **Trạng thái:** audit source ban đầu, chưa thay runtime. Không coi đây là danh sách đã khóa hết; NW01 phải quét toàn repo và kiểm chứng môi trường thực. Các endpoint dưới đây là bề mặt cần xử lý, không phải chỉ dẫn public cho người đọc.

## A. Route frontend

| Nhóm | Route hiện thấy trong client/src/app/App.jsx | Hướng xử lý NW01 |
| --- | --- | --- |
| Bài viết | /, /tin-tuc, /tin-tuc/:slug, /tin-tuc/:id/:slug, /quy-hoach | Giữ; canonical/alias tương thích |
| Cộng đồng | /cong-dong và các route detail/create | Archive toàn bộ, bỏ import/prefetch và route |
| Sàn nhà đất | /bat-dong-san, /nha-dat và các route detail/alias | Archive; không redirect sang chuyên mục BĐS nếu không có nội dung tương đương |
| Việc làm | /viec-lam và detail | Archive |
| Hồ sơ công khai | /thanh-vien/:username | Archive; đổi byline bài viết thành tên chữ nếu không còn URL tác giả |
| Dịch vụ | /tu-van, /tu-van-kien-truc, /uoc-tinh-chi-phi-xay-dung, /tim-homestay, /dat-villa | Archive; giữ LeadPage/source/dữ liệu |
| Đăng bài đa loại | /dang-bai, /dang-bai/{cong-dong,nha-dat,viec-lam} và editorId, /studio/{cong-dong,bat-dong-san,viec-lam} và editorId | Archive; giữ các file create/studio; gửi tin /gui-tin và /gui-tin/:editorId vẫn protected, không tự xuất bản |
| Khu vực | /khu-vuc/:slug | Hiện AreaPage gọi cả 4 loại feed; tạm ngừng công khai hoặc chuyển sang chỉ bài viết trước khi giữ URL; kiểm tra SEO theo từng khu vực |
| Static page | /trang/:slug, /gioi-thieu, /lien-he, điều khoản/chính sách/quy định | Giữ trang thực sự phục vụ trang tin; allowlist slug public, không lộ landing cũ qua generic route |
| Search | /tim-kiem | Giữ, chuyển article-only, loại user/legacy tabs/facets/filter/result |
| Auth và tài khoản | /dang-nhap, /dang-ky, /quen-mat-khau, /dat-lai-mat-khau/:token, /xac-thuc-*, /tai-khoan/* | Giữ auth/bảo mật/profile cá nhân; kiểm kê /noi-dung, /bai-viet, /tin-nha-dat, /da-luu, /hoat-dong, /tim-kiem-da-luu, /bao-cao, thông báo; bỏ route chỉ dành legacy, lọc dữ liệu dùng chung theo bài viết; không làm mất quyền truy cập nội bộ hợp lệ |
| Admin | /quan-tri và children, hiện có cong-dong/nha-dat/viec-lam/khach-hang | Giữ admin biên tập + RBAC; quyết định riêng route admin cũ nào cần để vận hành/lưu trữ, mặc định không quảng bá; archive route admin chỉ dành module cũ nếu không cần truy xuất lịch sử. Không mở admin ra public |

Không xóa file page. URL legacy không được match một route hiển thị trang cũ; trả trang lỗi noindex trong SPA và 404/410 HTTP tại môi trường thật. Bảo toàn file/DB, không dùng migration destructive.

## B. Điểm gọi/link client đã xác minh

| File | Bằng chứng/việc cần làm |
| --- | --- |
| client/src/app/App.jsx | lazy imports + public routes + protected legacy studio redirect + property alias; gỡ wiring, giữ source |
| client/src/utils/portalNavigation.mjs + components/layout/PrimaryNavigation.jsx | config menu và dynamic prefetch của PropertiesPage/JobsPage/CommunityPage; chuyển article categories |
| client/src/components/layout/MobileBottomNav.jsx | /dang-bai và /cong-dong, prefetch; chuyển nav đọc tin hoặc bỏ sau thiết kế |
| client/src/components/layout/SiteHeader.jsx | link Đăng bài desktop/drawer, link HOLA Maps; ưu tiên menu tin; không còn link legacy |
| client/src/components/layout/SiteFooter.jsx | navigation nhà đất/việc làm/cộng đồng + link homestay/villa/chi phí; lọc link |
| client/src/components/layout/PublicLayout.jsx | deferred community composer, CommunityAdRails, route enhancement và ad slots legacy; gỡ khỏi public shell |
| client/src/pages/public/HomePage.jsx | homeFeed, jobs/community/properties và CTA cộng đồng; thay composition tin-only; giữ fallback ảnh, cached feed an toàn và error state |
| client/src/pages/public/SearchPage.jsx | result type article/property/job/community, user profile, property filter; lọc cả request và render, không chỉ CSS |
| client/src/pages/public/AreaPage.jsx | gọi communityApi/propertyApi/jobApi, card cũ; archive hoặc chuyển tin-only |
| client/src/pages/public/ArticleDetailPage.jsx | byline trỏ /thanh-vien; bỏ URL profile cũ; giữ tin liên quan |
| client/src/pages/public/NotFoundPage.jsx | gợi ý /cong-dong, /nha-dat, /viec-lam; thay gợi ý bài viết/chuyên mục |
| client/src/components/layout/AccountLayoutImpl.jsx | shortcut việc làm/cộng đồng; kiểm tra account pages, notification navigation, saved-search, bookmark/activity/report links |
| client/src/components/layout/AdminLayoutImpl.jsx | menu quản trị legacy; giữ quyền quản trị dữ liệu cần thiết, gỡ route/navigation không cần |
| Các bề mặt cần quét tiếp | utils/content.js, notification navigation, taxonomy, media, banner links/redirects, static CMS pages, generated links, source code URL strings, link trong nội dung đã xuất bản, global CSS import và build chunk/prefetch |

## C. Backend, API, discovery

- server/src/routes/index.js đang mount /community, /properties, /jobs, /leads, /users, /drafts, /search, /system và router tương tác dùng chung.
- community.routes.js, property.routes.js, job.routes.js có public GET list/detail (property related); lead.routes.js có POST optionalAuth; không chỉ ngừng UI mà phải chặn mount/route tương ứng theo phạm vi archive. Giữ module/service/model; không thay /admin không liên quan.
- user.routes.js có GET /:username công khai; giữ /me/profile, sessions và bảo mật, kiểm tra /me/posts, listings, bookmarks, reports, activity. Không vô tình xóa auth.
- system/homeFeed.service.js hiện query cả community/property/job; chuyển sang bài viết, giữ contract có version hoặc empty keys tạm để tránh client/cache cũ. Đảm bảo cache không phục vụ feed cũ sau chuyển đổi.
- search.controller.js gọi search.service.js và search.suggestions.js, trả contents/users/areas/facets; bắt buộc giới hạn phía server theo phạm vi article, không dựa vào client. Kiểm tra query type cố tình yêu cầu loại archive, autocomplete, recommend, related, pagination/counts.
- drafts routes, comments, reactions, bookmarks, follows, reports, saved-search, notifications, static pages/banners, media upload/read, background jobs: kiểm tra authorization theo contentType. Giữ article interactions, auth, CMS và reporting hợp lệ; ngừng phát sinh thông báo/alert từ archive. Không tự bật worker hay giảm bảo mật. Audit trực tiếp tài sản CDN nếu yêu cầu khóa cả media cũ; không tuyên bố file đã private nếu chưa làm.
- Kiểm kê integration khác và test cũ. Nếu test legacy giả định API public: cập nhật test public policy, bảo tồn test nghiệp vụ nội bộ/archived; không bỏ test chỉ để xanh CI.

## D. SEO và triển khai

- client/scripts/generate-sitemap.mjs hiện có static route legacy, fetch /community, /properties, /jobs, /areas, ghi sitemap-community.xml, sitemap-properties.xml, sitemap-jobs.xml.
- client/scripts/verify-sitemap.mjs hiện yêu cầu URL legacy và sitemap con; sửa contract để assert URL archive vắng mặt, giữ kiểm tra strict cho news. Điều chỉnh client/scripts/refresh-sitemap-production.sh (hiện yêu cầu các sitemap con cũ), workflow refresh, client/public/sitemap.xml và artifacts đang serve; xử lý sitemap con cũ/đường dẫn cũ không còn hợp lệ.
- client/public/robots.txt chỉ hạn chế khu vực private; robots không phải lớp auth. Kiểm tra Nginx/SPA fallback, CDN cache và HTTP 404/410 thật trước khi nghiệm thu. Không redirect tất cả URL archive về /; không xóa sitemap bài viết thật, không submit index URL lỗi.
- Chốt triển khai đồng bộ frontend/backend/sitemap/cache sau staging, backup và owner approval. Không tự chạy VPS. Cần ghi chính xác URL kiểm thử, SHA, kết quả và rollback.

## E. Ma trận acceptance bắt buộc NW01

| Kiểm tra | Đạt khi |
| --- | --- |
| Route direct | URL legacy list/detail/editor/alias không mở page cũ, noindex + HTTP status đúng |
| Không liên kết | Home/header/footer/menu mobile/search/404/account/banner/related không tạo link archive; không prefetch/import module archived từ public app |
| API | Khách và user thường không đọc/ghi qua direct route hoặc shared APIs; admin đúng quyền vẫn quản trị được dữ liệu cần giữ |
| Search và feed | Chỉ bài viết công khai, không lộ title, count, suggestion hoặc profile legacy; cache cũ không quay lại |
| Sitemap | Tổng/phụ/generator/verify/refresh không chứa URL archive; sitemap tin còn đúng và job refresh không tái sinh URL cũ |
| Data preservation | Không xóa source, bản ghi, media, index; rollback không cần khôi phục dữ liệu đã xóa |
| Hồi quy | Home, article detail, login, RBAC, CMS/SEO, consent X-HUB, error states; build/lint + test route/API/SEO, desktop/mobile |
| Release | Staging direct URL + HTTP + quyền + sitemap có bằng chứng; production chỉ sau duyệt, không đánh dấu PASS sớm |

NW01 có thể chia các commit nhỏ nhưng không được phát hành từng phần gây dangling link hoặc public leak. Tài liệu audit này chưa phải bằng chứng đã ngừng công khai.

## F. NW01A.1 — 07/12/2026

Đã sửa App/public shell, nav/header/footer, news-only Home/Area/rail và search URL trên branch feat/dthl-nw01-newsroom-isolation-20261207. File legacy giữ nguyên. Chưa có CI hoặc nghiệm thu browser. Account/byline/404/notification/contact/CMS/banner, API, sitemap và HTTP vẫn cần hoàn thiện trước merge/release.

## G. NW01 acceptance implementation — 08/12/2026

PR #89: source/API/SEO isolation, shared interactions, article-only bookmarks/notification/saved-search/runtime jobs, taxonomy/contact/banner and render-only CMS link filtering đã có code. Nginx server-context include tại deploy/nginx/newsroom-archive.inc; test regex + disposable Nginx + origin smoke tại scripts/check-newsroom-origin.mjs. HTTP gate kiểm tra 404/410 thực sự, không chỉ React fallback. Không đổi production Nginx tự động. CI đúng SHA và staging còn phải xác minh; media gốc (Cloudinary) và private account own-media quyền hiện hành giữ nguyên, không tuyên bố URL asset đã bị khóa. Tài khoản mixed activity/report/listing UI/API dormant, report article creation và admin lịch sử vẫn giữ.

## NW12 delta — 08/12/2026

Legacy admin UI paths `/quan-tri/cong-dong`, `/quan-tri/nha-dat`, `/quan-tri/viec-lam` join origin 410 policy. UI removal in NW12B. Legacy admin content list/detail retained under pre-existing RBAC for historical access only; old mutations and generic nonarticle moderation closed. `/api/v1/projects` retired (raw tracker); `/api/v1/editorial-projects` is opt-in public allowlist, admin projects unchanged. CRM/leads, ads management, historical reports/comments remain protected. Test actual origin before release.
