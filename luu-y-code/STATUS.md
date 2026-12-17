# STATUS — Trạng thái thực tế dự án DTHL

**Cập nhật lần đầu:** 2026-11-25 (Asia/Bangkok, UTC+07).  
**Repository:** `hoanglamvu04/dothihoalac`  
**Mốc code trước NW00:** `main` tại `f7a8dc88f15eb6fd6d46a575d14917546ac2c63d` sau merge [PR #87](https://github.com/hoanglamvu04/dothihoalac/pull/87). Đối chiếu lại HEAD khi đọc.  
**Mốc CI PR gần nhất đã xác minh:** F01 [45535284175](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535284175) PASS; F07 [45535697220](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535697220) PASS. CI push `main` commit merge #82 **PASS toàn bộ**: [ứng dụng run 45535845423](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535845423) (server/client/MongoDB), [frontend 45535845436](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535845436), [Code Notes Gate 45535845546](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535845546).
**Trạng thái tổng thể:** F01/F07/F08 `CODE_MERGED` + `CI_PASS`; OPS01 `CODE_MERGED` + `CI_PASS` trên GitHub, **VPS_NOT_RUN**; **STAGING_CHƯA_NGHIỆM_THU**; **PRODUCTION_CHƯA_TRIỂN_KHAI_BẢN_MỚI**.

## DTHL-NW-M03 — Always-visible mobile header (17/12/2026)

- Owner requested persistent menu/logo/search masthead on phones. At <=760px force effective always mode, disable scroll compaction and hide obsolete drawer display preferences; retain stored desktop/tablet preferences and existing sticky layout. Added Chromium phone regression for stored manual mode, scroll and activator absence. CI pending; no local browser or VPS deployment performed.

## DTHL-OPS04 — SentinelX / HOT cho Đô Thị Hòa Lạc (15/12/2026)

- **DOCS_DONE / READ_ONLY_OK / DEPLOY_BLOCKED.** Owner yêu cầu áp dụng mô hình X-HUB cho DTHL: code → GitHub → main → SentinelX HOT → kiểm tra website/API → vá lỗi. Không chờ toàn bộ CI cho thay đổi thường; giữ CI hiện có, required checks, build/rollback và gate dữ liệu/bảo mật. Thêm [DTHL_SENTINELX_VPS_RUNBOOK.md](DTHL_SENTINELX_VPS_RUNBOOK.md) và cập nhật AGENTS/README/HANDOFF/VPS_COMMANDS.
- Live 15/12: SentinelX label xhub-vps operational=true, user sentinelx; checkout /var/www/dothihoalac root:root, Git read bị dubious ownership. Local API readiness, public home và article list đều HTTP 200. DTHL wrapper /usr/local/sbin/dthl-agent không tồn tại; sudo -n -l với ba action status/deploy-frontend/deploy-full trả command not found. **Không có quyền deploy DTHL riêng đã xác minh**. Không tự sửa sudoers/owner/agent allowlist, không mượn xhub-agent, không đụng app/site khác.
- GitHub main lúc kiểm tra fa13d541cfb85337470320c5809cce5ad29511cc: [Code Notes 49258295200](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49258295200) và [application 49258295198](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49258295198) đều PASS. Runtime SHA chưa xác minh; HTTP 200 không chứng minh deploy M02.
- Việc tiếp: admin cấp/review wrapper DTHL tối thiểu (status, frontend; full chỉ sau audit startup/index + coordinated rollback), xác minh exact release marker/SHA, build, readiness/smoke và quyền lệnh. Không có deploy script mới được cài trong phiên này. Chỉ thay tài liệu, không restart, không thay DB/Nginx hoặc quyền VPS. Không chạy suite mới vì docs-only; không cần deploy.

## DTHL-NW-M02 — Desktop editorial polish + account subpages (13/12/2026)

- **14/12/2026 — CODE_MERGED / PR_CI_PASS:** [PR #113](https://github.com/hoanglamvu04/dothihoalac/pull/113) merged into `main` at `1ade22ea1bc2f9c72a4d142b1e078589c99146fe`. Exact tested code head `a36bbddce26a7636ddc5eb4ed883c32d5e81a130`: [frontend 49257511423](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49257511423), [application 49257511413](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49257511413) and [Code Notes 49257511531](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49257511531) all SUCCESS. Client job confirms 77/77 unit tests and 13/13 browser test entries (12 subtests plus parent), zero failed/skipped: Chromium six widths, desktop hierarchy, all five account subpages at 320/390/1440, commune dividers/carousel and WebKit iPhone 13. Server, isolated MongoDB and VPS-helper jobs also PASS. Main push CI is separate and was not yet verified when this docs-only record was written. No VPS deployment or real-device acceptance performed.
- 14/12/2026 follow-up, PR [#113](https://github.com/hoanglamvu04/dothihoalac/pull/113): verified head `f199d5c` frontend [49009241239](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49009241239) and notes [49009241278](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49009241278) PASS, application [49009241293](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49009241293) FAIL in four browser subtests. Server, isolated MongoDB and VPS-helper jobs PASS. Causes: stale 26px desktop headline expectation at 1024/1440, reduced commune-divider spacing, legacy account CSS overriding the M02 card contract. Fix the desktop expectation to the intended responsive 24/30px while keeping tablet 26px; restore approved 16px divider spacing; make scoped account card and >=44px action styles win over legacy rules at all widths, with matching mobile back-button tracks. Keep existing assertions and add actual action-height coverage plus useful route/width failure messages. Local production build (isolated static sitemap), browser-test syntax and diff checks PASS. Local browser execution blocked: Chromium launcher has no binary, pinned Playwright download returns HTTP 403; no browser PASS claimed. Replacement full Chromium/WebKit CI pending; no VPS deployment.
- Implemented M02 scope: at >=1024px, home uses three columns (large lead, secondary stories, latest), square photos, stronger lead typography, local feeds two columns where room permits, topics compact and one actual popular-news rail beside local/topics. Existing popular selection/no-repeat logic, four-row commune carousel, lazy fetch, public data, mobile ordering, routing, search and SEO retained; no duplicate requests, no fake content. At 1024–1179 with rail local uses one column to avoid narrow cards. Tablet and phone news styles unchanged; desktop listing gets matching width, lead hierarchy and contextual rail.
- Account: desktop icon sidebar with active route; profile, security, sessions, notifications and saved-news use shared green/neutral styling, consistent cards, inputs and buttons, including mobile subpages. Existing authenticated APIs, validation, actions, routes and three-slot dock preserved. Saved-news presentation replaces inline styles; notifications copy no longer mentions archived jobs. No API, DB or dependencies changed.
- Browser regressions: desktop 1024/1440 with unique popular fixture, geometry/hierarchy/clamp/order; authenticated account overview and five subpages at 320/390/1440. Existing mobile suite retained. All PR browser checks PASS after the 14/12 correction above; real-device acceptance remains pending, no VPS deployment. Desktop design choices based on owner scope, not a separately approved mock.
- Base b30283b: merge 42d0831 CI 3/3 PASS (48967269995, 48967270035, 48967269963), notes push checks PASS (48967293185, 48967293176). Sitemap refresh 48920028312 attempt 2 PASS (67 URLs, 50 news). Production monitor 48952986665 fails obsolete public community feed check; out of scope, do not reopen archived API.

## DTHL-NW-M01.24 — Tìm kiếm tin tức thông minh V1 (12/12/2026)

- CODE_MERGED / PR_CI_PASS. The /api/v1/articles public list used literal full-query regex. Add bounded Vietnamese accent-tolerant search across title/summary/body, AND distinct terms, known phrase aliases BĐS/ĐHQG/KCN/KĐT/UBND/HĐND/QL21/quy hoạch, relative date intent at query edges (today/yesterday/current week/last seven calendar days in UTC+7), generic latest phrases. Explicit dates override natural dates. Empty punctuation-only or excessive-term requests return zero, not all. Preserve public/published/not-deleted and taxonomy filters, pagination, stable tie-breaks, bodyText privacy; unchanged ordinary feed and popular sort. Relevance opt-in via sort=relevance (default for UI keyword searches) ranks phrase/headline/summary above body in Mongo before page hydration, bounded maxTimeMS 8s; no index migration, AI service or fuzzy typo matching. UI adds Phù hợp tab, visible recovery CTA and explicit broaden-to-all link without silently dropping filters. Unit, existing isolated Mongo integration and browser regressions added; PR #112 head 04612c3 passed all three code CI workflows (frontend 48966813282, application 48966813243, notes 48966813285); merged main 42d0831. Main push CI, VPS deployment, production latency and live article results not yet verified.
- M01.23 main 0e0e71e code CI 3/3 PASS; production smoke monitor separately failed, outside scope.

## DTHL-NW-M01.23 — Đồng bộ nút thao tác và giao diện tài khoản (12/12/2026)

- CODE_DONE / CI_PENDING. Owner screenshot confirms M01.22 reaction labels now inline; asks same style for Save/Share/Report and polish account UI. Public article actions use matching pills, icon and text side-by-side, all three utility buttons on one row and two reaction buttons on separate phone row; compact gaps on narrow screens, 44px targets. Existing API, preview, auth, stored article content, and square photos unchanged. Account overview gains real name/avatar (initials fallback), green profile hero, grouped link cards for seven existing routes, consistent icon/label/descriptions. Fix legacy five-column account dock to three equal columns and hide during drawer; no new account capabilities or DB changes. Other account subpages retain existing layout/styles. Browser checks actual utility geometry at six widths and WebKit, protected account fixture with desktop/320/390 widths and dock slots. CI/device acceptance pending; no VPS deployment.
- M01.22 main 7bff09a code CI 3/3 PASS (frontend 48942138475, application 48942138664, notes 48942138520).

## DTHL-NW-M01.22 — Ảnh góc vuông và nút cảm xúc một dòng (12/12/2026)

- CODE_DONE / CI_PENDING. Owner reports rounded inline photos and stacked thumb icon/text on iPhone. Scope zero radius to public article cover, figure and body photos, including imported inline styles; do not crop images to 1:1 or change dimensions. Make Like/Dislike buttons inline flex, icon and text centered horizontally, both buttons on one row with 8px gap, min-height 44px. On phone keep utility actions on their own row; no change to reaction logic/auth/API, other cards, admin or stored Docs. Retain M01.20 typography and spacing. Extend existing six-width Chromium and WebKit iPhone 13 regression tests with corner and actual button geometry checks. No VPS deployment or device acceptance yet.
- M01.21 main c9b1e43 code CI 3/3 PASS (frontend 48736047597, application 48736047561, notes 48736047909). Separate production smoke monitor 48829940831 failed; not diagnosed in this UI-only task. M01.22 CI pending.

## DTHL-NW-M01.21 — Thu gọn nhóm chuyên mục mobile (11/12/2026)

- CODE_DONE / CI_PENDING. Owner marks excess rows in PA3 drawer. Show Home/Latest + first four categories (six links total) and first four configured communes; each group has an independent accessible Xem thêm / Thu gọn toggle only when more items exist. Keep current active route visible by replacing the fourth slot when necessary, without changing taxonomy ordering in expanded state. Preserve all real routes, focus trap, desktop/mobile header rail, utilities and account. Reopening the drawer resets collapsed state. Browser test with seven categories/nine communes covers independent toggles, counts and hidden active route. No API/DB changes or VPS deployment.
- M01.20 main 60eff72 CI 3/3 PASS (frontend 48715413866, application 48715414036, notes 48715414039). M01.21 CI and actual device review pending.

## DTHL-NW-M01.20 — Cân khoảng cách trên/dưới trong bài (11/12/2026)

- CODE_DONE / CI_PENDING. Owner reports previous reader spacing too tight above and too loose below. Keep line-height 1.5; use equal 6px block margins for paragraphs/lists and 8px for headings/figures, 6px image-caption gap. Normal adjacent block margin collapse avoids adding two margins; preserve first/last edge resets, hidden empty Docs paragraphs, image size and content. Add actual rendered gap assertions (5–8.5px tolerance) in addition to computed margins. Only public article layout; no API/DB/admin or Docs changes. Exact spacing chosen by editor implementation, pending owner review on device.
- M01.19 main 1e84f4a CI 3/3 PASS: frontend 48713802749, application 48713802796, notes 48713802799. M01.20 CI and VPS deployment pending.

## DTHL-NW-M01.19 — Chuẩn giãn dòng bài chi tiết 1.5 (11/12/2026)

- CODE_DONE / CI_PENDING. Owner reports excessive whitespace between paragraphs, image captions and subheadings. Public article reader only: normalize text to unitless line-height 1.5 on desktop/mobile, paragraph spacing .5em, heading spacing .75em/.35em, figure margin 12px/8px, caption gap 4px and remove inherited 24px image margins inside figures. Hide empty Docs spacer paragraphs; retain content, image sizing, captions, headings, lists and admin/Docs data. Scoped important rules override imported inline spacing. Browser fixture exercises inline styles, blank paragraphs and figures at existing viewport sizes. Previous main aa6f2a9 code CI not fully verified. New CI and real-device verification pending; no VPS deployment.

## DTHL-NW-M01.18 — PA3 drawer + quick metadata JSON (11/12/2026)

- CODE_MERGED / PR_CI_PASS. Minimal PA3 drawer with semantic category icons, clear group headings, separators and rounded search. Preserve links, focus trap, taxonomy and green active state. Add JSON metadata input in Article Workspace, explicit apply or save + existing authorized Google Docs publish flow. Resolve names/slugs to real taxonomy, prefer unambiguous Newsroom commune for plain commune names; reject unknown keys/status/content/media-rights overrides; omitted fields unchanged. Show saved/unsaved area, public status, date and saved commune link; distinguish other legacy areas by type/slug. No data migration or backend changes. Production API not accessible for verifying the particular article, so root cause is not established. Existing Docs body and media stay unchanged except normal sync at explicit publish; full article body JSON creation is outside this change.
- M01.17 main a1e86b4: frontend 48704757140, application 48704757131, notes 48704757180 all PASS. PR #111 head 3f8c0d6: all three code CI workflows PASS (frontend 48708648835, application 48708648799, notes 48708648962); merged main e050255. Main push CI and VPS acceptance pending. No VPS deployment.

## DTHL-NW-M01.17 — Bốn hàng tin mỗi trang xã (11/12/2026)

- CODE_DONE / CI_PENDING. Owner requests four rows per visible commune carousel column rather than two. Shared column size 4; initial five columns request 20 articles, advancing to column 2/3 prefetches 4 each from API pages 6/7. Last column may have fewer articles; no synthetic filler. Preserve nine areas, snapshot, deduplication, lazy activation, arrows, swipe, row dividers and all other surfaces. Update unit and browser coverage; no backend/database changes or VPS deployment.
- M01.16 main `a1d4329`: all three code CI workflows PASS (frontend 48622811563, application 48622811489, notes 48622811464). Separate production smoke monitor 48687154432 failed; production health not verified, not investigated in this layout task.

## DTHL-NW-M01.16 — News Feed V4 (11/12/2026)

- CODE_DONE / CI_PENDING. Base main `46ba200`. Owner approved compact mobile newspaper feed. One large lead (16:9, two-line title), left 4:3 thumbnails in secondary, commune and topical rows, 16px/500 shared card type, 12px metadata, subtle separators. Keep text-only for missing/failed images, real taxonomy and rolling two-card commune carousel. Listing first page without search: lead + compact rows, preserve filters, heading, URL sort/pagination; search results compact. Drawer groups news, real configured communes, utilities, account; preserve focus trap, search, auth, borderless centered masthead and active green rail. No backend/DB/SEO route changes.
- Browser assertions updated for approved geometry and typography, retained headline clamp, rail, carousel, focus and filters. Risk: cross-browser geometry and existing fixture assumptions; CI and actual device acceptance pending. No VPS deployment. Original HTML prototype unavailable in this session; implemented from approved behavior and current React source.

## DTHL-NW-M01.15 — Bỏ dứt điểm viền thanh chuyên mục mobile (09/12/2026)

- Owner still sees a line after M01.14. Main `bca4fae` CI 3/3 PASS; the existing regression checked only the outer wrapper. Source mobile-shell-v2.css retains a 1px masthead bottom divider immediately above the rail. Reset that divider and explicitly reset border/radius/shadow on both mobile rail layers using scoped important declarations. Preserve 14px margins, 14px/500 labels, 44px targets, active green 26x2 indicator, focus-visible outlines, swipe, desktop and remaining layout. Public live CSS could not be verified; no assertion that the reported production frame was caused by a particular selector rather than cache/deploy.
- Expand existing Chromium/WebKit computed-style tests for inner rail borders/radii/shadow and adjacent masthead line, retaining all original indicator checks. New CI pending; no VPS deployment.

## DTHL-NW-M01.14 — Bỏ viền thanh chuyên mục (09/12/2026)

- Chủ dự án yêu cầu bỏ khung ngoài bo góc của thanh PA3 sau khi xem trên điện thoại. Mobile category wrapper: border/radius/shadow 0; preserve 14px page margins, typography, touch targets, single green active underline, horizontal scroll and all routes. No other header/content/desktop/backend changes.
- Update existing Chromium/WebKit regression to assert all four outer borders and shadow absent, keep all active indicator and navigation checks. CODE_DONE / CI_PENDING; no VPS deployment.
- M01.13 PR #108 merged main `25c70e4`, main push CI 3/3 PASS: application 48263891736, frontend 48263891723, notes 48263891717.

## DTHL-NW-M01.13 — Thanh chuyên mục PA3 (09/12/2026)

- Chủ dự án chốt đúng mẫu PA3 trong ảnh tham chiếu: icon Trang chủ còn nguyên, một khung ngoài viền nhạt bo nhẹ, liên kết chữ sans-serif không nền, không đóng khung từng mục, duy nhất một gạch xanh mảnh dưới mục đang chọn. Mobile only: align rail to 14px page margins, 9px outer radius, 14px/500 type, 44px touch targets, 26x2px indicator; scoped override for legacy theme/palette active fill and red inset box-shadow. Preserve current routes, real taxonomy, accessible labels, active state, horizontal scroll, logo, search/menu, dock, all news content and desktop.
- Add computed-style browser checks for home/category/latest active link, no legacy fills/shadows, size, rail geometry, indicator and home icon in Chromium mobile widths and WebKit. CODE_DONE / CI_PENDING; not deployed or verified on actual iPhone.
- M01.12 PR #107 merged main `6f9b131`, push CI 3/3 PASS: application 48261095355, frontend 48261095191, notes 48261095060.

## DTHL-NW-M01.12 — Thu gọn ngày giờ Tin mới nhất (09/12/2026)

- Phản hồi ảnh iPhone: cột ngày giờ bên trái gây khoảng trắng, làm tiêu đề quá hẹp. Mobile home timeline now uses one full-width column, headline first (18px/600, two-line clamp), muted 12px real date/time immediately below, 4px gap, 10px row padding. Retain three stories, subtle panel, dividers, headings, full-list link and carousel. Desktop retains previous visual order; no data/API changes.
- Update Chromium/WebKit geometry acceptance: title full width, metadata aligned underneath, actual date preserved; retain all existing checks. CODE_DONE / CI_PENDING; production not deployed.
- M01.11 PR #106 merged main `ca1a446`, main push CI 3/3 PASS: application 48256904419, frontend 48256904416, notes 48256904438. Owner screenshot confirms mobile deployment of that layout.

## DTHL-NW-M01.11 — Giảm rối trang chủ / nhịp biên tập tối giản (09/12/2026)

- Chủ dự án duyệt sau khi xem M01.10 trên iPhone. Mobile home: one lead + two secondary; absent/failed images become full-width text-only cards including local/topic/popular cards. Real images and uncropped lead remain. Three actual latest headlines (also on desktop home; full news route unchanged), date/time beside title at 18px/600, quiet surface-2 panel, heading link, no clock or heavy green rule. One subtle red section marker across mobile home. Preserve thin separators, nine-commune order, two rows, rolling prefetch, data/routes. Desktop grid unchanged.
- M01.10 main `4ebcbc5` push CI frontend and notes PASS; application [48254086911](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48254086911) failed WebKit portrait fixture wait; Chromium, server/Mongo/VPS passed. Use dedicated portrait .svg URL from single mock, retain decoded portrait/contain, broken-image and glyph checks. Add mobile panel/no-image/three-story assertions. Keep lazy-area test outside preload margin with short viewport and real lead. CODE_DONE / CI_PENDING, VPS/iPhone verification pending.

## DTHL-NW-M01.10 — Làm gọn màn hình đầu trang chủ mobile (09/12/2026)

- Chủ dự án không hài lòng với màn hình đầu đang bắt đầu bằng một ảnh lớn và các thẻ full-width nối dài. Chỉnh riêng Tiêu điểm: restore compact section heading with brand red marker and real link, lead 16:9 contain (keep full infographic/notice, possible letterboxing), two-line summary; two secondary stories as compact text-left / 29% thumbnail-right rows, no secondary summary, smaller labeled fallback. Same title class/18px/700/two-line clamp, metadata, square images and dividers. Desktop, header/dock, commune and topic full-size cards, section order, data/SEO/API unchanged.
- Presentation-only change; owner allows merge before full CI if no known failure or mandatory gate. Adapt existing geometry checks for intentional new lead/secondary sizes while retaining actual glyph parity, line-clamp, broken image and all existing navigation/pagination tests. WebKit uses a portrait fixture to verify no crop; Chromium still verifies failed lead image. CODE_DONE / CI_PENDING, no physical-device review or VPS deploy.
- M01.9 #104 previously merged main `d7ed7a3` and now verified exact PR head `783284a` CI 3/3 PASS (48249524115,48249524022,48249524032).

## DTHL-NW-M01.9 — Đường phân cách thẻ tin (09/12/2026)

- Chủ dự án muốn có đường kẻ giữa hai tin trong cụm xã như ảnh iPhone. Existing article-level divider is vulnerable to shared CSS and the nested last-child selector matches every wrapped article. Move the divider to adjacent explicit carousel item wrappers, using existing --brand-border-strong, 1px, 16px spacing on each side; remove trailing/double article borders. Strengthen existing mobile homepage card separators with the same brand token. Keep card content, image ratios, typography, page order and lazy/swipe behavior.
- Browser acceptance checks actual computed wrapper border, full width, spacing and absence of trailing/double lines in Chromium mobile/desktop and WebKit iPhone 13; existing pagination and six viewport checks retained. PR #104 merged main `d7ed7a3` per owner authorization for small UI changes without waiting for CI; at merge frontend and Code Notes PASS, application CI still running. Actual iPhone appearance not yet verified. No BE/DB/Nginx changes.
- Previous M01.8 #103 merged main `36af58c`; main push CI [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48221203026), [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48221203040), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48221202998) all PASS.

## DTHL-NW-M01.8 — Ưu tiên tin 9 xã trên trang chủ (09/12/2026)

- Chủ dự án đã xem giao diện cụm xã trên thiết bị thật và yêu cầu đưa toàn bộ tin theo xã lên trên. Chuyển block ngay sau Tiêu điểm và Tin mới nhất, trước các nhóm chuyên mục; giữ thứ tự 9 xã, StoryCard, hai hàng, pagination, lazy load và rolling prefetch. Không sửa backend, DB, CSS hay các route.
- Browser regression checks exact section order, topical sections below, and retains all rolling buffer/lazy request assertions. CODE_DONE / CI_PENDING; VPS chưa triển khai bản này.
- M01.7 PR #102 HEAD `b737121` passed 3/3, merged main `59b335b`; main push CI [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48217761937), [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48217762043), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48217760052) all PASS. Owner screenshot shows Yên Xuân feed populated; other communes/catalog deployment not independently verified.

## DTHL-NW-M01.7 — Backend + danh mục 9 xã (09/12/2026)

- M01.5/M01.6 PR #101 exact HEAD `0825a4b` CI 3/3 PASS (48035739106,48035739008,48035739360), merged main `858f832`. No VPS verification.
- Source seedAreas has Hòa Lạc functional_zone (hoa-lac) and Thạch Thất district (thach-that), plus existing communes; production records may differ. Add a fixed nine-commune backend plan and idempotent insert-only service. Reuse existing commune IDs/slugs/name/metadata; if legacy type occupies plain slug, create distinct xa-* only when no commune match exists. No article reassignment, deletion, reparenting or reactivation; inactive/hidden/ambiguous/conflicting records need explicit review. Require physical unique slug index for writes. No automatic startup migration.
- Article editor groups available nine communes first in its area select, preserves legacy choices/current IDs, and refuses ambiguous/cross-key area mappings for feeds. Admin Khu vực panel shows all nine statuses and legacy matches, protected GET plan + POST confirm using existing taxonomy/system permissions and audit per created record; invalidate taxonomy cache. CLI defaults read-only; --apply adds missing records only with explicit operator action and existing MONGO_URI. Fresh seed adds catalog; legacy area seed now insert-only to preserve existing records.
- Unit and isolated Mongo E2E cover missing/existing/legacy collisions, blocked cases, repeat apply, auth, audit, public taxonomy and article filtering. Frontend test checks legacy separation. CODE_DONE / CI_PENDING; actual production catalog, deployment, and manual assignment of old articles still pending.

## DTHL-NW-M01.6 — Tin theo 9 xã, carousel 2 hàng và prefetch cuốn chiếu (08/12/2026)

- Owner requests Yên Xuân, Hòa Lạc, Yên Bài, Đoài Phương, Thạch Thất, Hạ Bằng, Tây Phương, Kiều Phú, Phú Cát in that order. Reuse the existing home StoryCard below existing topical sections, one full-width swipe column containing up to two cards at every viewport, arrows/page counter and canonical area link. Desktop uses side-by-side media/copy within each card to avoid oversized images. No legacy routes.
- Resolve active commune taxonomy by normalized exact name/slug; unavailable mapping displays a compact truthful notice, no guessed query or fake link. Use existing public area API (primaryAreaId or areaIds); no DB migration or inference from headlines. Multi-area articles may legitimately appear in different sections.
- Mount only after the existing homepage feed has settled to prevent premature area requests during layout loading. Lazy IntersectionObserver (240px near viewport); one initial request with limit 10, then sequential limit 2/page 6,7,... when visiting column 2,3,... . Stable publishedTo snapshot, dedupe by article ID/slug, preserve fetched columns, stop at total, abort on unmount, show empty/error/retry. API data prefetch is not forced image download (existing lazy image loading). Offset pagination may shift if existing articles are edited/deleted during browsing; no guarantee of immutable snapshot.
- Fix previous M01.5 WebKit CI failure (run 48032894334) where rendered line height rounded to 24px vs CSS 24.84px; compare two-line height against the measured one-line height, retaining actual overflow and ellipsis checks.
- Add unit coverage for mapping/pagination and browser fixture for lazy requests, initial ten, page 6/7, back navigation, dedupe, width and offscreen area. CODE_DONE / CI_PENDING. Both M01.5 and M01.6 in PR #101; no VPS deployment.

## DTHL-NW-M01.5 — Giới hạn tiêu đề thẻ tin 2 dòng (08/12/2026)

- Owner now requests a maximum of two lines with native ellipsis for longer titles, superseding the previous no-clipping card presentation rule. Applies to home lead/secondary/topic, latest timeline, shared listing/related cards and reading/popular rails on mobile and desktop. Single-line titles keep natural height. One shared link class/line clamp; preserve font scale, heading semantics, full link text/accessibility and complete article detail/CMS/SEO titles. No data/API changes.
- Extend browser smoke to check real long/short wrapping, two-line geometry, ellipsis, complete DOM text, and unclamped article h1 on six Chromium widths; home/listing WebKit iPhone 13 checks retain typography parity. CODE_DONE / CI_PENDING; VPS not deployed.
- Previous M01.4 PR #100 merged into main `90db69a`; main CI [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48028561005), [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48028561013), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48028561095) all PASS.

## DTHL-NW-M01.4 — Identical home heading markup and WebKit phone regression (08/12/2026)

- Owner reports first headline still looks larger in iPhone screenshot after M01.3. Lead and lower story were h1 versus h3 with shared computed CSS (previous Chromium CI passed). Yên Xuân source title is all caps; photo alone does not prove actual font inflation. Remove heading-tag differences rather than layering another lead-only size override.
- All home card headlines now use h3/newsroom-card-title and a full-width link; one accessible page-level h1 describes the home document. Shared phone rule explicitly sets font family/18px/700/1.38, normal style/case, 100% text-size-adjust on both heading and link. No zoom restrictions, no rewrite of source titles, desktop lead hierarchy kept. All-caps authored titles may still look optically heavier; editorial recasing is a separate content decision.
- PR #100 initial HEAD f8c7e57: [application CI](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48020966137) Chromium 6/6 PASS, server/MongoDB/VPS helper PASS, WebKit failed at prefixed CSSOM property read (empty string, before glyph assertion). Frontend and Code Notes PASS. Follow-up reads standard then prefixed CSSOM value, checks when exposed; retains mandatory equal computed styles and glyph geometry with <0.5px subpixel tolerance and adds metrics/failure screenshot. No runtime change. New HEAD CI pending; physical iPhone/VPS acceptance pending.
- OPS03 PR #99 passed all 3 workflows (48016611808/48016611880/48016611821), merged main `08c94e5`. First pull may need to restore only build-generated tracked sitemap after inspection; new deploy isolates sitemap output.

## DTHL-OPS03 — Isolate generated sitemap during frontend deploy (08/12/2026)

- Owner reports repeated `REFUSED: tracked local changes found` after successful frontend deploy. Previous VPS status identified tracked client/public/sitemap.xml; current screenshot shows refusal, actual current diff still requires VPS inspection.
- Root cause confirmed in source: npm prebuild generates and verifies sitemap in client/public by default. Deploy now uses isolated SITEMAP_OUTPUT_DIR, copies generated XML/JSON into unpublished dist and verifies again before swap. Keeps normal public assets, existing live API source, rollback and strict Git pull guard. Does not alter existing manual npm build behavior, API, database or Nginx.
- Existing sitemap CI test suite extended with deploy success/failure fixtures using real generator/validator. CI_PENDING; not deployed. One-time restore generated sitemap only after inspecting VPS diff. No blanket reset/clean.

## DTHL-NW-M01.3 — Dùng chung class tiêu đề thẻ tin (08/12/2026)

- Main `fcf5428` (M01.2) verified 3/3 push CI PASS: [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48010984611), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48010984582), [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/48010984591).
- Owner screenshots show both title links inspect at 18px, but requests the exact same class. Add `newsroom-card-title` and `newsroom-card-title__link` to lead, secondary, topic and listing cards. One shared mobile typography selector; remove obsolete 20px rule. Keep semantic h1/h3/h2, source casing, desktop hierarchy, images, metadata and layout. No API/DB changes.
- PR #98 head `cd83d4a` CI 3/3 PASS (48015225454, 48015225432, 48015225450), merged into main `c8b11a3` per owner. Push CI triggered; VPS deployment not performed. Chromium asserts shared classes and computed typography. Uppercase titles authored in CMS remain uppercase.
- Owner directs that all future completed DTHL fixes be merged to main without a separate merge request; retain CI and report blockers, do not conflate merge with production deploy.

## DTHL-NW-M01.2 — Đồng nhất tiêu đề thẻ tin mobile (08/12/2026)

- Main `cc46a7d` (PR #95) verified push CI 3/3 PASS: [Code Notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47990513740), [Frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47990513817), [Application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47990513845).
- Owner phone screenshot: lead title is visibly larger than the following full-width card. Source M01 had an explicit 20px lead override versus 18px cards. Fix <=760px using one shared 18px/700/1.38 title scale for lead, secondary, topic and listing cards; links inherit the same scale. Preserve source title including casing, complete headline (no clipping), sapo 15px/3 lines, metadata 12px, square 3:2 images, navigation and desktop 26px lead. No data or API changes.
- Browser smoke now checks actual computed heading/link sizes and weight on 320/360/390px and retains desktop hierarchy and all six viewport checks. CODE_DONE / CI_PENDING; no VPS deployment or final iOS acceptance.

## DTHL-NW-M01.1 — Compact mobile category listing (08/12/2026)

- User phone screenshot after M01 merge shows the global taxonomy rail plus a second category rail, search field, filter disclosure and category chip consuming the screen. Main `8215db2` (#94) CI push 3/3 PASS (47988343587/47988343626/47988343599); screenshot confirms rendering, not full production acceptance.
- Remove redundant local rail/breadcrumb/category-only chips on phones <=760px; retain title, sort and one compact "Tìm & lọc" disclosure. Search and advanced filters available inside it, header magnifier opens actual search form. URL/category/area/tag/date/sort semantics and SEO unchanged. Clear mobile extra filters preserves current category/sort. Empty category uses compact text/action instead of large illustration.
- Retain desktop controls, card styling, backend, CMS, DB and archive scope. Browser tests cover duplicated rails, collapsed controls, category filter/search/clear, empty category, header search, all previous viewports. CODE_DONE / CI_PENDING; not deployed.

## DTHL-NW-M01 — Newsroom mobile V2 (08/12/2026)

- Base main `75b7bfc812d4c87338ce5b29496ab7771abc35e6`: PR #93 đã merge theo yêu cầu chủ dự án; CI push main 3/3 PASS (47974920231/47974920714/47974920273). Chủ dự án đã gửi ảnh giao diện Newsroom trên điện thoại; đây là bằng chứng frontend đã hiển thị, không thay thế full origin/API/SEO acceptance.
- Người dùng chốt thẻ ảnh lớn vuông góc, học cách trình bày thẻ tin chứ không sao chép nhận diện/menu Hà Nội Mới. M01 ưu tiên điện thoại <=760px: ảnh 3:2 toàn cột, title trước metadata/sapo, phân cách mảnh, không banner quảng bá, không thẻ dịch vụ. Header logo thật ở giữa, nút menu/truy cập tìm kiếm, taxonomy thật; dock Trang chủ/Chuyên mục/Mới nhất/Ảnh & Video (chỉ khi taxonomy có, fallback Hồ sơ dự án). Menu dùng drawer sẵn có, giữ RBAC/đăng nhập/thông báo/focus; không chồng dock tài khoản/editor/auth. Desktop giữ composition; có điều chỉnh vị trí grid tablet để giữ menu.
- Giữ nguyên API/DB/CMS/SEO và URL archive; không thêm ảnh giả, fallback minh họa có nhãn. Kiểm thử Chromium mở rộng geometry, dock, taxonomy, focus restore, resize và 6 viewport cũ. Trạng thái CODE_DONE/CI_PENDING trên branch M01; chưa merge/deploy. iOS thật còn cần chủ dự án nghiệm thu.

## Newsroom V1 — 2026-12-08: 13/13 CODE_DONE / integrated CI_PASS / STAGING_BLOCKED

- Runtime candidate `2718654115ca1b542c8e6578de3cf808c2d3feee`: [Code Notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106275), [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106290), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106160) all PASS. Application jobs 4/4 PASS: frontend unit 70/70; backend 106 PASS, 1 SKIP; MongoDB E2E 31/31 and read-only audit/preflight PASS; VPS helper 7/7 and disposable Nginx archive PASS; [Chromium](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106160/job/147157135650) all six widths PASS (7/7 Node test entries including parent); production build PASS. Largest JS chunk gzip 122707 bytes (not real CWV).
- PR #93 draft, base main `5c4b1b442d551574035c5768b43331c3362d578b`; candidate ahead 34 / behind 0, GitHub mergeable at time of verification. This is CI evidence on the named code SHA, not a production acceptance or exhaustive independent review of 141 files. This follow-up changes documentation only; recheck current HEAD checks before release.
- Mobile drawer regression resolved by CI. No NW14 needed for V1. Next: isolated staging, real origin 404/410 and sitemap, RBAC/data/source rights, backup/restore, approval, then integrate candidate once and deploy per runbook. No staging access or evidence in this session; keep draft, no merge/deploy, no Google News enablement.

## NW13 — 2026-12-08: sửa mobile drawer (lịch sử trước CI PASS)

- Candidate trước bản sửa `a900e09f54b6c9415da903c4e2d22855f5208665`: [Code Notes PASS](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47969502439), [frontend PASS](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47969502492); [application FAIL](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47969502336), server/MongoDB/Nginx đều PASS, client lint/unit/build PASS, Chromium 2/6 viewport PASS (1024/1440), 4/6 FAIL (320/360/390/768). [Log client](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47969502336/job/147151695949): click trigger phía sau modal tại smoke line 102 bị intercept bởi nút đóng trong drawer.
- Sửa SiteHeader: dialog có tên/aria-modal, focus nút đóng, Tab/Shift+Tab trap, Escape và trả focus về trigger, bỏ backdrop khỏi thứ tự Tab, đóng drawer khi chuyển breakpoint desktop. Smoke kiểm tra nút đóng thật, keyboard reopen/wrap/Escape và scroll lock, giữ toàn bộ test sáu viewport. Không ép click, bỏ assertion, mở lại legacy hoặc đổi backend/DB.
- PR #93 draft; bản sửa cần CI mới trên đúng HEAD. Chưa nghiệm thu staging/origin thật, chưa merge main, chưa deploy. Giữ release gates trong NEWSROOM_RELEASE_CHECKLIST.md. Không bật Google News.

## NW13 — 2026-12-08: regression và release candidate

- NW12A/B CI phát hiện test cũ cho phép `/quan-tri/viec-lam` (frontend runs 47968341061 và 47968430995). Sửa kỳ vọng đúng phạm vi archive, bổ sung test tất cả admin prefix, giữ source; không bỏ test.
- Sửa escape regex Unicode trong sitemap area và payload taxonomy lỗi; test HTTP mock live-source, không dùng dữ liệu production. Bổ sung Mongo RBAC/transition để khóa mutation legacy nhưng giữ read nội bộ.
- Browser smoke distinguishes same-document fragment navigation (skip link on 404) from outbound archived links, asserts no canonical on archive and no dynamic public JSON-LD in draft preview. CI chưa xác minh SHA sửa mới; tiếp tục browser/accessibility trước nghiệm thu. Không merge/deploy bán phần.

## NW13 — browser/accessibility candidate

- Run 47969192448: server/Mongo/Nginx pass; client unit/build passed but Install Chromium failed because ubuntu-latest=26.04 is unsupported by pinned Playwright 1.58.2. Pin client to ubuntu-24.04; no skipped test. Re-run on new SHA.

- Bổ sung skip link, focus/keyboard trap/restore cho dialog, reduced motion, text/media wrap, 404 chỉ link taxonomy tồn tại. Browser job chạy production bundle Chromium qua API fixture và chặn external requests ở 320/360/390/768/1024/1440; kiểm tra homepage/list/article/project/preview/404, fallback ảnh, noindex/canonical, archive href/API, exception và layout overflow. Báo cáo gzip bundle và screenshot khi lỗi (không thay staging/Lighthouse thực).
- Regression fix SHA `563701a` đã PASS ba workflow: [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47968906578), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47968902251), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47968902244). Sửa dispatch path fixture browser để giữ slash; CI browser mới đang chờ. Kiểm tra staging/Nginx thật, taxonomy, dữ liệu, SEO crawl, quyền nguồn, RBAC và rollback còn BLOCKED (không có staging/VPS trong phiên). Xem [NEWSROOM_RELEASE_CHECKLIST.md](NEWSROOM_RELEASE_CHECKLIST.md).

## Định hướng hiện hành — NEWSROOM V1 (07/12/2026)

- Chủ dự án chốt chuyển sang nền tảng tin tức địa phương. Bảo tồn code/dữ liệu cũ, gỡ khỏi public app, route, link, API/discovery và sitemap; không xóa DB. Tin tức/chuyên mục/CMS/SEO/auth/RBAC giữ lại.
- **DTHL-NW00:** tài liệu chuẩn [NEWSROOM_V1.md](NEWSROOM_V1.md), [NEWSROOM_LEGACY_MATRIX.md](NEWSROOM_LEGACY_MATRIX.md), roadmap NW00–NW13, cập nhật AGENTS/HANDOFF. Branch `docs/dthl-newsroom-v1-20261207`; docs only; không thay runtime.
- **DTHL-NW01: IN_PROGRESS / P0 — client boundary trên branch riêng, chưa release**. Source audit cho thấy App.jsx còn đăng ký legacy routes, mobile/header/footer/home/search/area còn link/call, backend còn public routes và sitemap còn fetch/index module cũ. Làm cô lập end-to-end trước khi thay giao diện. Không đánh dấu đã archive khi mới ghi tài liệu.
- Mốc #87 đã merge `f7a8dc8`, CI main đúng SHA đều success: [frontend 47783141785](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47783141785), [application 47783141797](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47783141797), [Code Notes 47783141773](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47783141773).
- Chưa xác minh VPS/HTTP/crawl/index, taxonomy dữ liệu thật hoặc giấy phép/phạm vi nguồn. Không tự bật flags, không deploy, không tự xóa dữ liệu. PR #84 OPS02 là việc độc lập đang mở. UI roadmap cũ lưu lịch sử, không tiếp tục UI04 theo hướng cũ.

### NW01A.1 — 2026-12-07: gỡ route công khai và nguồn tin đa loại

- Base `5c4b1b442d551574035c5768b43331c3362d578b`, branch `feat/dthl-nw01-newsroom-isolation-20261207`. App gỡ route/lazy import của marketplace/community/studio/profile/service, giữ source; static slug allowlist; tìm kiếm chuyển đến bài viết với whitelist; khu vực giữ URL nhưng dùng articleApi. Home và rail mới chỉ gọi articleApi, giữ file HomePage/AreaPage/NewsContextRail cũ.
- Bỏ public mobile bottom nav, community composer/ads/enhancements; nav/header/footer tinh gọn. Không xóa dữ liệu, không đổi backend, admin/auth giữ nguyên.
- **IN_PROGRESS, chưa merge/release.** CI chưa kiểm chứng. Account/notification/404/byline/comments/contact/CMS/banner/link audit, backend public APIs/search/home-feed, sitemap/HTTP và staging còn mở. Không phát hành trước gate NW01. Tiếp theo NW01A.2, NW01B/C.

### NW01A.2 — account/link boundary

- Gỡ route riêng tư trộn nhiều loại nội dung (my content, saved search, activity, bookmarks, reports) tạm thời trên branch; giữ login/profile/security/sessions/notifications và source/dữ liệu cũ. Phục hồi phần đọc tin cần thiết sau khi lọc loại nội dung phía server.
- Gỡ liên kết profile tác giả/comment, link cũ trang 404/news tip; notification chỉ mở route tin/gửi tin/thông báo; SEO khu vực đổi sang tin tức. Thêm test newsroomScope. Chưa xác minh CI; còn backend/API, dữ liệu thông báo, contact/static/banner, sitemap/HTTP, staging.
- PR #89 draft, không merge/deploy bán phần.

### NW01B.1 — direct API and public discovery

- Unmount public /community, /properties, /jobs, /drafts; gỡ public /users/:username. Source/controller/service và admin RBAC giữ nguyên.
- Search HTTP article-only, từ chối legacy type/price filters, facet legacy không query; autocomplete article-only, no-store. Giữ search service mặc định cho kiểm thử/nghiệp vụ nội bộ. /system/home-feed dùng article list, trả keys legacy rỗng; /system/pages allowlist. Không đổi DB.
- Đưa test newsroomScope vào CI; thêm unit/integration archive tests, chuyển E2E legacy assertions sang service nội bộ và thêm HTTP assertions 404/không lộ. Chưa xác minh CI commit này.
- Còn NW01B.2 shared content endpoints, account data/notification/worker, contact/leads, taxonomy/banner/static content/media audit; NW01C sitemap/HTTP/staging. PR #89 draft, không merge/deploy bán phần.

### NW01C.1 — news-only sitemap

- CI của NW01B.1 trên SHA `9380861b22dadd6a68fbbec3358eb2bb538b4b71` đã SUCCESS cả ba: [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47788362574), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47788362559), [Code Notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47788362671).
- Generator chỉ fetch articles và taxonomy, 7 static pages; legacy split sitemap giữ file rỗng để ghi đè URL đã deploy trước đây. Validator chặn archived/private/noncanonical routes ở cả combined và split, giữ strict news; test thêm trường hợp stale split. Chưa xác minh CI của commit mới.
- NW01 còn shared endpoint/worker/contact/CMS/banner/taxonomy/account audit và HTTP 404/410 thật trên staging; PR #89 draft, không merge/deploy bán phần.

