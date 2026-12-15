# ROADMAP — Kế hoạch phát triển và nghiệm thu DTHL

## OPS03 — 08/12/2026

- CODE_DONE / CI_PENDING: frontend deploy must not dirty tracked sitemap.xml. Stage and validate sitemap in separate directory, overwrite generated files in next dist, keep Git guard and existing production smoke. Test success/failure; operator must pull the fix once after resolving existing generated sitemap diff.

## DTHL-OPS04 — SentinelX / HOT (15/12/2026)

| Task | Trạng thái | Điều kiện hoàn thành |
| --- | --- | --- |
| OPS04A | DOCS_DONE / READ_ONLY_OK | Runbook + AGENTS + luu-y-code cập nhật; host online và local API/home/articles HTTP 200 đã xác minh. |
| OPS04B | DEPLOY_BLOCKED | Admin cấp wrapper DTHL riêng, exact actions, root-owned, no broad sudo; kiểm status và quyền thực, không mượn X-HUB. |
| OPS04C | TODO | Frontend HOT: exact main SHA, clean pull, build/sitemap, rollback, HTTP và release marker; kiểm thử không ảnh hưởng app khác. |
| OPS04D | TODO / gated | Full-stack HOT: audit startup/index no unintended schema changes, backup/rollback đồng bộ FE/BE, API readiness và exact runtime SHA; owner approval. |

Quy trình mới ưu tiên SentinelX, không chờ full CI cho thay đổi thường; không tắt CI hay bỏ các gate bảo mật/DB. Xem [DTHL_SENTINELX_VPS_RUNBOOK.md](DTHL_SENTINELX_VPS_RUNBOOK.md).

## Newsroom V1 — Lộ trình hiện hành

**07/12/2026:** kế hoạch NEWSROOM thay thế UI01–UI13 định hướng đa dịch vụ. Các bảng cũ bên dưới là lịch sử và các release gates hạ tầng vẫn áp dụng. Nguồn chuẩn: [NEWSROOM_V1.md](NEWSROOM_V1.md), [NEWSROOM_LEGACY_MATRIX.md](NEWSROOM_LEGACY_MATRIX.md).

