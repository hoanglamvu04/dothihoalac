# HANDOFF — Hướng dẫn ChatGPT/Codex tiếp tục dự án

> Mọi phiên AI mới phải đọc file này và [AGENTS.md](../AGENTS.md). Tài liệu ở GitHub giúp chuyển giao giữa các phiên ChatGPT; **không phải bộ nhớ tự đồng bộ ngoài repo**.

## Vận hành ưu tiên từ 15/12/2026 — DTHL SentinelX

Đọc [DTHL_SENTINELX_VPS_RUNBOOK.md](DTHL_SENTINELX_VPS_RUNBOOK.md) trước khi yêu cầu SSH. Chủ dự án áp dụng quy trình code → GitHub → main → SentinelX HOT → kiểm tra website/API → vá lỗi nếu có. Với nâng cấp thường, không phải đợi toàn bộ CI; vẫn giữ required checks, test/workflow sẵn có, build và các gate dữ liệu/bảo mật. Chỉ công bố PASS khi có evidence. Phát hành theo yêu cầu của owner, không deploy tài liệu thuần túy. Ưu tiên quy định này khi phần lịch sử bên dưới còn yêu cầu SSH hoặc toàn bộ CI cho mọi lần sửa.

DTHL và X-HUB chung host label `xhub-vps` đã xác nhận qua SentinelX 15/12, nhưng quyền triển khai độc lập. Hiện DTHL checkout root-owned; wrapper `/usr/local/sbin/dthl-agent` chưa tồn tại, chưa cấp quyền. **Chỉ đọc trạng thái/API/HTTP được; deploy HOT DTHL BLOCKED cho tới khi admin cấp wrapper riêng và nghiệm thu**. Không dùng wrapper X-HUB để can thiệp DTHL, không tự thêm sudo, chown/chmod, sửa Git safe.directory toàn cục hoặc mở rộng quyền. Khi có quyền, gọi đúng wrapper đã kiểm chứng; nếu thiếu quyền, báo rõ một lần, không mặc định gửi lệnh SSH mỗi lượt.

## 0. Bắt buộc — định hướng mới từ 07/12/2026

Đọc [NEWSROOM_V1.md](NEWSROOM_V1.md), [NEWSROOM_LEGACY_MATRIX.md](NEWSROOM_LEGACY_MATRIX.md) rồi ROADMAP phần Newsroom và STATUS. **Newsroom NW01–13 đã merge PR #93 vào main `75b7bfc`, CI push 3/3 PASS; M01 mobile-first là yêu cầu giao diện tiếp theo của chủ dự án**, không làm UI04 theo hướng portal cũ. Bảo tồn source/DB nhưng gỡ các module cũ khỏi route/import/prefetch/link công khai, public API, discovery, sitemap và HTTP. Không phát hành bán phần, không phá CMS/auth/RBAC, không xóa dữ liệu. Giữ định hướng tin tức là trung tâm; chỉ phục hồi module archive nếu được duyệt riêng. Cập nhật tiến độ đúng evidence sau mỗi PR.

## Quy ước tích hợp main — chủ dự án xác nhận 08/12/2026

Mọi bản sửa/nâng cấp đã hoàn thành của Đô Thị Hòa Lạc phải được tích hợp vào `main` trong phạm vi công việc, không để PR hoàn thành treo chỉ vì chưa có yêu cầu merge riêng. Kiểm tra CI trên đúng HEAD, xử lý xung đột hoặc lỗi nếu có, sau đó merge và báo SHA, CI thực tế, lệnh cập nhật VPS. **Cập nhật theo chủ dự án ngày 09/12/2026:** với chỉnh sửa nhỏ, ít rủi ro về CSS, cỡ chữ, khoảng cách và trình bày giao diện, được merge main ngay khi hoàn thành code, không cần chờ toàn bộ CI kết thúc nếu không có lỗi đã biết và không vi phạm gate bắt buộc. Giữ CI và mọi kiểm thử hiện có, ghi rõ trạng thái thực tế; khi có lỗi phải xử lý, không bỏ test. Thay đổi nghiệp vụ, API/backend, DB, xác thực/bảo mật, hạ tầng và release vẫn theo cổng kiểm tra đầy đủ. Nếu thiếu quyền hoặc gate bắt buộc chưa đạt, ghi rõ blocker thay vì tuyên bố đã merge. Merge main không đồng nghĩa triển khai VPS; quy trình HOT ưu tiên từ 15/12 được mô tả ở đầu file, không chờ full CI cho bản thường được yêu cầu phát hành.