### NW01B.2a — shared interactions và tin đã lưu

- CI đúng SHA `7ec8e3c` (sitemap C.1): [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47788777701), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47788777687), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47788777869) đều SUCCESS. User báo lỗi nhưng chưa có URL/log tái hiện; không suy diễn lỗi từ CI xanh.
- Route middleware xác thực target là article published/public/not deleted; comment phải thuộc bài hợp lệ. Gắn sau auth/validate vào comments, reactions, bookmarks, reports; giữ ownership/RBAC và admin/service cũ. Không xóa DB.
- Khôi phục /tai-khoan/da-luu bằng component chỉ bài viết; query join trước phân trang, chỉ projection tối thiểu và đúng user. Thêm E2E Mongo direct access khách/user, private/legacy comment/article, ownership, bookmark pagination và bảo tồn dữ liệu. Chưa có kết quả CI commit này.
- Còn NW01B.2b worker/saved searches/account mixed reads/notification/lead/banner/taxonomy/CMS links và NW01C.2 HTTP/staging. PR #89 draft.

### NW01B.2b — scheduler boundary + private saved-news cache

- Runtime scheduler chỉ publish scheduled article; dừng job expiry nhà đất/việc làm; alert nếu đã được bật hợp lệ chỉ claim all/article và chỉ match article. Không thay env, giữ các job/service legacy để phục hồi; test mode nội bộ giữ nghiệp vụ cũ. Bổ sung test filter và Mongo claim/publish.
- Tin đã lưu dùng request local + AbortController + key account ID, không cache danh sách công khai; HTTP private/no-store. Unmount /follows và /users/me/listings; không xóa hồ sơ hoặc bookmark cũ.
- CI B.2a SHA `0f6da3f`: frontend 47796164858 và notes 47796164934 PASS; application 47796164823 server/client/VPS helper PASS, Mongo còn chạy tại thời điểm commit. Chưa xác minh CI commit này.
- Còn saved-search API article-only, account mixed data/report/activity, notification payload/list/count, contact/leads/banner/taxonomy/static links, HTTP origin/staging. Chưa release PR #89.