| ID | Đợt | Trạng thái | Điều kiện hoàn thành |
| --- | --- | --- | --- |
| DTHL-NW00 | Chốt định hướng, audit hiện trạng, lập tài liệu | CODE_DONE (docs only) | Tài liệu nguồn chuẩn, matrix route/API/SEO, roadmap, handoff; kiểm chứng commit merge |
| DTHL-NW01 | Cô lập legacy và kiến trúc công khai news-only | CODE_DONE / CI_PASS (295294a) / STAGING_BLOCKED (PR #89 draft) | Contract phạm vi, gỡ route/import/link, thu hẹp home/search/public API/cache/alert, sitemap/HTTP, bảo tồn code/DB; test ma trận; không phát hành bán phần |
| DTHL-NW02 | Taxonomy và header/navigation | CODE_DONE / CI_PASS (471a0a7) / STAGING_BLOCKED (PR #90 draft) | Mapping category thật, menu chuyên mục, mobile news nav, search, giữ auth |
| DTHL-NW03 | Trang chủ newsroom | CODE_DONE / CI_PASS (471a0a7) / STAGING_BLOCKED (PR #90 draft) | Lead story, dòng mới nhất, section tin, chống trùng, fallback, không quảng bá dịch vụ |
| DTHL-NW04 | Trang danh sách/chuyên mục/khu vực tin | CODE_DONE / CI_PASS (32f7764) / STAGING_BLOCKED (PR #91 draft) | Article-only, lọc/pagination, canonical, mobile |
| DTHL-NW05 | Chi tiết bài viết | CODE_DONE / CI_PASS (f234c4b) / STAGING_BLOCKED (PR #91 draft) | Đọc tốt, sapo, tác giả/nguồn, timestamp, caption, related |
| DTHL-NW06 | Mới nhất/đọc nhiều/liên quan | CODE_DONE / CI_PASS (9cedc9d) / STAGING_BLOCKED (PR #91 draft) | Dữ liệu thật, cache, relevance, không số liệu giả |
| DTHL-NW07 | Hồ sơ chủ đề và dự án | CODE_DONE / CI_PASS (0c02797) / STAGING_BLOCKED (PR #92 draft) | Tập hợp bài, timeline, taxonomy, editorial links |
| DTHL-NW08 | Ảnh/video/longform | CODE_DONE (V1 outbound video) / CI_PASS (3e5e15f) / STAGING_BLOCKED (PR #92 draft) | Quyền sử dụng, caption, lazyload, layout |
| DTHL-NW09 | Bàn biên tập/CMS | CODE_DONE / CI_PASS (fa426c4) / STAGING_BLOCKED (PR #92 draft) | Review hiện có, editorial workflow, ghim, lịch xuất bản, RBAC, audit |
| DTHL-NW10 | Nguồn tin và đính chính | CODE_DONE / CI_PASS (ac5a4cd) / STAGING_BLOCKED | Attribution, xác minh nguồn, lịch sử cập nhật, approval |
| DTHL-NW11 | SEO & discovery tin | CODE_DONE / CI_PASS (0a3f3df; Google News gated) / STAGING_BLOCKED | Sitemap/news structured data, canonical, indexability; điều kiện pháp lý/nguồn và Google News nếu phù hợp |
| DTHL-NW12 | Tinh gọn tiện ích và module dormant | CODE_DONE / CI_PASS (563701a) / STAGING_BLOCKED (PR #93 draft) | Review lần cuối external links, account/admin scope, archive không bị đưa lại public; không xóa dữ liệu |
| DTHL-NW13 | Performance/mobile/accessibility/acceptance | CODE_DONE / CI_PASS (2718654, Chromium 6/6) / STAGING_BLOCKED (PR #93 draft) | Kiểm tra đầy đủ UI/API/SEO, regression, staging, release gates, rollback |

**Mốc 08/12/2026:** NW01–13 đã merge qua PR #93 vào main `75b7bfc`, CI push 3/3 PASS. Chủ dự án yêu cầu làm mới giao diện sau khi thấy bản mobile. Thực hiện M01 riêng, không mở lại module legacy.

| ID | Đợt | Trạng thái | Điều kiện nghiệm thu |
| --- | --- | --- | --- |
| DTHL-NW-M01 | Mobile-first: thẻ tin + header/menu/dock | CODE_MERGED / CI_PASS (8215db2; mobile review in progress) | 320/360/390px: ảnh 3:2 góc vuông full width, tiêu đề/sapo, taxonomy thật, dock không chồng account/auth/editor, focus/trap/restore; desktop/tablet smoke không hồi quy |
| DTHL-NW-M01.1 | Remove nested/duplicated mobile listing controls | CODE_MERGED / CI_PASS (cc46a7d) | One visible taxonomy rail, search/filter collapsed by default, header search opens form, category context preserved, compact empty state, six-viewport smoke |
| DTHL-NW-M01.2 | Đồng nhất headline thẻ tin mobile | CODE_MERGED / CI_PASS (fcf5428) | Full-width lead/secondary/topic/listing headlines 18px/700/1.38 including links, no title clipping or content edits, desktop hierarchy unchanged, Chromium six viewports |
| DTHL-NW-M01.3 | Class tiêu đề thẻ tin dùng chung | CODE_MERGED / PR_CI_PASS (c8b11a3; VPS pending) | Shared heading/link classes across lead/secondary/topic/listing, computed typography parity on phone; keep semantic heading and desktop hierarchy |
| DTHL-NW-M01.4 | Identical home title markup + WebKit | CODE_MERGED / CI_PASS (90db69a) | Same h3 and full-width link for all home cards; page h1 preserved; one phone typography rule; WebKit equal-string glyph metrics plus six Chromium widths; no title edits |
| DTHL-NW-M01.5 | Tiêu đề thẻ tin tối đa hai dòng | CODE_MERGED / PR_CI_PASS (858f832) | Native ellipsis for preview titles, short text stays natural height, article title remains full; Chromium and WebKit wrap checks |
| DTHL-NW-M01.6 | Tin theo 9 xã / carousel 2 hàng | CODE_MERGED / PR_CI_PASS (858f832) | Active commune mapping, reuse StoryCard, one visible column, lazy 10 then 2 per advance, no duplicate/refetch, empty/error states; unit + browser request checks |
| DTHL-NW-M01.7 | Backend/CMS danh mục 9 xã | CODE_MERGED / CI_PASS (59b335b) | Protected plan/apply, insert missing communes only, preserve old IDs/slugs/data, collision/blocked report, CLI and isolated Mongo acceptance |
| DTHL-NW-M01.8 | Đưa tin 9 xã lên trên các chuyên mục | CODE_MERGED / CI_PASS (36af58c) | Commune block immediately after featured/latest; unchanged lazy pagination; browser order regression |
| DTHL-NW-M01.9 | Dòng kẻ giữa thẻ tin | CODE_MERGED / PR_CI_PASS (d7ed7a3) | One full-width subtle rule between commune card wrappers, 16px spacing, no trailing/double borders, shared mobile border token; browser geometry checks |
| DTHL-NW-M01.10 | Làm gọn màn hình đầu mobile | CODE_MERGED / CI_FAIL (4ebcbc5; WebKit fixture addressed in M01.11) | Section heading, uncropped 16:9 lead, compact secondary rows, retain all other surfaces; Chromium/WebKit geometry acceptance |
| DTHL-NW-M01.11 | Nhịp trang chủ tối giản | CODE_MERGED / CI_PASS (ca1a446) | Three latest stories, mobile text-only missing images, muted panel, unified section markers, preserve carousel, address portrait fixture |
| DTHL-NW-M01.12 | Ngày giờ Tin mới nhất | CODE_MERGED / CI_PASS (6f9b131) | Mobile full-width headline, muted date below; desktop visual order preserved; geometry acceptance |
| DTHL-NW-M01.13 | Thanh chuyên mục PA3 mobile | CODE_MERGED / CI_PASS (25c70e4) | Original home icon, single outlined rail, plain labels and one green active underline, no legacy fill/red shadow; preserve scrolling and all routes |
| DTHL-NW-M01.14 | Bỏ viền thanh chuyên mục | CODE_MERGED / CI_PASS (bca4fae) | Borderless mobile wrapper, retain PA3 active underline and existing navigation |
| DTHL-NW-M01.15 | Bỏ viền ở cả hai lớp thanh chuyên mục | CODE_DONE / CI_PENDING | Reset wrapper and inner rail border/radius/shadow plus masthead bottom line; preserve selected green indicator, focus and routes |
| DTHL-NW-M01.16 | News Feed V4 mobile | CODE_DONE / CI_PENDING | Large lead, compact left-thumbnail rows across home/communes/topics/listing; grouped drawer, real taxonomy, existing filters/SEO and PA3 rail; browser and device acceptance |
| DTHL-NW-M01.17 | 4 hàng mỗi trang tin xã | CODE_DONE / CI_PENDING | 4 stories per visible column; initial 20, rolling 4 per column; preserve real data and all carousel behavior |
| DTHL-NW-M01.18 | PA3 + nhập nhanh JSON CMS | CODE_MERGED / PR_CI_PASS | Minimal drawer, strict metadata JSON, save/publish through Docs permission, commune membership guidance; verify CI |
| DTHL-NW-M01.19 | Giãn dòng bài chi tiết 1.5 | CODE_DONE / CI_PENDING | Compact paragraph, heading and caption spacing; remove empty Docs spacers; public reader only |
| DTHL-NW-M01.20 | Cân khoảng cách thân bài | CODE_DONE / CI_PENDING | Keep 1.5 line height; symmetric paragraph/heading/figure margins, 6px caption gap; validate actual rendered geometry |
| DTHL-NW-M01.21 | Thu gọn menu chuyên mục | CODE_DONE / CI_PENDING | Six news links, four commune links, independent accessible expand/collapse and active route visibility |
| DTHL-NW-M01.22 | Ảnh vuông góc, nút cảm xúc một dòng | CODE_DONE / CI_PENDING | Public reader only; 0px corners, preserve natural photo aspect ratio, horizontal Like/Dislike geometry; Chromium/WebKit tests |
| DTHL-NW-M01.23 | Nút thao tác + giao diện tài khoản | CODE_DONE / CI_PENDING | Matching inline pills, account profile hero and grouped existing routes, 3 equal dock slots, browser regression |
| DTHL-NW-M01.24 | Tìm kiếm tin tức thông minh V1 | CODE_MERGED / PR_CI_PASS | Vietnamese token/alias/date intent, opt-in Mongo relevance, scope-safe recovery, unit/Mongo/browser tests |
| DTHL-NW-M02 | Desktop editorial polish + account subpages | CODE_MERGED / PR_CI_PASS (PR #113, main 1ade22e) | Desktop >=1024 three-column hero, local/topic grid and real popular rail, matching listing; all five protected account subpages and sidebar, unchanged mobile news and legacy scope. Exact head a36bbdd CI 3/3 PASS including Chromium six widths and WebKit; VPS/real-device acceptance pending |

**Thứ tự bắt buộc:** NW00 → NW01 → NW02/NW03 → NW04–NW08 → NW09–NW12 → NW13. Có thể gộp NW02–03 sau gate NW01; không xây lại module legacy. NW01–03 là ưu tiên gần nhất. Phạm vi admin/SEO được bảo vệ từ đầu, cải tiến sâu sau khi public surface ổn định.

**Tiêu chí trạng thái:** TODO → IN_PROGRESS → CODE_DONE → CI_PASS → STAGING_PASS → PRODUCTION_PASS. CODE_MERGED không đồng nghĩa đã deploy. Mỗi task ghi SHA/PR, test thật, blockers và bước tiếp trong STATUS + CHANGELOG. Không tuyên bố hoàn thành nếu chưa có evidence.

---

**Phần bên dưới: lịch sử roadmap trước 07/12/2026; kế hoạch UI cũ đã superseded, các release gates độc lập còn hiệu lực.**


**Định hướng:** triển khai theo task ID, không đánh đồng hoàn thành mã nguồn/CI với hoàn thành nghiệm thu/production.  
**Ngày lập:** 2026-11-25.

## Nhãn trạng thái chuẩn

- `TODO`: chưa bắt đầu
- `IN_PROGRESS`: đang sửa code/thử nghiệm
- `CODE_DONE`: code đã commit, test/merge có thể đang chờ
- `CI_PASS`: kiểm thử tự động đạt trên đúng SHA
- `BLOCKED`: thiếu quyền truy cập, dữ liệu, phụ thuộc hoặc approval
- `STAGING_PASS`: có bằng chứng test staging thực
- `PRODUCTION_PASS`: đã kiểm chứng bản triển khai production, có log/monitor/smoke evidence

Mọi task có thể có nhiều nhãn; ví dụ code `CI_PASS` nhưng phát hành vẫn `BLOCKED`.

## Mốc A — Đã gộp code, chưa nghiệm thu môi trường

| ID | Việc | Hiện trạng | Điều kiện nghiệm thu còn thiếu |
| --- | --- | --- | --- |
| DTHL-P78 | Search P0/P1 + saved-search alerts | CODE_MERGED, CI_PASS | Chạy index/duplicate preflight trên staging |
| DTHL-P79 | Search V2 + Data Trust + Dashboard | CODE_MERGED, CI_PASS | Test UI, RBAC, latency và dữ liệu staging |
| DTHL-P77 | WA-002/WA-005 tích hợp X-HUB | CODE_MERGED, CI_PASS; FEATURE_OFF | Consent, nguồn/tenant/workspace X-HUB, staging pull |
| DTHL-P80 | Production deploy thủ công | CODE_MERGED, CI_PASS | Xác nhận quy trình phát hành, rollback thực |

## Mốc B — Release gates (làm trước khi bật tính năng)

| ID | Priority | Trạng thái | Các bước & điều kiện hoàn thành |
| --- | --- | --- | --- |
| DTHL-R01 | P0 | BLOCKED | Backup + kiểm chứng restore, chạy `cd server && node scripts/preflight-discovery-release.mjs` trên staging; cần **2 unique index + 1 fair-scan scheduler index** và 0 nhóm trùng. Index mới chỉ được tạo sau quy trình bảo trì có thẩm định; công cụ preflight không ghi dữ liệu |
| DTHL-R02 | P0 | BLOCKED | Staging smoke: auth, CMS, CRM, search có dấu/không dấu, gợi ý, filter-only, admin RBAC, user A/B isolation, saved search, notification opt-out và không trùng |
| DTHL-R03 | P0 | BLOCKED | Benchmark/truy vấn EXPLAIN trên staging, responsive, giới hạn API, kiểm tra kế hoạch rollback và quan sát sau nâng cấp |
| DTHL-R04 | P0 | BLOCKED | Ký duyệt WA-002/WA-005: nguồn X-HUB, secret server-side, consent (kể cả DNT/GPC), rate-limit, retention 90 ngày, pull 7/30/90, tenant scope đúng |
| DTHL-R05 | P1 | TODO | SEO live: canonical, sitemap, indexability trang vùng, structured data hợp lệ, tránh URL lọc động được index; đo Core Web Vitals |

## Mốc C — Việc cải tiến tiếp sau nghiệm thu

| ID | Priority | Trạng thái | Đích & tiêu chí chấp nhận |
| --- | --- | --- | --- |
| DTHL-F01 | P1 | CODE_MERGED / CI_PASS; STAGING_BLOCKED | [PR #81](https://github.com/hoanglamvu04/dothihoalac/pull/81) merge; [CI 45535284175](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535284175) backend 94 PASS, frontend 31 PASS, MongoDB 20 PASS; chưa tạo/kiểm tra fair-scan index trên staging |
| DTHL-F02 | P1 | IN_PROGRESS (một phần qua F07/F08) | QA/accessibility: keyboard navigation, aria-live, focus, empty-state/slow network, lỗi mạng frontend; cần staging/mobile/screen-reader smoke để hoàn thành |
| DTHL-F03 | P1 | TODO | Dashboard vận hành: cảnh báo lỗi và độ trễ tổng hợp, không để lộ người dùng/truy vấn riêng tư |
| DTHL-F04 | P2 | TODO | Trùng ảnh nâng cao: **chỉ sau khi có quyền xử lý ảnh và mẫu dữ liệu đánh giá**; metric false-positive/false-negative, không chặn tự động |
| DTHL-F05 | P2 | TODO | Search ML/language ranking: thử nghiệm offline trước, không hứa hẹn thuật toán AI khi mới chỉ có heuristic |
| DTHL-F06 | P2 | TODO | Analytics phát triển dựa trên consent hợp lệ và dữ liệu WA-005 đã được nghiệm thu |
| DTHL-F07 | P0 | CODE_MERGED / CI_PASS; STAGING_BLOCKED | [PR #82](https://github.com/hoanglamvu04/dothihoalac/pull/82) merge; [CI 45535697220](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535697220) backend 94, frontend 35, Mongo 20 PASS. CI push merge [45535845423](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45535845423) PASS; cần kiểm tra lọc BĐS thật, UX mobile và keyboard trên staging trước production |
| DTHL-F08 | P1 | CODE_MERGED / CI_PASS; STAGING_BLOCKED | [PR #83](https://github.com/hoanglamvu04/dothihoalac/pull/83) đã merge, [CI main 45572808174](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808174) PASS 4/4. Chip bộ lọc, bỏ từng/tất cả, validation giá/diện tích. Còn test UI trên staging/mobile |
| DTHL-F09 | P1 | TODO | Smoke mobile và aria-live/screen reader trên staging với bộ lọc trống, lỗi API, thao tác phím, tìm kiếm có dấu và chia sẻ URL; ghi bugs kèm bằng chứng |
| DTHL-F10 | P1 | TODO | Chạy E2E staging: bộ lọc giá/diện tích, phân trang, search-only và filter-only; xác nhận dữ liệu API thống nhất UI + network failure/retry. Không dùng tài khoản production thật trong CI |

## Mốc D — Quy trình tài liệu cho mọi phiên

| ID | Priority | Trạng thái | Tiêu chí |
| --- | --- | --- | --- |
| DTHL-DOC01 | P0 | CI_PASS | Có `AGENTS.md`, thư mục `luu-y-code/`, Code Notes Gate trên PR/push và test **7/7 PASS** tại [run 45533204875](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45533204875) |
| DTHL-DOC02 | P1 | TODO | Chủ repo bật GitHub Branch Protection/Ruleset yêu cầu **Code Notes Gate** pass trước khi merge để không ai bỏ qua |
| DTHL-DOC03 | P1 | TODO | Sau mỗi sprint kiểm tra link/chứng cứ trong STATUS không lỗi thời, bàn giao tới AI mới theo HANDOFF |
| DTHL-OPS01 | P0 | CODE_MERGED / CI_PASS; VPS_NOT_RUN | [PR #83](https://github.com/hoanglamvu04/dothihoalac/pull/83) đã merge; `VPS_COMMANDS.md` và `scripts/vps-update.sh` có 3/3 test PASS ở [run 45572808174](https://github.com/hoanglamvu04/dothihoalac/actions/runs/45572808174). **VPS thật chưa được thao tác; release qua workflow thủ công sau approval** |

### Khi nhận task mới

Giữ task ID cũ nếu là tiếp tục cùng phạm vi. Nếu mới, tạo `DTHL-F07` ... trong bảng, mô tả acceptance criteria và phụ thuộc, ghi vào CHANGELOG; cập nhật STATUS khi bắt đầu/kết thúc.

## Mốc UI — Urban Portal (2026-11-30)

| ID | Priority | Trạng thái | Phạm vi / nghiệm thu |
| --- | --- | --- | --- |
| DTHL-UI01 | P1 | CODE_MERGED / CI_PASS | Token spacing/gutter/control/focus; từng bước giảm CSS cũ, không xóa cả hệ thống; lint/build |
| DTHL-UI02 | P1 | CODE_MERGED / CI_PASS | Header/footer responsive, nav đồng bộ, giữ search/auth/notification/settings/consent; browser và keyboard smoke |
| DTHL-UI03 | P1 | CODE_MERGED / CI_PASS | Trang chủ, hệ sinh thái, hero/feed/error, liên kết canonical; 360–1440px, link thực |
| DTHL-UI03-FIX | P1 | CODE_MERGED / CI_PASS | Đồng bộ cỡ title mobile 16px, meta 12px, ảnh fallback theo chuyên mục cho ảnh thiếu/lỗi; test 320–760px |
| DTHL-UI03-COMPACT | P1 | CODE_DONE / CI_PENDING | Bỏ intro và lưới hệ sinh thái Home trên mọi breakpoint; giữ nội dung tin và chức năng, không khoảng trắng |
| DTHL-UI04 | P1 | TODO | Tin tức: list/detail, chuyên mục, liên quan |
| DTHL-UI05 | P1 | TODO | Cộng đồng: feed, media, bình luận |
| DTHL-UI06 | P1 | TODO | BĐS: card, lọc, chi tiết |
| DTHL-UI07 | P1 | TODO | Việc làm: card, lọc, chi tiết |
| DTHL-UI08 | P1 | TODO | Hệ sinh thái: danh mục website/dịch vụ, xác minh URL |
| DTHL-UI09 | P1 | TODO | Tìm kiếm: gợi ý, kết quả, filters, saved searches |
| DTHL-UI10 | P1 | TODO | Tài khoản và Content Studio |
| DTHL-UI11 | P1 | TODO | Admin, dashboard, SEO editor |
| DTHL-UI12 | P1 | TODO | Mobile xuyên suốt và accessibility |
| DTHL-UI13 | P1 | TODO | Nghiệm thu trực quan, CSS cleanup, performance, hồi quy |

UI01–03 chỉ là đợt chuyển đổi ban đầu; các release gates R01–R05 vẫn độc lập, không bật flag khi chưa nghiệm thu.

### NW01 — các increment trên cùng nhánh
- NW01A.1: App/public shell/home/area/search/rail và navigation; code branch, CI chưa xác minh.
- NW01A.2: account, profile links, notifications, 404, contact/CMS và kiểm thử UI boundary.
- NW01B: server public API/shared contentType guard, discovery/cache/alerts.
- NW01C: sitemap/refresh/HTTP, end-to-end regression, staging; không release bán phần.