## 1. Ngữ cảnh dự án

- Repo: [hoanglamvu04/dothihoalac](https://github.com/hoanglamvu04/dothihoalac), website Đô Thị Hòa Lạc.
- Backend: Node.js/Express/Mongoose/MongoDB; frontend: React. Kiểm tra `package.json` và source thực tế trước khi kết luận chi tiết.
- `main` là nhánh tích hợp. PR #77 (WA-002/WA-005), #78 (Search P0/P1), #79 (Sprint 4–6), #80 (manual deploy) đã merge vào `main` ngày 24–25/11/2026.
- Có CI app + frontend + MongoDB 7 isolated E2E; CI PASS chưa thay thế staging và production acceptance.
- Tính năng X-HUB và saved-search alert mặc định **OFF**, không đọc `.env.example` để đoán `.env` của VPS.
- Đợt DTHL-F01 thêm `lastScanAttemptAt` và index không unique `saved_search_fair_scan_order` (`isActive:1,lastScanAttemptAt:1,_id:1`) để quét công bằng. **Cần 3 index vật lý** gồm 2 unique cũ và index xếp lịch mới. Thứ tự migration: backup → preflight read-only → xem duplicate/schema/index → DBA tạo index được duyệt → preflight read-only PASS → staging acceptance. Không tạo index tại production trong ChatGPT.

## 2. Quy trình bắt buộc cho ChatGPT khác

**Đầu phiên:**
1. Mở `AGENTS.md`, `luu-y-code/README.md`, `STATUS.md`, `ROADMAP.md`, `CHANGELOG.md` mới nhất.
2. Đọc `main` hiện tại, PR đang mở, CI kết quả trên **đúng SHA**, các issue tài liệu và mã liên quan. Nếu STATUS đã cũ, cập nhật nó.
3. Xác định task ID, phạm vi, checklist acceptance; ghi blocker nếu không có VPS/DB/approval. Không hỏi lại thông tin vốn đã có trong tài liệu.
4. Lập kế hoạch ngắn và code trên branch riêng khi phù hợp.

**Khi phát triển:**
- Giữ thay đổi nhỏ, ưu tiên sửa source hiện hữu; thêm test cho tình huống đúng/sai, bảo mật, RBAC, trường hợp riêng tư.
- Không sao chép PII, mật khẩu, cookie, API key, MongoDB URI, key X-HUB vào tài liệu hay commit.
- Nếu thay đổi theo yêu cầu người dùng ở `client/`, `server/`, `scripts/`, `.github/workflows/` hoặc root config: **sửa cùng commit/PR cả `luu-y-code/STATUS.md` và `luu-y-code/CHANGELOG.md`**. Kèm ROADMAP/HANDOFF nếu kế hoạch/quy trình thay đổi.
- Kiểm tra npm test, ESLint, build và MongoDB isolated theo phạm vi; không tuyên bố PASS trước khi có log.
- Thực thi GitHub actions/code tool theo quyền hiện có; đừng nói đã chạy trên VPS nếu chỉ có GitHub tool.

**Khi kết thúc:**
1. Ghi trong CHANGELOG: ngày, task ID, file chính, PR/commit, test chạy (có/không), số PASS/FAIL, hạn chế.
2. Ghi trong STATUS: SHA và CI hiện tại, task đang làm, phần mới hoàn thành, blockers, bước tiếp.
3. Ghi ROADMAP: trạng thái task và task tiếp theo; ưu tiên release gates trước tối ưu nâng cao.
4. Trả lời chủ dự án đường dẫn PR/commit, những gì làm được **thật**, những gì chưa chạy/được duyệt.

## 3. Các lệnh và giới hạn phát hành

Trong clone local:

```bash
git fetch origin
git checkout main
git pull --ff-only origin main
cd server
npm ci
npm test
node scripts/verify-discovery-indexes.mjs
node scripts/preflight-discovery-release.mjs
```

**Lưu ý:** 2 lệnh audit cuối yêu cầu `MONGO_URI` trỏ đúng DB cần audit, thao tác **chỉ đọc**; không chạy tùy tiện trên production. Các lệnh này **không tự tạo indexes**. Kiểm thử/sửa schema phải dùng DB staging đã có backup và phép rõ ràng.

Đối với frontend, kiểm tra version Node trong workflow, sau đó:

```bash
cd client
npm ci
npm run build
```

**GitHub merge khác VPS deploy (fallback lịch sử; ưu tiên SentinelX theo mục đầu file):** `.github/workflows/deploy-api.yml` chỉ chạy thủ công (GitHub Actions → Deploy Do Thi Hoa Lac VPS → Run workflow, nhập `DEPLOY_DTHL`). **Không tự chạy** bước này khi người dùng chỉ yêu cầu code/push `main`.

Không bật `SAVED_SEARCH_ALERTS_ENABLED=true`, `XHUB_WEB_ANALYTICS_ENABLED=true`, `XHUB_ANALYTICS_PULL_ENABLED=true` cho tới khi đọc và đáp ứng checklist release tương ứng.

## 4. Quy trình xử lý lỗi, rollback và hồ sơ quyết định

- Build/CI FAIL: ghi `BLOCKED` hoặc `IN_PROGRESS`, link run & job lỗi; sửa và chạy lại trên đúng commit; cập nhật STATUS/CHANGELOG.
- Merge conflicts: giữ đầy đủ feature và test của các nhánh, không ghi đè nguyên file nếu mất chức năng; so sánh từng diff.
- Trước thay đổi schema: lưu backup/restore drill, index audit + preflight, migration riêng, kế hoạch hồi phục.
- Bug production: tách sự thật production và nguồn code `main` đang chưa deploy; kiểm tra runtime/config thực và tính năng đang bật trước khi tác động.
- Quyết định kiến trúc quan trọng: thêm vào CHANGELOG và mô tả lý do, phương án thay thế, sự đánh đổi; điều chỉnh ROADMAP nếu cần.

## 5. Prompt mẫu để sử dụng với ChatGPT khác

```text
Bạn tiếp tục repository hoanglamvu04/dothihoalac.

TRƯỚC TIÊN đọc AGENTS.md và tất cả các file trong thư mục luu-y-code/.
Đối chiếu STATUS với main SHA mới nhất, các PR, GitHub Actions và source thực tế.
Chọn task ưu tiên trong ROADMAP rồi code, thêm kiểm thử và cập nhật
luu-y-code/STATUS.md + luu-y-code/CHANGELOG.md trong CÙNG PR/commit.
Nếu kế hoạch hoặc cấu hình thay đổi, cập nhật cả ROADMAP.md hoặc HANDOFF.md.
Đọc DTHL_SENTINELX_VPS_RUNBOOK.md; ưu tiên SentinelX HOT khi owner yêu cầu phát hành và wrapper riêng đã được cấp. Không tự cấp quyền, migration, bật X-HUB/analytics/alerts khi chưa nghiệm thu.
Cuối lượt trả lời commit, PR, kết quả test đúng SHA, phần còn chờ và task tiếp.
```

## 6. Những gì không được suy luận

- Không suy ra site đã deploy chỉ vì GitHub `main` mới.
- Không tự nhận mô hình ML hoặc perceptual hash đã được xây dựng khi chỉ có heuristic.
- Không suy ra tài khoản/cấu hình X-HUB đã có quyền đọc dữ liệu thật từ file ví dụ.
- Không coi check của CI trên MongoDB cô lập là kiểm tra DB staging/production.
- Không hứa tiếp tục code tự động ngoài cuộc trò chuyện nếu không có automation.

## 7. F07 — Search filter transport

Khi chỉnh trang `/tim-kiem`, dùng `client/src/utils/searchQueryParams.mjs` đưa các giá trị URL `days`, `propertyType`, `transactionType`, `minPrice`, `maxPrice`, `minArea`, `maxArea` vào `GET /api/v1/search`; chỉ gửi trường BĐS khi `type=property`. Đổi URL filters phải re-fetch API. CI frontend chạy `client/tests/searchQueryParams.test.mjs`. Trên staging cần kiểm tra kết quả lọc thật và thao tác mobile/keyboard.


## 8. F08 / OPS01 — UI và lệnh VPS chuẩn

- UI active filters: helper `client/src/utils/searchActiveFilters.mjs`; test `client/tests/searchActiveFilters.test.mjs`; không hiển thị bộ lọc BĐS ở tab khác. Xóa chip giữ query/area/type nhưng reset page; giá nhập triệu VND, API nhận VND.
- **VPS:** đường dẫn chính thức theo workflow `/var/www/dothihoalac`. Đọc [VPS_COMMANDS.md](VPS_COMMANDS.md).
- Lệnh lần đầu: `cd /var/www/dothihoalac && git pull --ff-only origin main && bash scripts/vps-update.sh --status`.
- Lần sau: `cd /var/www/dothihoalac && bash scripts/vps-update.sh --pull && bash scripts/vps-update.sh --status`.
- Script không chạy npm build, PM2 reload, migration hoặc deploy. Phải nghiệm thu R01–R04 trước khi chạy manual GitHub Actions `Deploy Do Thi Hoa Lac VPS` với `DEPLOY_DTHL`.
- Khi user yêu cầu "kéo lên VPS", phân biệt **đưa code lên GitHub** và **user SSH vào VPS chạy lệnh**. Không tuyên bố đã thay đổi VPS khi chưa có bằng chứng.

## UI01–UI03 — Urban Portal

- Token UI mới ở client/src/styles/tokens.css; tránh thêm global override; migrate từng route, không xóa CSS legacy chưa kiểm chứng.
- PrimaryNavigation được render trực tiếp trong SiteHeader; config public route/alias ở utils/portalNavigation.mjs. Không khôi phục portal/idle delay hoặc menu mobile trùng.
- HomeUrbanPortal.css chỉ dành cho trang chủ. Footer dùng SiteFooter.css mới và giữ XHubConsentControls/contact tracking; footer-mobile-final.css không còn global import.
- CI test portalNavigation; trước phát hành kiểm tra desktop/mobile và accessibility với dữ liệu thật trên staging. Không tự bật X-HUB hoặc deploy.

### Bàn giao NW01 08/12/2026

Đọc STATUS mới nhất, xác minh CI đúng PR #89 HEAD. Khi CI PASS, chuẩn bị staging riêng, áp dụng Nginx include được mô tả tại VPS_COMMANDS mục 7 và chạy scripts/check-newsroom-origin.mjs. Nghiệm thu mobile/desktop, login, article, comments/bookmarks, CMS/RBAC, consent X-HUB; kiểm kê media asset URL và CDN. Không đánh dấu STAGING_PASS nếu chưa có kết quả; không tự deploy production. Sau gate mới merge NW01 và triển khai NW02/NW03.

### NW02/NW03 — phát triển trên nhánh phụ thuộc (08/12/2026)

NW01 CI PASS tại 295294a nhưng staging chưa có. Chủ dự án yêu cầu tiếp tục code; dùng `feat/dthl-nw02-03-editorial-home-20261208` dựa trên PR #89, draft target main để CI thực thi. Không merge nhánh sau trước NW01 staging và tích hợp; sau khi #89 merge, rebase/retarget và xác nhận diff chỉ NW02/NW03. Menu và section dùng taxonomy active thật, đối chiếu seed slug; không chạy normalizeCategories/seed hoặc đổi slug trên VPS. Kiểm tra header scroll/keyboard, drawer/auth, 320–1440px và data loading/error trên staging.

**CI đã xác minh:** PR #90 code SHA `471a0a7` cả ba workflow PASS; chi tiết STATUS. Đợt tiếp theo NW04/NW05 sau khi đọc lại route/list/detail hiện hành. Chưa nghiệm thu browser/staging; không tuyên bố production PASS.

NW04–06: phát triển branch phụ thuộc #90; giữ gate NW01–03. NW04 URL filters dùng newsroomListing.mjs, area dùng chung ArticlesPage. NW05 phải giữ pending-preview authorization, editor markup/cover detection, comment/reaction and canonical; NW06 chỉ dùng viewCount thực, bài public và không trùng. Không merge/release khi chưa staging.

PR #91 target main for CI only, stacked on #90/#89. NW04–06 code: URL filters + reader + discovery. Verify exact head CI; ensure Nginx origin gate and previous PR staging/rebase before merging. View counts are cumulative request counts, not unique people or time-window trending. Related requires topic/title relevance; no unrelated fallback. Next NW07–09, no legacy restoration or destructive migration.

NW07: project profiles use /editorial-projects read-only projection and existing /tin-tuc?tag= chronology; manage_system user must choose editorialTagId, write editorialSummary, and allow isPublic. No source migration/auto-publication. Profile routes noindex until NW11 review. Old /projects API preserved for compatibility; new profile UI never calls it. PR #92 depends #91/#90/#89; no merge before staging.

NW08–09: optional article.presentation, photo/video need editor rights attestation and credit; video is canonical outbound link only (no native upload/iframe), legacy content not migrated. Newsroom overview is RBAC-protected; scheduler uses atomic bounded claims; existing scheduler flag remains unchanged. CMS uses UTC+07 and status-aware UI. Quality report remains advisory; audit added for metadata/content changes, not a complete audit of every Google Docs operation. PR #92 depends on #91/#90/#89, staging still blocked; next NW10–12. No production deploy.

**CI verified:** PR #92 combined code SHA fa426c4 all workflows PASS (47966515334/47966515318/47966515441). NW07/08 also independently PASS. Next NW10–12, then NW13; retain staging/rebase gates and document limitations. Do not mark production PASS.


## Newsroom NW13 release handoff (08/12/2026)

Đọc [NEWSROOM_RELEASE_CHECKLIST.md](NEWSROOM_RELEASE_CHECKLIST.md) trước khi chọn PR #93 làm ứng viên release. Đây là candidate xếp chồng NW01–13, chưa merge/deploy; kiểm tra base/head mới, CI đúng SHA, staging và rollback trước khi xin duyệt. Không khôi phục public API legacy để giải quyết lỗi client. Không chạy test fixture với DB/VPS production.

NW13 baseline a900e09: application run 47969502336 failed only Chromium (4 mobile/tablet widths; desktop 2 passed). Fix uses actual drawer close button and tests keyboard focus/Escape; validate new candidate CI. Do not mark release ready or bypass staging/origin gate.

**Kết quả mới nhất 08/12/2026:** Runtime candidate `2718654115ca1b542c8e6578de3cf808c2d3feee`: [Code Notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106275), [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106290), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106160) all PASS. Application jobs 4/4 PASS: frontend unit 70/70; backend 106 PASS, 1 SKIP; MongoDB E2E 31/31 and read-only audit/preflight PASS; VPS helper 7/7 and disposable Nginx archive PASS; [Chromium](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106160/job/147157135650) all six widths PASS (7/7 Node test entries including parent); production build PASS. Largest JS chunk gzip 122707 bytes (not real CWV).
Không tiếp tục phát triển NW14. Nghiệm thu staging/origin trước merge; nếu thiếu môi trường, báo BLOCKED và chuyển runbook cho người vận hành. Kiểm tra HEAD mới nhất; docs-only follow-up không thay mã nguồn đã kiểm thử. Không tự deploy production.