### NW01B.2c — notification and account API isolation (08/12/2026)

- CI B.2b SHA `9d8325d` PASS: frontend 47796446190, application 47796446185, notes 47796446183. B.2a 47796164823/47796164858/47796164934 cũng PASS.
- Saved searches HTTP chỉ nhận/list/sửa/xóa all/article, quota giữ nguyên; worker chỉ match bài viết. Legacy service/model và dữ liệu giữ nguyên. My posts giới hạn article; suspend mixed activity/report listing, giữ privacy clear-search, báo cáo bài viết và admin.
- Notification HTTP join target thật (content/comment/report), trước pagination/count, không tin payload URL lịch sử; giữ system/account notice, bài của tác giả, kết quả report article, tương tác tin công khai. Read/delete/read-all scope tương tự, không sửa archive; private no-store, lọc preferences. Thêm Mongo E2E; chuyển các fixture HTTP alert sang bài viết, giữ test service legacy, index/dedupe/tenant/lease assertions. CI commit mới chưa xác minh.
- Còn contact/banner/taxonomy/HTML links và origin HTTP/staging. PR #89 draft, không deploy.

### NW01B.2d1 — public CMS and banners (08/12/2026)

- CI B.2c SHA ac7102a PASS: frontend 47876652968, application 47876653092, notes 47876653002. Public banner scope chỉ các slot newsroom, loại target legacy; metric bị chặn đối với banner archive. HTML public article/static page bỏ href legacy, giữ văn bản/nguồn ngoài, không ghi ngược DB; client lọc lại khi render. Unit/client tests added, CI commit này chưa xác minh.
- Còn B.2d2 taxonomy/contact, C.2 origin config/smoke, staging. PR #89 draft.

