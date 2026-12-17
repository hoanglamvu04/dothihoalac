# CHANGELOG — Nhật ký code, test và bàn giao

## 2026-12-17 — DTHL-NW-M03 mobile sticky header

- Force visible, non-compact phone header regardless of saved mode; remove phone drawer header settings. Add browser regression. CI pending; VPS not deployed.

## 2026-12-15 — DTHL-OPS04 SentinelX / HOT operating policy

- Owner approved SentinelX-first routine HOT workflow for DTHL, no blanket wait for full CI; retain checks, build, scope, rollback and high-risk gates. Document current runbook, priority, separate least-privilege DTHL wrapper contract, exact reporting and SSH fallback.
- Read-only SentinelX probe: online xhub-vps, local API/home/public articles HTTP 200; root-owned checkout and dubious ownership, no dthl-agent executable/authorized deploy action. DEPLOY_BLOCKED until dedicated admin-approved wrapper is provisioned and validated. No OS permissions, scripts, code runtime, database, services or website changed. Docs-only; new application suites NOT_RUN. M02 main docs push application and notes CI both PASS (49258295198/49258295200).

## 2026-12-14 — M02 browser CI corrections

- **Verified and merged:** exact code head `a36bbddce26a7636ddc5eb4ed883c32d5e81a130` passed [frontend 49257511423](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49257511423), [application 49257511413](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49257511413) and [Code Notes 49257511531](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49257511531). Client: 77/77 unit tests, 13/13 browser entries including parent (six Chromium widths and WebKit phone; zero failed/skipped). All application jobs PASS. [PR #113](https://github.com/hoanglamvu04/dothihoalac/pull/113) merged main `1ade22ea1bc2f9c72a4d142b1e078589c99146fe`. This follow-up only records evidence/status; main push CI and VPS/device acceptance are separate, not claimed here.
- PR #113 head `f199d5c`: frontend and Code Notes PASS, application [49009241293](https://github.com/hoanglamvu04/dothihoalac/actions/runs/49009241293) FAIL only in browser checks (four subtests); server, MongoDB and VPS-helper jobs PASS. Update the stale desktop font expectations for the approved M02 scale, preserve tablet/mobile typography, restore 16px commune-divider spacing without relaxing its test.
- Fix legacy per-page/light-theme CSS taking priority over account cards and buttons: scoped 10px card corners, no shadow, 44px minimum action targets at every width, matching 44px mobile header tracks. Retain five-subpage checks, add rendered action-height checks and route/width diagnostics. Local production build with isolated static sitemap, browser-test syntax and diff checks PASS. Local browser runtime unavailable (missing Chromium binary; pinned download HTTP 403), so full browser verification remains with replacement CI. No API, DB, dependency or VPS change.

## 2026-12-13 — M02 desktop editorial and account subpages

- Three-column desktop lead/secondary/latest, two-column local feeds when space permits, real popular sidebar, compact desktop topic/listing grid. Maintain mobile feed order and current data/logic. Add shared account sidebar/icons, consistent cards/form controls and styled saved articles, retain all five protected subpages/actions. Browser regression coverage, CI pending, no backend/DB change or deployment.

## 2026-12-12 — M01.24 smart article search V1

- Vietnamese accent-insensitive multi-term matching, bounded aliases, UTC+7 date intent and optional relevance ranking before pagination. Retain public restrictions and selected filters. Add relevance tab, visible empty recovery and explicit global search link. Unit/Mongo/browser tests; PR #112 CI 3/3 PASS, merged main 42d0831. No DB migration or production deployment.

## 2026-12-12 — M01.23 article actions and account overview

- Unify five article action buttons, preserve separate compact rows on phones. Build styled newsroom account overview with real profile/avatar and grouped existing destinations; fix three-slot mobile dock. Add browser regression tests, CI pending, no backend/DB changes or production deployment.

## 2026-12-12 — M01.22 square article photos and horizontal reactions

- Public reader photo corners 0px, no crop or size change. Like/Dislike icons and labels aligned on one row; separate buttons with 44px minimum touch height. Add Chromium and WebKit geometry regressions. Frontend only; CI pending, no VPS deployment.

## 2026-12-11 — M01.21 compact drawer groups

- Collapse news and commune groups to six and four visible links respectively, expand independently, retain active route and all available links, add browser coverage. CI pending; no backend/DB change or deployment.

## 2026-12-11 — M01.20 balanced article block spacing

- Preserve 1.5 line-height, balance paragraph/list margins at 6px and heading/figure margins at 8px, image-caption gap 6px. Check actual adjacent block geometry in existing browser fixture. No content change or backend deployment; CI pending.

## 2026-12-11 — M01.19 reader line spacing 1.5

- Compact public article typography: line height 1.5, paragraph and heading margins, figure/caption spacing and empty Docs paragraphs. Browser regression for imported inline spacing; no backend or stored content changes. CI pending.

## 2026-12-11 — M01.18 PA3 and quick JSON metadata

- Drawer icons, typography, group separators and search polish; add metadata JSON parser, apply/save-and-publish via existing authorized Docs workflow, commune assignment guidance and regression tests. No database migration. PR #111 CI 3/3 PASS, merged main e050255; VPS not deployed.

## 2026-12-11 — M01.17 four rows per commune page

- Increase shared commune column size from 2 to 4. Preserve rolling five-column buffer (20 initial, 4 per additional column), real articles and existing navigation. Extend unit/browser tests for four rows, all dividers and deduplicated pagination. CI pending; no VPS deployment.

## 2026-12-11 — M01.16 News Feed V4

- Mobile lead + compact thumbnail-left feed, commune/topic sections retained, listing lead and compact rows; group drawer using active taxonomy, preserve search and account actions, original PA3 masthead and scroll rail.
- Update browser regressions and product/roadmap notes. CI pending; no production deployment.

## 2026-12-09 — M01.15 remove remaining mobile rail divider

- Remove the legacy masthead bottom divider and reset borders/radii/shadow on both mobile category wrapper and inner nav. Retain the green selection indicator, accessible focus outlines, sizes, margins and scrolling.
- Extend computed-style regression to all relevant layers. M01.14 main bca4fae CI 3/3 PASS (48264656775, 48264656735, 48264656915). Live CSS/deployment not verified; new CI pending.


## 2026-12-09 — M01.14 borderless mobile category rail

- Remove the outer rounded frame of the PA3 mobile category rail as requested. Preserve margins, links, text, home icon, green active underline and scroll. Update browser assertions without dropping existing navigation checks.
- M01.13 main 25c70e4 CI 3/3 PASS; M01.14 CI pending, no VPS deployment.


## 2026-12-09 — M01.13 PA3 mobile category rail

- Implement the approved PA3 reference on the mobile category rail only: original home icon, one thin rounded outer border, unboxed 14px/500 sans-serif links, one 26x2px green active indicator, suppress older palette fill/red shadow. Keep real category routes, horizontal scroll, 44px targets and other header/content unchanged.
- Add computed style regression in Chromium/WebKit; previous M01.12 main 6f9b131 CI 3/3 PASS. New CI pending, no VPS deployment.


## 2026-12-09 — M01.12 latest metadata

- Mobile latest panel: move date/time below full-width headline, 12px muted text, 4px gap and 10px row padding. Keep three items, 18px/600 title clamp, existing section background, separators, desktop visual order and all lower feeds.
- Browser regression asserts full-width title and metadata below. M01.11 main ca1a446 CI 3/3 PASS; new CI pending. No VPS deployment.


## 2026-12-09 — M01.11 minimal home rhythm

- Mobile home: text-only when thumbnail absent/failed; quiet 3-story latest panel with full date/time, 18px/600 headlines; shared red section markers. Preserve real images, lead+two secondary, carousel behavior, all routes/data. Desktop home also shows three latest stories; full news listing unchanged.
- Address M01.10 WebKit portrait fixture timeout (main 4ebcbc5 run 48254086911) with dedicated SVG fixture; retain regression coverage, add layout and allocation checks. New CI pending; not deployed.


## 2026-12-09 — M01.10 compact mobile home opening

- Restore a small Tiêu điểm heading, show lead image 16:9 without cropping, two-line lead excerpt; compact secondary rows with right thumbnails and title/meta only. Keep 18px shared title typography, two-line clamp and all existing lower cards, desktop/header/dock, routing and data.
- Update geometry expectations (not font parity); verify portrait contain in WebKit and broken-image fallback in Chromium. M01.9 PR #104 CI 3/3 PASS confirmed. M01.10 CI pending, no VPS deployment.


## 2026-12-09 — M01.9 story dividers

- Commune carousel uses one full-width 1px rule between adjacent item wrappers, no duplicate/trailing article borders, 16px before/after. Existing mobile home story rules use the same subtle stronger brand border. No layout redesign, API/DB or VPS deployment.
- Add computed-style and geometry acceptance for mobile/desktop Chromium and WebKit; preserve rolling buffer tests. M01.8 main 36af58c CI 3/3 PASS; M01.9 #104 merged main d7ed7a3 with 2/3 workflows PASS at merge, application pending. Owner authorizes immediate main integration for small presentation-only changes without disabling CI; substantive changes retain full gates. Recorded in HANDOFF.


## 2026-12-09 — M01.8 prioritize commune feeds on home

- Move entire nine-commune block directly after featured/latest, before topical news; preserve existing cards, ordering and lazy rolling pagination. Add browser section-order assertions; no backend/database or CSS changes.
- M01.7 main 59b335b verified 3/3 push CI PASS. M01.8 CI pending, VPS not deployed.


## 2026-12-09 — M01.7 backend commune catalog and CMS

- M01.5/M01.6 #101 CI 3/3 PASS, merged main 858f832.
- Add fixed nine-commune plan, safe insert-only sync with slug uniqueness gate, protected admin endpoints, explicit confirmation, per-create audit, CMS status grid and read-only/apply CLI. Preserve old area identities and article associations; no demo data or startup writes. Fresh seed fills catalog without overwriting legacy area records.
- Article area selector prioritizes nine communes in a separate optgroup; guard cross-key/ambiguous active matches in both planner and home feed. Add planner tests, isolated Mongo RBAC/idempotence/public taxonomy/article filtering acceptance and frontend collision tests. CI pending, not deployed.


## 2026-12-08 — M01.6 commune feeds and rolling prefetch

- Nine real-taxonomy commune sections use existing StoryCard, 2 rows / 1 visible column, swipe/arrow pager and area link. Initial fetch 10, rolling 2 per additional column; lazy viewport activation after homepage feeds settle, snapshot filter, dedupe, stop at total, errors/retry. Keep existing homepage sections and article-only public API.
- M01.5 previous CI Chromium passed, WebKit rounded actual 24px line vs 24.84 computed; compare against measured single-line height while keeping clamp/overflow assertions. Combined PR #101 new CI pending; no production deployment.


## 2026-12-08 — M01.5 two-line news card headline

- Shared title link uses native two-line clamp and ellipsis on mobile and desktop, including latest and reading rails. Short titles stay one line. Full original title remains in the DOM, article detail, CMS and SEO.
- Extend Chromium/WebKit regression to exercise long/short text and check rendered line height. M01.4 main 90db69a verified 3/3 PASS; M01.5 CI pending. No VPS deployment.


## 2026-12-08 — M01.4 WebKit CSSOM compatibility

- PR #100 first application run 48020966137: Chromium all six widths PASS, WebKit CSSOM prefixed getter empty. Read standard and prefixed aliases; retain computed typography equality and mandatory measured glyph width/height parity, allow only <0.5px subpixel rounding. Add failure screenshot and metric log. New CI pending; no runtime change or deployment.

## 2026-12-08 — M01.4 identical headline markup and WebKit phone check

- Home lead/lower cards now share h3 and full-width link; stable accessible home h1. Explicit shared mobile font and text-size-adjust rule, no lead-only override or title case rewrite.
- Chromium six-width coverage retained; WebKit iPhone 13 profile compares same-text glyph metrics and computed typography. CI pending; actual iPhone still needs owner acceptance.
- OPS03 #99 CI 3/3 PASS and merged main 08c94e5. No VPS deployment performed.


## 2026-12-08 — DTHL-OPS03 prevent recurring dirty sitemap on VPS

- Frontend deploy stages generated sitemap outside client/public, validates and copies into next dist before publishing, cleans temp files on success/failure; preserve source and safe pull guard.
- Extend existing sitemap test suite to exercise deploy with stale public sitemap and a failed build, using real generator/validator and isolated mock npm/curl. CI pending. No VPS deployment or data change.


## 2026-12-08 — M01.3 merged and main integration convention

- PR #98 `cd83d4a` passed all three workflows, merged main `c8b11a3`. Main push checks triggered, no VPS deployment.
- Owner directs automatic integration of completed DTHL fixes into main after verification, without a separate merge request. Recorded in HANDOFF; no runtime change in this documentation follow-up.


## 2026-12-08 — M01.3 shared headline class

- Main fcf5428 verified 3/3 push CI PASS. Owner requests identical classes, not just matching font size.
- Apply `newsroom-card-title` / `newsroom-card-title__link` to all large home and listing cards; a single mobile class-based typography rule, remove old lead-only 20px override. Retain semantic headings, original title text and desktop hierarchy.
- Strengthen existing browser regression for shared classes, font family, size, weight, line height, letter spacing and text transform. CI pending; no VPS deployment or database change.


## 2026-12-08 — M01.2 uniform mobile headline scale

- PR #95 merged main cc46a7d, push CI 3/3 PASS. Owner reports oversized first headline on mobile.
- Replace explicit 20px featured headline with shared 18px/700/1.38 mobile card typography; anchor inherits. Preserve full source title, 15px sapo, 12px metadata, large square-corner imagery, desktop and CMS/API/DB.
- Extend existing six-viewport browser acceptance with computed headline typography. CI pending; no deploy.


## 2026-12-08 — M01.1 compact mobile listing

- M01 #94 merged main 8215db2, push CI 3/3 PASS. User screenshot reports duplicate category navigation and excessive search/filter chrome.
- Phone listing uses shared header taxonomy, one title/sort row and collapsible search/filters. Header magnifier opens the form. Hide context-only chips, retain actual advanced filter chips and preserve current category when clearing. Compact empty state with all-news link. Desktop, URL/SEO, API/DB/CMS unchanged.
- Extend browser tests; CI pending; no deploy.


## 2026-12-08 — DTHL-NW-M01 mobile-first editorial refresh

- Base main 75b7bfc (merged #93, push CI all PASS). Owner approved square large article cards, explicitly only borrowing card composition from reference; build own mobile header/dock and preserve DTHL identity.
- Phone home/list: 3:2 full-width photos, title/category/date/sapo, no rounded corners, shadow or service banner. Header uses existing logo asset, real taxonomy, search; fixed four-item dock with media only if real category exists, otherwise project profiles. Shared drawer focus restore to actual opener; existing auth/account/editor/desktop behavior preserved.
- Browser smoke adds geometry, active state, dock link validation and open/close tests, retains previous assertions. CI pending; no production deployment or database changes.


## 2026-12-08 — NW13 integrated CI verified, Newsroom V1 code complete

- Runtime candidate `2718654115ca1b542c8e6578de3cf808c2d3feee`: [Code Notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106275), [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106290), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106160) all PASS. Application jobs 4/4 PASS: frontend unit 70/70; backend 106 PASS, 1 SKIP; MongoDB E2E 31/31 and read-only audit/preflight PASS; VPS helper 7/7 and disposable Nginx archive PASS; [Chromium](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106160/job/147157135650) all six widths PASS (7/7 Node test entries including parent); production build PASS. Largest JS chunk gzip 122707 bytes (not real CWV).
- Docs-only handoff after verified runtime candidate. PR #93 remains draft; staging/origin/approval pending. No production deployment, DB mutation or feature enablement.


## 2026-12-08 — NW13 mobile drawer regression

- PR #93, baseline `a900e09`: Chromium 2/6 PASS, 4/6 FAIL do test click nút mở menu bị overlay che (run 47969502336, job 147151695949). Code Notes, frontend workflow, server/Mongo/Nginx và client lint/unit/build PASS.
- Fix SiteHeader dialog semantics, focus trap/restore, Escape, desktop breakpoint cleanup; update browser acceptance to click actual close control and verify keyboard cycling/scroll unlock. Preserve all six viewports and existing assertions, no forced clicks or skips.
- New candidate CI pending; no staging, merge or production deployment. No DB changes.


## 2026-12-08 — NW13 archive-page accessibility assertions

- Same-document skip link is not an archived navigation destination; explicitly assert archived canonical absent and preview dynamic schema absent. No skipped browser gate. CI pending.


## 2026-12-08 — NW13 browser runner compatibility

- Client CI pin Ubuntu 24.04 to resolve Playwright dependency failure on Ubuntu 26.04 (run 47969192448). Preserve six-width browser gate. CI pending.


## 2026-12-08 — NW12 regression verified, NW13 fixture routing

- NW12 regression SHA 563701a: all 3 workflow PASS, including Mongo API and live sitemap fixture. Fix browser fixture endpoint prefix and stale hook dependency; browser CI pending. No deploy.


## 2026-12-08 — NW13 accessibility and browser acceptance

- Keyboard skip link, modal focus trap/restore, reduced motion, taxonomy-aware 404. Production-build Chromium smoke with isolated mock API across six widths; no external requests; archive/noindex/image checks. CI pending, staging remains blocked.


## 2026-12-08 — NW13 regression fixes

- Update archived admin route contract/test; retain source and test Mongo authorization and transitions.
- Fix live taxonomy slug validation; test real HTTP fixture source and fail closed on malformed taxonomy. Extend lint coverage. CI pending; no deploy.


**Quy tắc:** nhật ký mới nhất trên cùng; không xóa lịch sử cũ; ghi link PR/commit/CI thật, không điền PASS khi chưa chạy. Mọi PR sửa code/config/workflow phải **cập nhật cùng PR file này + STATUS.md**.

## 2026-12-08 — DTHL-NW12B — Newsroom-only UI

- Remove legacy admin wiring, use article-only queue while preserving old source, verify footer navigation and scope ads to reading pages. CI pending; #93 draft.

## 2026-12-08 — DTHL-NW12A — Dormant API and origin scope

- Article-only moderation and protected historical reads; retire raw project API, legacy admin mutation endpoints and origin URLs; NW10/NW11 CI PASS, NW12 UI/CI pending, #93 draft.

## 2026-12-08 — DTHL-NW11 — SEO discovery

- Public sitemap projection and editorial timestamps; live taxonomy, strict split/combined count checks, optional Google News XML default OFF, preview noindex/schema, profile indexing guard, tests. PR #93 draft; no submission, deployment, or index guarantees.

## 2026-12-08 — DTHL-NW10 — Editorial source and correction records

- Add append-only editorial review records, permission-gated approval, public approved records only, CMS tab, regression tests. CI pending; branch on #92; no release.

## 2026-12-08 — DTHL-NW07–09 — CI evidence

- Full code SHA fa426c4 all CI PASS (47966515334/47966515318/47966515441), including MongoDB and Nginx. NW07 0c02797 and NW08 3e5e15f also PASS. Notes-only record; PR #92 draft, staging blocked; no merge/release. Limitations and next NW10–12 in STATUS.

## 2026-12-08 — DTHL-NW09B — Newsroom desk UI

- Actual status counters, schedule and pinned list, role-aware review and publication UI, fixed UTC+07 schedule, unsaved metadata guard, tests. NW08 CI PASS. PR #92 draft, no deployment.

## 2026-12-08 — DTHL-NW09A — Editorial desk and workflow guard

- DB-backed overview; role checks, future date validation, audit, atomic scheduler and tests. NW07 CI PASS, NW08 pending, NW09 UI pending. No role grants, migration or release.

## 2026-12-08 — DTHL-NW08 — Editorial formats

- Photo, video outbound links and longform presentation, verified-by-editor credit/rights attestation, real heading outline and fallback; no iframe or native video upload. Metadata validation and safe public projection, tests. CI pending, PR #92 draft.

## 2026-12-08 — DTHL-NW07B — Project profiles and topic UI

- Dedicated opt-in profiles and chronology; active topic links, Project Workspace controls, noindex pending NW11, no automatic project publication. Legacy project API excludes new editorial metadata. CI pending, PR #92 draft.

## 2026-12-08 — DTHL-NW07A — Editorial project projection

- NW06 exact 9cedc9d all CI PASS (47883346540/47883346543/47883346527). Opt-in project editorial tag + separate public summary, read-only projected endpoint, article timeline and validation, audit and Mongo tests. Old tracker API/records preserved. UI and CI pending; no release.

## 2026-12-08 — DTHL-NW06B — Discovery UI and cache

- Shared distinct latest/popular rails, home positive views only, article detail excludes related cards, bounded public cache/abort/refresh. Client tests; CI pending. PR #91 draft and staging blocked.

## 2026-12-08 — DTHL-NW06A — Public discovery backend

- Real positive-view popular lists, taxonomy-aware bounded related ranking, unknown tag fails closed, thumbnail visibility filter, new server/Mongo tests. NW04/NW05 CI PASS. NW06 UI/cache pending; PR #91 draft.

## 2026-12-08 — DTHL-NW05 — Reader and attribution

- New reading layout, source, Vietnam timestamps, tags, cover and comments/share preserved; preview private/noindex/no tracking, public detail excludes CMS connector fields and views do not modify updatedAt. Tests added, CI pending. PR #91 draft, no release.

## 2026-12-08 — DTHL-NW04 — Editorial listing and area

- Shared article-only listing with URL filters, real taxonomy, local date, canonical and pagination, consistent media fallback and flat responsive design. Tests added; dependent development branch from #90, CI pending. No staging or release.

## 2026-12-08 — DTHL-NW02/NW03 — CI evidence

- NW02 b8008f4 all CI PASS (47879417562/47879417613/47879417648). NW03 471a0a7 all CI PASS (47879750326/47879750250/47879750239), including MongoDB and Nginx. Notes-only evidence record; PR #90 draft, staging blocked; do not merge before NW01 gate.

## 2026-12-08 — DTHL-NW03 — Static editorial homepage

- PR #90 draft. Article-only bounded feed; recent CMS-featured lead, two supporting stories, distinct chronological list and topic blocks from real taxonomy. Global dedupe by ID/slug, labeled image fallback, responsive dedicated styles and no home ad slots. Tests added; CI pending; no production/staging acceptance.

## 2026-12-08 — DTHL-NW02 — Editorial taxonomy and navigation

- NW01 final 295294a PASS 47878252681/47878252863/47878252690; staging blocked. Dependent draft branch NW02/03, no release. Active real taxonomy order, shared desktop/mobile/drawer and listing links, no new DB slugs; preserve search/auth and old modules dormant. Tests added; CI pending.

## 2026-12-08 — DTHL-NW01C.3 — Final sitemap and deployment guard

- C.2 SHA d4e5ad0 all CI PASS (47877897413/47877897639/47877897442), including actual disposable Nginx. B.2d2 also PASS. Tighten live sitemap validation, align initial SEO/robots, require manual workflow origin gate before backend restart and full smoke after deployment. New CI pending; production not touched. Staging still blocked.

## 2026-12-08 — DTHL-NW01C.2 — Real HTTP archive gate

- Nginx include returns 410 for archive prefixes/static slugs; test disposable Nginx and read-only stage smoke; remove canonical/OG/schema on retired pages. B.2d1 CI PASS 47877255319/47877255327/47877255306. Final commit CI pending, actual staging blocked (no SSH/staging URL). No merge/deploy or DB changes.

## 2026-12-08 — DTHL-NW01B.2d2 — Taxonomy and editorial contact

- Article-only category scope and counts, editorial contact form/API, preserved CRM/data. Regression Mongo and unit tests. C.2 origin/staging still open; CI pending.

## 2026-12-08 — DTHL-NW01B.2d1 — Public CMS links and banners

- Scope banner public/metrics, strip legacy internal hrefs at public API/rendering, preserve original CMS data. Tests added; B.2c CI PASS, new CI pending.

## 2026-12-08 — DTHL-NW01B.2c — Saved search / notification / account boundary

- Article-only saved-search HTTP, notification scope theo target thật và ownership (list/count/mutations), my posts article-only, mixed report/activity lists dormant; legacy source và dữ liệu giữ nguyên. Regression Mongo fixtures bài viết + kiểm thử legacy denial/retention; CI mới chưa xác minh.
- B.2b SHA 9d8325d PASS 47796446190/47796446185/47796446183. B.2a CI hoàn tất PASS. Còn contact/banner/taxonomy/HTML và staging/HTTP.

## 2026-12-07 — DTHL-NW01B.2b — Scheduler and private list cache

- Dừng expiration legacy, article-only publish/alert runtime, giữ job code và cờ env. Tách cache bookmark khỏi global list, no-store; unmount follows và marketplace listings account. Thêm regression tests worker. Không thay dữ liệu production.
- CI B.2a frontend/notes và server/client/VPS helper PASS; Mongo đang chạy lúc ghi. Còn các endpoint dùng chung và staging/HTTP; PR #89 draft.

## 2026-12-07 — DTHL-NW01B.2a — Article interaction boundary

- Guard public interactions theo article + visibility/status, cả comment target và ID direct, giữ quyền hiện có. Khôi phục saved articles với query lọc trước pagination, không lộ bodyText; giữ bản ghi legacy. Thêm Mongo E2E negative/positive. CI mới chưa xác minh.
- C.1 SHA 7ec8e3c CI 47788777701/47788777687/47788777869 PASS. Còn worker/account/notification/lead/banner/taxonomy và staging/HTTP; chưa release.

## 2026-12-07 — DTHL-NW01C.1 — Sitemap news-only

- Gỡ URL và API fetch legacy khỏi sitemap; giữ ba split XML rỗng để ghi đè file cũ, thêm validator kiểm tra từng file và test stale split. Static sitemap chỉ còn các trang tin/chính sách hợp lệ.
- CI B.1 tại `9380861` PASS: frontend 47788362574, application 47788362559, notes 47788362671. Chưa xác minh commit sitemap mới. Shared APIs và staging/HTTP gate vẫn mở; PR #89 draft.

## 2026-12-07 — DTHL-NW01B.1 — Direct API and discovery isolation

- Unmount 4 legacy routers và public profile, server search/suggest/article home-feed/slug allowlist; giữ service/DB cũ. Bổ sung test public contract + giữ assertions nội bộ E2E legacy search/related; chưa có CI ở thời điểm ghi.
- NW01 vẫn IN_PROGRESS. Còn shared API/cache/worker/contact/banner/taxonomy và SEO/HTTP. Không merge/deploy bán phần.

## 2026-12-07 — DTHL-NW01A.2 — Account/link boundary

- Giữ code cũ, bỏ route account hỗn hợp khỏi app cho tới khi có article-only policy; giữ tài khoản/bảo mật và thông báo, sửa liên kết tác giả/404/news tip/notification. Test newsroomScope chưa chạy. PR #89 draft, còn gate NW01B/C.

## 2026-12-07 — DTHL-NW01A.1 — Gỡ public routes, home/area/rail news-only

- Branch `feat/dthl-nw01-newsroom-isolation-20261207` từ `5c4b1b442d551574035c5768b43331c3362d578b`: gỡ wiring legacy public, thêm newsroomScope, news-only home/area/rail; chuyển search về article listing; bỏ composer/nav quảng bá module legacy. Giữ source/data cũ.
- Chưa nghiệm thu CI. Đây là increment đầu, chưa merge/deploy; còn account/404/byline/notification/contact/static/banner, backend/API, sitemap/HTTP/staging. Không phát hành bán phần.

## 2026-12-07 — DTHL-NW00 — Chốt NEWSROOM V1 và kiểm kê legacy

- Chủ dự án chốt chuyển DTHL từ cổng đa dịch vụ sang nền tảng tin tức địa phương. Code/dữ liệu cũ bảo tồn nhưng sẽ gỡ route/import/link/public API/discovery/sitemap theo NW01; không xóa database.
- Base `f7a8dc88f15eb6fd6d46a575d14917546ac2c63d`; branch `docs/dthl-newsroom-v1-20261207`; thêm NEWSROOM_V1 và NEWSROOM_LEGACY_MATRIX, đưa roadmap mới NW00–NW13 lên đầu, cập nhật AGENTS/README/STATUS/HANDOFF. Kế hoạch UI cũ lưu lịch sử.
- Source audit: App.jsx, PrimaryNavigation, MobileBottomNav, SiteFooter, SiteHeader, PublicLayout, HomePage, SearchPage, AreaPage, ArticleDetail, NotFound, AccountLayout, server routes/homeFeed/search, sitemap generator/verifier/refresh. Đã xác nhận vẫn còn legacy links/routes/API; chưa xử lý runtime.
- CI main của #87 (47783141785, 47783141797, 47783141773) đều success; NW00 chỉ tài liệu, chưa chạy test mới và không deploy. NW01 là bước tiếp theo; kiểm tra phạm vi public end-to-end và release gates.

## 2026-12-07 — DTHL-UI03-COMPACT — Bỏ intro và lưới hệ sinh thái trên Home
- Base `d665ac21cee94081a436cbfe7b2014fa085698d2`, branch `fix/dthl-ui03-simplify-home-20261207`. Xóa hai khối được khoanh đỏ trên cả desktop/mobile và dọn import/CSS không còn dùng. Tiêu điểm hôm nay đứng đầu, tiếp theo là tiêu điểm phát triển đô thị/việc làm như bố cục hiện hành.
- Không xóa trang hay chức năng: vẫn có liên kết HOLA Maps/Kiến trúc trong điều hướng/footer, giữ các luồng và ảnh fallback. Không thay backend/API/DB.
- CI mới chưa có kết quả lúc commit; kiểm tra build/lint và nghiệm thu mobile/desktop sau cập nhật. Rollback bằng revert commit.
- PR #86 đã merge `d665ac2`, CI PR 46604337210/46604337272/46604337317 đều success.

## 2026-12-01 — DTHL-UI03-FIX — Typography và minh họa ảnh thiếu
- Base `c1057f02651b575c787b4f07c44f51fc9b07d298`, branch `fix/dthl-ui03-home-type-media-20261201`. Mobile home dùng một thang chữ: title/heading 16px, metadata 12px, title không uppercase cưỡng bức; ảnh tiêu điểm 16:9 và padding đồng đều.
- HomeMediaFallback dùng icon và nền theo category, ghi rõ minh họa, không gắn ảnh không liên quan; ContentImage nhận fallback cho thiếu ảnh hoặc lỗi CDN, áp dụng cả BĐS/cộng đồng.
- Test homeMediaFallback (4 cases) được thêm vào hai CI. Chưa có kết quả CI tại thời điểm ghi, chưa nghiệm thu browser/staging/VPS. Không đổi API hay dữ liệu.
- PR #85 trước đó đã merge `c1057f0`, CI PR success (frontend 46581089353, application 46581089105, Code Notes 46581089133).

## 2026-11-30 — DTHL-UI01/UI02/UI03 — Nâng cấp nền tảng, header/footer, trang chủ

- Base `912477abf86cba47970ef7da15ed7c967c055e19`, branch `feat/dthl-ui01-03-urban-portal-20261130`; UI-only, không thay API/schema/auth/consent flags.
- Bổ sung token UI trong tokens.css; thay lớp desktop header và footer cũ, giữ shell mobile; bỏ deferred PrimaryNavigation và portal DOM, dùng config route chung.
- Trang chủ thêm intro, hệ sinh thái và nhãn tiêu điểm; dùng domain HOLA Maps từ README bandohoalac; liên kết Kiến trúc Hòa Lạc theo website dự án. Canonical BĐS giữ query/hash; thêm alias quy hoạch; không đổi homeFeed.
- Thêm test portalNavigation và đưa vào hai workflow frontend/app. **Chưa có kết quả CI ở thời điểm commit; chưa test browser/staging/VPS.** Rollback bằng revert PR/commit.
- Phần còn lại: UI04–UI13 theo ROADMAP; giảm CSS legacy theo từng route, đo performance thực tế.

## 2026-11-25 — DTHL-F08 / DTHL-OPS01 — Bộ lọc linh hoạt và lệnh VPS an toàn (MERGED / CI_PASS)

- **Git:** [PR #83](https://github.com/hoanglamvu04/dothihoalac/pull/83) **MERGED** vào `main` commit `345404c9ac8cb3980b3b059938767796e2ead41b`. Source branch: `feat/dthl-f08-search-chips-vps-ops-20261125`.
- **Frontend:** thêm helper thuần `searchActiveFilters.mjs` hiển thị các điều kiện lọc bằng tiếng Việt với nút xóa từng chip hoặc bỏ tất cả, giữ nguyên `q`/`area`/`type` và reset phân trang. Thêm kiểm tra khoảng giá/diện tích đảo ngược, số âm hoặc không phải số; lỗi hiển thị với `role=alert` thay vì gửi request sai.
- **VPS:** thêm `luu-y-code/VPS_COMMANDS.md` và helper `scripts/vps-update.sh` với `--pull` fast-forward, `--status` in SHA và kiểm tra PM2/ready, `--preflight` MongoDB chỉ đọc. Không có `--deploy`/PM2 restart/`git reset --hard`; workflow deploy production vẫn chạy thủ công sau nghiệm thu.
- **Tests và CI đã xác minh:** [main DTHL application checks run 45572808174](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808174) **4/4 PASS** (backend 94 PASS/1 SKIP, frontend 41 PASS, Mongo E2E 20 PASS, VPS helper 3 PASS); [Check DTHL Frontend run 45572808311](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808311) PASS; [Code Notes Gate 45572808211](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808211) PASS. React Compiler lint ban đầu lỗi memoization trước khi tối giản các event handlers; sau sửa CI cuối đã PASS.
- **Giới hạn:** code mới chỉ lên GitHub khi được merge; không được hiểu nhầm thư mục `/var/www/dothihoalac` trên VPS đã được sửa. Không bật WA-002/WA-005, saved-search alerts hoặc đụng DB thực.
- **Tiếp theo:** chủ VPS kéo code theo `VPS_COMMANDS.md` (chỉ pull), nghiệm thu R01–R05 trên staging; phát hành production/PM2 restart chỉ qua workflow thủ công sau phê duyệt. **Chưa có xác nhận người dùng đã kéo VPS**.

## 2026-11-25 — DTHL-F07 — Sửa tham số lọc từ UI đến API (CI_PASS / MERGED)

- **Nguyên nhân:** `SearchPage.jsx` trước đó chỉ gửi q/area/type/sort/page/limit, bỏ lọt tham số URL cho giá/diện tích/loại/giao dịch BĐS và khoảng ngày; effect không refetch khi chỉ đổi bộ lọc URL.
- **Code:** `client/src/utils/searchQueryParams.mjs` xây dựng whitelist tham số cho API, `SearchPage.jsx` gọi helper và theo dõi searchParams; cải thiện keyboard Escape/Tab, aria-live loading/results, pressed state. Test frontend mới trong `client/tests/searchQueryParams.test.mjs`, cập nhật workflow CI.
- **Trạng thái:** [PR #82](https://github.com/hoanglamvu04/dothihoalac/pull/82) MERGED vào `main` SHA `1718426fd7155cec3a7852343aeb92c4bcf4fd0b`. [DTHL CI 45535697220](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535697220) PASS server 94/94 + 1 skip, frontend 35/35, Mongo 20/20; [Frontend check 45535697131](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535697131) PASS; [Code Notes Gate 45535697177](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535697177) PASS. CI trên `main` sau merge [45535845423](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535845423), [45535845436](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535845436) và [45535845546](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535845546) đều PASS. Chưa staging hay deploy. Không đổi X-HUB/alerts.

## 2026-11-25 — DTHL-F01 — Fair scan & index hardening (CI_PASS / MERGED)

- **Task:** DTHL-F01, [PR #81](https://github.com/hoanglamvu04/dothihoalac/pull/81) **MERGED** vào `main` SHA `cf0d4d58154701401e50936e8df6d721a2728dc1`; vẫn chưa staging/production.
- **Thay đổi:** worker claim nguyên tử từng subscription theo `lastScanAttemptAt` thay vì lấy 80 `lastScannedAt` cũ nhất; độc lập với cursor nội dung để backlog không gây đói lượt quét. Khi bắt đầu quét đánh dấu thời điểm claim; một bộ lọc không được claim hai lần cùng run. Tiếp tục chống trùng đa PM2 bằng lease token, xử lý quá hạn và unique notification key.
- **Schema/release:** thêm field internal `lastScanAttemptAt` và index MongoDB `saved_search_fair_scan_order`; audit và worker **fail-closed** nếu thiếu index. Kiểm tra chính xác số trường/thứ tự key trên unique/partial index để từ chối index sai cấu trúc.
- **Tests:** [Run 45535284175](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535284175) **PASS** backend 94/94 (1 skip khác), frontend 31/31, MongoDB 20/20; [Code Notes Gate](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535284291) PASS. Đã cập nhật test unit cũ từ 2 lên 3 index sau một CI ban đầu fail.
- **Ảnh hưởng:** có thêm index cần nghiệm thu trên staging; `SAVED_SEARCH_ALERTS_ENABLED=false` vẫn mặc định. Preflight chỉ đọc không chạy DDL và không tự bật worker; X-HUB không thay đổi.
- **Bước tiếp:** chạy CI → xử lý lỗi (nếu có) → review/merge khi PASS → staging index audit/preflight/backup trước khi bật tính năng.

## 2026-11-25 — DTHL-DOC01 — Khởi tạo “LƯU Ý CODE”

- **Phạm vi:** thêm `AGENTS.md`, `luu-y-code/README.md`, `STATUS.md`, `ROADMAP.md`, `HANDOFF.md`, `CHANGELOG.md`; thêm kiểm tra CI Code Notes Gate và bộ test cho điều kiện bắt buộc cập nhật tài liệu.
- **Tác dụng:** ChatGPT khác đọc được bối cảnh, tình trạng thực, kế hoạch và nhiệm vụ tiếp theo từ Git; hạn chế bàn giao đứt đoạn; PR sửa code phải sửa STATUS + CHANGELOG.
- **Chứng cứ code:** commit khởi tạo chính là commit chứa ghi chú này. Xem GitHub History của thư mục và workflow `.github/workflows/code-notes-gate.yml`.
- **Kiểm thử xác minh:** **CI_PASS** trên commit tài liệu `fdc41b44ce1d07d93d4834084a60e05e76ab04be`: [Code Notes Gate](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45533204875) **7/7 test PASS**, xác nhận 2 file trạng thái/nhật ký cùng diff; [DTHL application checks](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45533204899) backend **90 PASS, 1 SKIP**, frontend **31 PASS**, MongoDB E2E **18 PASS**, 0 FAIL. Bằng chứng chỉ trên CI, chưa phải staging.
- **Giới hạn:** CI có thể đánh dấu vi phạm trên PR/push, nhưng để *ngăn merge* bắt buộc phải bật required status check trong branch ruleset/protection của GitHub.

## 2026-11-24/25 — DTHL-P77/P78/P79/P80 — Merge công việc vào main

- **Đã merge:** [PR #80](https://github.com/hoanglamvu04/dothihoalac/pull/80) (deploy thủ công) → [PR #78](https://github.com/hoanglamvu04/dothihoalac/pull/78) (Search P0/P1 + alerts) → [PR #79](https://github.com/hoanglamvu04/dothihoalac/pull/79) (Search/Data Trust/Operations) → [PR #77](https://github.com/hoanglamvu04/dothihoalac/pull/77) (consented WA-002/WA-005).
- **Git SHA tích hợp đã kiểm tra:** `e926774dd62e6e1e22d1238255349f987fc5993b`.
- **Test ở đúng SHA này:** [CI ứng dụng](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45451224478) **SUCCESS** (backend, frontend và MongoDB CI độc lập); [CI frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45451223715) **SUCCESS**.
- **Đã làm khi gộp:** giải quyết xung đột Search V2 ↔ WA-005, giữ consent gate, feature flags mặc định OFF, cấu hình VPS deploy thủ công.
- **Không được hiểu nhầm:** chưa có bằng chứng DB staging/VPS acceptance hay deployment production cho bộ code mới; không tự bật WA-005 hoặc alerts. Lộ trình release trong ROADMAP/R01–R05.

## Mẫu mục ghi nhật ký tiếp theo

```md
## YYYY-MM-DD — DTHL-<TASK_ID> — <Tên công việc>
- Trạng thái: IN_PROGRESS / CODE_DONE / CI_PASS / BLOCKED / STAGING_PASS / PRODUCTION_PASS.
- Thay đổi: file / module và lý do, tránh liệt kê chung chung.
- PR/commit: link cụ thể.
- Test: tên workflow, link run, PASS/FAIL/SKIP, DB/môi trường.
- Rủi ro và rollback: ảnh hưởng hệ thống, cờ bật/tắt.
- Chưa làm / bước tiếp: nêu rõ người/đầu mối nếu đã được xác nhận.
```