## Mobile V2 — M01 (08/12/2026)
Chủ dự án chỉ học bố cục thẻ tin lớn vuông góc 90° từ mẫu Hà Nội Mới, không copy menu/logo/banner. Giữ nhận diện Đô Thị Hòa Lạc. Điện thoại <=760px trước: card 3:2 toàn cột, headline trước meta/sapo, không bóng; taxonomy thật, menu và dock bốn mục, media nếu tồn tại (fallback Hồ sơ dự án), không chồng account/auth/editor. Main trước M01 là 75b7bfc. CI mới chưa xác minh; test iOS/Android thật sau CI và trước khi chốt desktop. Không sử dụng ảnh/news giả trong mockup làm dữ liệu thật.

M01.1: mobile listing correction after owner screenshot. Shared header category rail only on phone; local category rail retained desktop. Search and filters in one expandable panel; /tim-kiem without query opens it through router state, not a new indexable URL. Current category/sort not counted as extra filters; mobile clear preserves context. Keep existing card geometry and archive scope. CI pending; see STATUS.

OPS03: recurring dirty tracked sitemap after frontend deploy is a generated-artifact issue, not a reason to weaken safe_pull. New client/deploy.sh isolates sitemap generation via SITEMAP_OUTPUT_DIR and verifies next dist before swap; test success/failure. Check CI and VPS source diff, don't delete unrelated tracked/untracked files.

M01.6: commune carousel is frontend only, using existing /articles?area=...&page=...&limit=...&publishedTo=... and real active taxonomy. No new environment variables or migrations. Initial limit=10/page=1 then limit=2/page=6 onwards. Each section activates near viewport, retains loaded data and dedupes. Missing taxonomy requires CMS review; do not invent slugs. Combined M01.5/M01.6 PR #101 must pass browser CI and be merged before VPS frontend deploy.

M01.7: use `server/scripts/ensure-newsroom-communes.mjs` (dry-run default, explicit --apply) or the protected CMS area panel; fixed nine-area catalog, preserve existing IDs/types and article relations. Hòa Lạc functional zone and Thạch Thất district may coexist with separate communes. Missing rows only are inserted; blocked rows need operator review. No startup writes or whole-system production seed. Deploy backend and frontend; verify actual catalog and old article assignments before claiming production acceptance.