### NW01B.2d2 — public taxonomy and editorial contact (08/12/2026)

- Taxonomy public categories chỉ all/article; hierarchy active, bỏ community count; tag usage chỉ tính published public article. Giữ shared tag definitions/editor choices và admin taxonomy. Cache key mới. Form liên hệ chỉ partnership/advertising, xác thực source content và bỏ referral public. CRM/service legacy giữ nguyên.
- Thêm Mongo regression taxonomy/banner/CMS/contact, không thay dữ liệu production. CI B.2d1/B.2d2 pending khi ghi. Còn C.2 origin config/smoke và staging.

### NW01C.2 — origin HTTP and release gate (08/12/2026)

- CI B.2d1 SHA 93a3e3e PASS: frontend 47877255319, application 47877255327, notes 47877255306. B.2d2 CI đang chạy lúc ghi.
- Thêm Nginx server-context return 410 cho archive route và static slug ngoài allowlist, CI kiểm tra Nginx thật trong container riêng + unit test chống soft 404/sitemap split cũ. Origin smoke read-only cho staging, production sau approval. Gỡ canonical/OG/JSON-LD của trang archive, noindex, mặc định metadata chỉ tin; thêm lint cho file newsroom mới. Cập nhật hướng dẫn VPS và matrix.
- CODE_DONE khi commit được tạo, CI_PENDING. **BLOCKED STAGING**: không có SSH/vhost staging/URL staging trong phiên; chưa áp dụng include hoặc nghiệm thu browser/HTTP/CDN thật, chưa xác minh media asset URLs. Không merge/release PR #89 trước gate; không xóa source/data. NW02/NW03 tiếp sau staging acceptance.

### NW01C.3 — strict live sitemap gate and deploy preflight (08/12/2026)

- CI C.2 SHA d4e5ad0 PASS: frontend 47877897413, application 47877897639 (server/client/MongoDB/Safe VPS + real Nginx fixture), notes 47877897442. CI B.2d2 SHA d7d57a9 PASS 47877414213/47877414195/47877414258.
- Final hardening: reject private/noncanonical static URLs in live sitemap smoke, initial HTML/meta news-only, robots allows crawl of retired studio/dang-bai HTTP 410 and disallows private gui-tin. Manual deploy workflow preflight checks origin 404/410 before PM2 restart and full smoke at end; no auto-install/reload Nginx. No production deploy performed.
- CI final hardening pending when recorded. Staging/vhost/browser/media acceptance BLOCKED by missing staging environment/SSH access. Code changes committed in PR #89; do not merge before the staging gate. No schema/data deletion.

### NW02 — Editorial taxonomy and navigation (08/12/2026)

- NW01 final SHA 295294a CI PASS: [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47878252681), [application incl. Mongo/Nginx](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47878252863), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47878252690). PR #89 vẫn draft, staging blocked.
- Chủ dự án yêu cầu tiếp tục NW02/NW03; làm trước trên nhánh phụ thuộc `feat/dthl-nw02-03-editorial-home-20261208` từ NW01 SHA 295294a, không merge/release vượt gate. PR draft target main để CI chạy đầy đủ; sau NW01 staging/merge phải rebase/retarget và kiểm lại diff/CI.
- NW02 acceptance: chỉ category active article/all từ bootstrap, slug thật không đổi; nav desktop cuộn, rail mobile và drawer dùng chung taxonomy, giữ search/auth/notification/preferences, listing filter cùng thứ tự. Mapping đọc seedCategories/normalizeCategories (không chạy seed/migration), category chưa tồn tại không link. Test fixture/active state thêm. API production taxonomy chưa kiểm trực tiếp; UI runtime lấy dữ liệu thật. NW03 tiếp theo. CI mới chưa xác minh.

### NW03 — Editorial homepage (08/12/2026)

- PR #90 draft, branch phụ thuộc #89; NW02 commit b8008f4. NW03: replace transitional carousel with static lead (CMS isFeatured within latest 36, otherwise newest), two secondary cards, chronological list of 8 distinct additional articles, topic sections mapped from active taxonomy. No fake views/date/stock photography. Group requests use existing categories CSV support, batches of 3, independent latest/error, abort on unmount; wait until group requests settle to allocate deterministic global ID/slug deduplication. Empty category sections omitted; real links only. No home ad slots, marketplace, community or service promo. Dedicated scoped layout CSS, 16px same-tier mobile headline, 12px meta, labeled HomeMediaFallback for missing/broken media. Existing HomePage/source and carousel utilities/tests preserved. 
- Tests for taxonomy, selection, dedupe, invalid data, Vietnam date, sparse feed; CI new SHA pending. Header/home visual and real published data/browser acceptance remain blocked on staging. Do not merge PR #90 ahead of #89.

### NW02/NW03 — CI acceptance record (08/12/2026)

- NW02 b8008f4: [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47879417562), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47879417613), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47879417648) SUCCESS.
- NW03 code SHA 471a0a7692a9e83fce9b6ab80b2dc130cb2da037: [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47879750326), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47879750250) (client/server/MongoDB/VPS/Nginx all success), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47879750239) SUCCESS. CODE_DONE / CI_PASS. This evidence is for the code SHA, subsequent notes-only record does not change runtime.
- PR #90 draft, depends on PR #89. NW01 origin/staging acceptance still BLOCKED; no merge, no production deployment, no real browser screenshot/DB taxonomy validation. Next: stage NW01 and NW02/03, then NW04 article listing and NW05 article detail; keep new work on dependent branch without release if staging remains unavailable.

### NW04 — Unified editorial listing / area (08/12/2026)

- User yêu cầu 3 đợt/lần: NW04/05/06 branch `feat/dthl-nw04-06-reading-discovery-20261208` based on PR #90 notes SHA 7e7c6df (CI 47880012695/47880012698/47880019137 PASS). Dependency #89/#90 still draft, staging blocked; no deployment.
- NW04 acceptance: URL-based article filters/category/area/tag/date/sort/search/page, shared listing for area and news, real taxonomy, timezone +07 date range, clickable pagination and filter chips, canonical category/page and noindex filtered/unknown, abort/cache by query and remount results, labeled missing/broken media. Retain X-HUB consent events without values; no schema changes. Dedicated CSS; no route change. Test URL/SEO/date. CI pending. NW05/06 follow.

### NW05 — Reader, attribution and preview isolation (08/12/2026)

- PR #91 draft; NW04 SHA 32f7764. Rebuild article reading layout (headline, sapo, explicit source link/note/date, real byline/time, tags, responsive rich text/caption, comments/reaction/share). Preserve sanitized ArticleBody, inline-cover detection and preview permissions. No fake captions; only actual thumbnail or labeled fallback. Auth keyed remount/abort; preview noindex/no analytics/no comments/related; preview API private no-store and X-Robots-Tag. Public share canonical. Public article projection excludes internal Google Docs/draft connector fields, hydrate active tags; source URLs still archived-filtered. View increment timestamps:false; display update only from article/body timestamps, not counter updatedAt. E2E tests projection/view count and client source/dedup/date. Removed obsolete route-level CSS imports (files preserved). CI pending, NW06 will complete rail and related API scope.

### NW06A — Public discovery backend (08/12/2026)

- NW04 SHA 32f7764 CI PASS (frontend 47882159845, app 47882159438, notes 47882159445). NW05 SHA f234c4b CI PASS (frontend 47882567971, app 47882568284, notes 47882568242). PR #91 draft depends #89/#90.
- Popular lists count only positive recorded views; related queries are bounded, ranked by actual taxonomy/title overlap, exclude self/duplicates and nonpublic records; no unrelated fallback. Unknown tag returns empty; exclude inactive/deleted media. Unit/Mongo fixtures. NW06B UI/dedup/cache pending; CI new SHA pending. No production deploy.

### NW06B — Shared discovery UI and bounded cache (08/12/2026)

- PR #91 draft; backend NW06A SHA 2db7da2. Popular/latest rail uses article ID+slug exclusion across listing/detail/related and home; popular is cumulative positive recorded viewCount, not unique readers or trending. No fabricated metrics. Home popular only when distinct real items exist. Responsive shared cards, topic/area links, retry. API public list cache max 80 entries / 15s, expired rows removed; requests abort on scope change, refresh on content-changed; preview/detail not cached. Client regression tests and CI lint coverage. CI pending for new SHA.
- Acceptance remains staging browser/auth/CMS/API/SEO, NW01 origin gate and dependent #89/#90 before #91. No migration or deploy. Next NW07–09 after exact CI and current source review.

### NW07A — Editorial project scope (08/12/2026)

- User yêu cầu làm 3 đợt NW07/08/09. Base PR #91 SHA 9cedc9d CI PASS: frontend 47883346540, application 47883346543 (server/client/Mongo/Nginx), notes 47883346527. #89/#90/#91 chưa merge; staging blocked. Branch `feat/dthl-nw07-09-editorial-profiles-cms-20261208`.
- NW07 acceptance: topic groups use active tags/public articles, no inferred project match; project profiles opt-in via explicit editorialTagId + dedicated editorialSummary + isPublic. New read-only /api/v1/editorial-projects safe allowlist only; no raw tracker risks/progress/metadata or automatic publication. Existing /projects API untouched for compatibility; admin permission MANAGE_SYSTEM preserved, validate and audit profile changes. No migration required, existing records dormant by default. E2E public/private/legacy/deactivated tag. UI and CI pending. NW08/NW09 continue in same dependent branch.

### NW07B — Editorial profiles UI (08/12/2026)

- PR #92 draft, backend 1a71021. Public /ho-so-du-an and /ho-so-du-an/:slug show only approved explicit editorial summaries and tagged published articles as chronology (real dates, links); new route noindex pending NW11 and not added to sitemap. Topic link rail uses article-only counts; /tin-tuc?tag= existing canonical policy, title uses tag. Project Workspace has opt-in topic and separate public summary; preserve manage_system and source tracker; legacy /projects response does not expose new editorial fields. Origin kept-path smoke updated. CI pending; no real profile auto-created, admin must curate existing records. No deployment.

### NW08 — Editorial media and longform (08/12/2026)

- NW07 PR #92 dependent branch. Added optional article.presentation metadata (standard/longform/photo/video), separate from Docs and articleType; no migration. New photo/video format requires editorial credit + explicit rights attestation; safe canonical HTTPS YouTube/Vimeo outbound link only, no iframe/autoplay/fetch/download/third-party cookies from embedded player. Existing photo/inline images unchanged; no claim that historic media rights have been verified. Longform TOC from sanitized H2/H3, photo figure layout, labeled broken inline image fallback, original captions and lazy loading retained. CMS metadata editor/quality report and public API safe projection. Tests server + client. Native video upload/player and media-rights inventory remain follow-up; no production deployment. CI pending.

### NW09A — Editorial desk and workflow guards (08/12/2026)

- NW07 exact UI SHA 0c02797 all CI PASS: frontend 47965718543, app 47965718788, notes 47965718578. NW08 CI in progress at time of writing. PR #92 draft.
- Added permission-protected read-only newsroom overview: DB aggregate counts per article state, due/upcoming schedule, public featured count, scheduler config (not runtime health). Retained CMS/Google Docs and current permissions, no new role grants. State gates include review/return/reject, published/scheduled visibility/status and pin changes require publisher; schedule must be future before controller writes. Audit metadata/content updates without body/secret. Worker claims due item atomically, rechecks scheduledAt, caps 100/run, no legacy publication; notification only on actual transition. Unit and Mongo tests, no production flags toggled. UI pending. Quality report advisory (no new global publication block).

### NW09B — Newsroom desk UI (08/12/2026)

- NW08 SHA 3e5e15f CI PASS (frontend 47965959411, application 47965959449, notes 47965959421). NW09A SHA e3e3791 CI pending when recorded. PR #92 draft.
- CMS article list now Bàn biên tập: actual status counts clickable, upcoming schedule, overdue count, pinned count and configured scheduler warning; filters include needs_revision/rejected, reload after mutation/focus, guard stale requests. Workspace honors existing permissions for metadata/review/publish/sync; explicit Vietnam UTC+07 scheduling, guards past dates, does not resend unchanged status, prevents publish/sync with unsaved metadata. Source note explicitly public; keep Google Docs/quality report/revision history and old publication permission. No global quality blocking or auto-deploy. New client tests and lint coverage. Native video upload and rights review for old media still open; CI and staging pending. Next NW10–12: source/correction, SEO/discovery, dormant cleanup.

### NW07–09 — verified CI record (08/12/2026)

- NW07 backend 1a71021 CI PASS 47965582334/47965582331/47965582389; full UI SHA 0c02797 PASS [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47965718543), [app](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47965718788), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47965718578).
- NW08 SHA 3e5e15f CI PASS 47965959411/47965959449/47965959421; NW09A e3e3791 CI PASS 47966294759/47966294686/47966294675. Final combined code SHA `fa426c4d3b55fedc1d3510f970be78d13bedb88d`: [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47966515334), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47966515318) (server/client/MongoDB/VPS/Nginx), [notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47966515441) all SUCCESS. Subsequent record is docs only.
- NW07–09 CODE_DONE / CI_PASS for implemented V1 scope. PR #92 remains draft on #91/#90/#89; no merge or VPS deployment, no real-browser/staging/data-rights acceptance. No auto-created editorial profiles; opt-in curation required. NW08 video outbound only; no native upload/player, historic media rights unverified. CMS quality checks remain advisory; workflow metadata/content audit is not comprehensive Google Docs audit. Next NW10–12 on dependent branch after reading current source. NW13 is integrated browser/API/SEO/infra release acceptance; do not bypass earlier staging gate.

### NW10 — Source evidence and corrections (08/12/2026)

- NW10–13 branch `feat/dthl-nw10-13-release-candidate-20261208` based on PR #92 docs SHA 248101b (code fa426c4 green); main unchanged. NW10 separate append-only editorial record collection; editor submits source evidence/correction (correction requires public published article); publisher/system approves/rejects atomically; only approved public records projected without actor IDs. No changes to old source fields or Docs sync; record itself holds actor/timestamp decision. CMS and public article UI; safe URL validation; Mongo regression. No automatic claim that sources verified; staff review required, original article must be corrected separately. CI pending. NW11 SEO, NW12 legacy admin/links, NW13 local CI and release gates next. No deployment or migration/destructive action.

### NW11 — SEO and discovery (08/12/2026)

- PR #93 draft. Article sitemap mode projects only public articles and derives lastmod from article/body/approved correction records, not view updates; stable ID pagination, fail on invalid/incomplete feed; real active areas on live fetch (core fixtures only offline). Split/combined counts, duplicates, allowed paths and optional Google News file verified; atomic refresh includes new file. Google News generation OFF by default, enable SITEMAP_ENABLE_GOOGLE_NEWS=true only after owner/legal/source review; 48h recent published non-sponsored articles, max 1000, vi language; no submission or guaranteed indexing. Reference https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap . Profile routes indexable only if real nonempty content; discovery via internal links, not added to main sitemap until profile data audit. Noindex routes suppress page JSON-LD; remove static homepage canonical; update dates include approved records; SEO Center links. SPA needs browser render/origin acceptance (no SSR added). Tests pending.

### NW12A — Dormant API and origin scope (08/12/2026)

- NW10 ac5a4cd CI PASS 47967540785/47967540689/47967540690; NW11 0a3f3df CI PASS 47967885602/47967885656/47967885706. #93 draft. Generic moderation API article-only/current status, remove legacy writes, leave pre-existing permission-gated list/detail reads for historical data; keep reports/comments/users/CRM/ads/admin project tracker. Retire raw public /projects API in favor of /editorial-projects opt-in projection; compatibility: external consumers of old /projects must migrate; no external integration verified. Legacy admin URLs join 410 policy and frontend/backend link checks. No deleted data or role changes. UI follow-up and CI pending; no release.

### NW12B — Newsroom navigation and moderation UI (08/12/2026)

- Removed old admin page routes/lazy imports/nav; article-only moderation UI copied from old queue (old file retained), review defaults to approval without immediate publication; requires loaded detail. Dashboard queue article-only; CRM/ads and historic reports retained. Footer links curated profile/verified category; HTTPS allowlist social links; ad slots limited to reading routes and account main landmark corrected. #93 draft; CI pending; no deployment. Source and stored records kept.

## 0. 2026-11-30 — UI01–UI03: Urban Portal

**Mốc đối chiếu trước thay đổi:** `912477abf86cba47970ef7da15ed7c967c055e19`. Branch `feat/dthl-ui01-03-urban-portal-20261130`.
- UI01: bổ sung token spacing/gutter/control/focus, giảm lớp CSS header/footer ở phạm vi đã chuyển đổi; chưa xóa CSS legacy toàn site.
- UI02: điều hướng render trực tiếp, bỏ portal/idle delay và menu trùng; desktop/mobile dùng cùng danh mục, giữ search/auth/notification/settings; footer responsive mới giữ liên hệ, pháp lý và X-HUB consent.
- UI03: intro, tiêu điểm, hệ sinh thái HOLA Maps/Kiến trúc/dịch vụ; giữ homeFeed/cache/hero/error state; sửa link lọc BĐS và alias quy hoạch, giữ query/hash khi redirect.
- **CODE_MERGED / CI_PASS**: PR #85 merge `c1057f0`; CI PR đúng SHA `cb8a64d` [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/46581089353), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/46581089105), [Code Notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/46581089133) đều success. Chưa nghiệm thu browser/staging/VPS. Không thay BE, database, feature flag hoặc tự deploy.
- Nghiệm thu tiếp: lint/build + test portalNavigation; kiểm tra 360/390/768/1024/1440px, header khi scroll, keyboard, đăng nhập/thông báo, footer consent, link ngoài, dữ liệu trang chủ rỗng/lỗi.

### 2026-12-01 — DTHL-UI03-FIX: chữ và ảnh Home mobile
- Phản hồi từ ảnh mobile: chữ hero quá lớn so với card, ảnh thiếu tạo khung trống. Dùng chung 16px / line-height 1.4 / weight 700 cho title và heading trên mobile, metadata 12px, bỏ uppercase tự động. Card tiêu điểm tỷ lệ 16:9, padding nội dung.
- HomeMediaFallback minh họa chuyên mục từ dữ liệu thật, dùng cho hero, side/spotlight, BĐS và ảnh cộng đồng lỗi; không dùng ảnh công trình không liên quan. ContentImage giữ retry ảnh gốc trước fallback.
- PR #86 đã merge `d665ac2`, CI PR đúng SHA `6d1a664` thành công: [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/46604337210), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/46604337272), [Code Notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/46604337317). Người dùng gửi ảnh mobile thực tế cho thấy typography và fallback xuất hiện; chưa có nghiệm thu đầy đủ.
- Nghiệm thu: 320/360/390/760px; không ảnh, ObjectId, CDN lỗi, title dài; kiểm tra tiêu đề đồng cỡ, không khung trắng, không ảnh giả; giữ card clickable.

### 2026-12-07 — DTHL-UI03-COMPACT: bỏ hai khối trên trang chủ
- Theo ảnh và yêu cầu chủ dự án, bỏ khối giới thiệu đầu trang (gồm nút HOLA Maps) và lưới Khám phá hệ sinh thái 6 thẻ trên mọi breakpoint. Bỏ JSX và CSS riêng, không dùng display:none để che.
- Giữ tiêu điểm hôm nay, tiêu điểm phát triển đô thị, việc làm, cộng đồng, BĐS, CTA cuối trang, header/footer và các đường dẫn chức năng. Giữ typography 16px mobile và fallback ảnh của PR #86.
- Branch `fix/dthl-ui03-simplify-home-20261207`; CI của bản mới chưa xác nhận tại thời điểm ghi. Nghiệm thu trực quan mobile/desktop sau build; không thay API, dữ liệu hay tự deploy.

## 1. Bằng chứng có thể kiểm tra

| Hạng mục | Tình trạng đã xác minh | Tham chiếu |
| --- | --- | --- |
| PR #80 — deployment chạy thủ công | **MERGED** vào `main` | [PR #80](https://github.com/hoanglamvu04/dothihoalac/pull/80) |
| PR #78 — tìm kiếm P0/P1, saved searches, alerts | **MERGED** vào `main` | [PR #78](https://github.com/hoanglamvu04/dothihoalac/pull/78) |
| PR #79 — Search V2, Data Trust V2, dashboard | **MERGED** vào `main` | [PR #79](https://github.com/hoanglamvu04/dothihoalac/pull/79) |
| PR #77 — WA-002/WA-005 consent-gated analytics | **MERGED**, giữ mặc định OFF | [PR #77](https://github.com/hoanglamvu04/dothihoalac/pull/77) |
| CI ứng dụng trên `main` sau cả 4 PR | **SUCCESS** (server/client/MongoDB E2E) | [Run 45451224478](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45451224478) |
| CI frontend trên `main` | **SUCCESS** | [Run 45451223715](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45451223715) |
| Triển khai VPS từ commit trên | **CHƯA thực hiện trong các lượt merge**; cần kiểm tra riêng trạng thái môi trường thực | [Deploy workflow](https://github.com/hoanglamvu04/dothihoalac/actions/workflows/deploy-api.yml) |
| DTHL-DOC01 — Code Notes Gate & tài liệu bàn giao | **CI_PASS**: 7/7 test, kiểm tra đủ STATUS + CHANGELOG | [Run 45533204875](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45533204875) |
| DTHL-DOC01 — ứng dụng không bị ảnh hưởng | **CI_PASS** trên mốc `fdc41b4`: backend 90 PASS/1 SKIP; frontend 31 PASS; Mongo E2E 18 PASS | [Run 45533204899](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45533204899) |
| DTHL-F08 — Bộ lọc chủ động + VPS helper | **MERGED / CI_PASS**, chưa staging/VPS. 41 frontend, 94 backend (1 skip), 20 Mongo E2E, 3 helper tests PASS | [PR #83](https://github.com/hoanglamvu04/dothihoalac/pull/83), [main CI 45572808174](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808174) |

## 2. Thành phần đã có code trong main

- **Nền tảng:** CMS/CRM/đăng nhập/role hiện hành (không tự nhận đã kiểm thử production trong đợt nâng cấp này).
- **Search & Discovery:** tiếng Việt không dấu/có dấu, alias, tìm theo khu vực, autocomplete, lỗi gõ phạm vi từ điển, bộ lọc giá/diện tích/thời gian, xếp hạng theo quy tắc, tìm kiếm đã lưu.
- **Notifications:** inbox, ưu tiên quyền riêng tư, saved-search alerts có dedupe và database lease. Đợt F01 bổ sung phân lượt công bằng theo thời điểm nhận quét; cần 2 index unique và 1 index xếp lịch trên DB thực trước khi bật worker.
- **Data Trust & Recommendations:** cảnh báo gần trùng dạng heuristic, phân biệt căn khác mã, điểm đủ thông tin (không phải xác minh pháp lý), bài viết/BĐS liên quan theo các quy tắc có sẵn.
- **Operations:** dashboard chất lượng dữ liệu theo quyền quản trị, giới hạn API, SEO/trang khu vực sẵn có.
- **X-HUB:** code WA-002/WA-005 dùng consent/feature flags; chưa có nghiệm thu nguồn X-HUB thực tế để kích hoạt.

## 3. Cổng phát hành và cấu hình

- `.github/workflows/deploy-api.yml`: chỉ `workflow_dispatch` với xác nhận `DEPLOY_DTHL`; **push `main` không tự deploy full-stack**.
- Mặc định ở `server/.env.example`: `SAVED_SEARCH_ALERTS_ENABLED=false`, `XHUB_WEB_ANALYTICS_ENABLED=false`, `XHUB_ANALYTICS_PULL_ENABLED=false`.
- **Không suy ra giá trị .env đang chạy trên VPS** từ file .env.example. Cần kiểm tra nguồn cài đặt thật trước thao tác production.
- Các workflow lịch/monitor/backup của repo vẫn có thể hoạt động độc lập với deploy full-stack.

## 4. BLOCKERS cần giải quyết

| ID | Vấn đề | Hậu quả / việc cần |
| --- | --- | --- |
| DTHL-R01 | Chưa có bằng chứng backup/restore và preflight MongoDB staging thật | Không bật alerts/migration nếu index/dữ liệu trùng chưa được xác nhận |
| DTHL-R02 | Chưa chạy smoke/E2E trên VPS staging với tài khoản A/B, quyền Admin, mobile | CI pass không chứng minh môi trường thực pass |
| DTHL-R03 | Chưa load test/EXPLAIN query tại staging và kiểm tra rollback | Có rủi ro latency/index, chưa đủ release gate |
| DTHL-R04 | X-HUB chưa nghiệm thu org/workspace/source, consent, secrets/issuer/host | Không bật WA-002/WA-005 |
| DTHL-R05 | Chưa kiểm tra SEO/crawler và hành vi sau triển khai trên public domain | Chưa khẳng định performance/SEO production đạt |

## 5. Mục đang thực hiện và bước tiếp theo

**DTHL-DOC01** — Thiết lập thư mục `luu-y-code/`, `AGENTS.md`, CI Code Notes Gate để tất cả ChatGPT tiếp tục dùng và cập nhật cùng code. Trạng thái: **CI_PASS** (đã xác minh run `45533204875` + `45533204899` trên SHA `fdc41b4`). Mọi PR đổi code cần cập nhật STATUS + CHANGELOG; chủ repo vẫn cần đặt check thành **required** trong Branch Rulesets để chặn merge khi có vi phạm.

**F01 — CODE_MERGED / CI_PASS:** [PR #81](https://github.com/hoanglamvu04/dothihoalac/pull/81) đã merge vào `main` tại `cf0d4d58154701401e50936e8df6d721a2728dc1`; [CI PR 45535284175](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535284175) backend 94 PASS/1 SKIP, frontend 31 PASS, Mongo E2E 20 PASS. Chưa nghiệm thu staging hoặc deploy.

**F07 — CODE_MERGED / CI_PASS:** [PR #82](https://github.com/hoanglamvu04/dothihoalac/pull/82) merge SHA `1718426fd7155cec3a7852343aeb92c4bcf4fd0b`. Đã sửa bộ lọc `days`, loại/giao dịch BĐS, giá/diện tích được gửi tới API, refetch khi URL đổi; bổ sung a11y keyboard/aria-live. [CI PR 45535697220](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535697220) backend 94 PASS/1 SKIP, frontend 35 PASS, Mongo 20 PASS. **Chưa thử staging hoặc deploy VPS**.

**Cổng phát hành mới:** cần 3 index MongoDB tồn tại vật lý trước khi bật worker (2 unique cũ + `saved_search_fair_scan_order`). Công cụ audit chỉ đọc sẽ FAIL nếu thiếu index mới. Không tự tạo/repair index production.

**F08 / OPS01 — ĐÃ MERGE / CI_PASS:** [PR #83](https://github.com/hoanglamvu04/dothihoalac/pull/83) có chip bộ lọc/xóa từng phần và toàn bộ, validation khoảng giá/diện tích trước API, script `scripts/vps-update.sh` để pull fast-forward/PM2 health/read-only preflight. **Không có chế độ deploy**. Lệnh VPS: [VPS_COMMANDS.md](VPS_COMMANDS.md). [CI ứng dụng main 45572808174](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808174) PASS 4/4 jobs, [frontend 45572808311](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808311) PASS, [Code Notes Gate 45572808211](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808211) PASS. **Không SSH vào VPS, không khởi động lại PM2, chưa nghiệm thu staging**.

**Ưu tiên sau đó:** DTHL-R01 backup/index preflight Mongo staging → DTHL-R02 smoke auth, tìm kiếm, mobile, RBAC → DTHL-R03 đo tải → DTHL-R04 nghiệm thu X-HUB → DTHL-R05 SEO → DTHL-F09/F10 E2E mobile/staging. Chi tiết và tiêu chí nghiệm thu xem [ROADMAP.md](ROADMAP.md).

**Nguyên tắc:** sau mỗi lượt code, người thực hiện **thay thế mốc SHA và thông tin đã kiểm chứng**, không ghi “đã xong” cho công việc đang chờ access hoặc approval.
