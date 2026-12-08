# DTHL Newsroom V1 — Checklist phát hành NW01–13

08/12/2026 | PR #93 (draft, gồm các thay đổi xếp chồng NW01–13). Không coi CI là production acceptance.

## 1. Candidate và CI

- [ ] Kiểm tra HEAD main, base PR #93, toàn bộ diff; không merge từng đợt nếu có thể mở lại legacy/API hoặc mất route tin. Nếu main thay đổi, tích hợp trên branch candidate rồi chạy lại tất cả CI.
- [x] Xác minh trên runtime SHA `2718654`: Runtime candidate `2718654115ca1b542c8e6578de3cf808c2d3feee`: [Code Notes](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106275), [frontend](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106290), [application](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106160) all PASS. Application jobs 4/4 PASS: frontend unit 70/70; backend 106 PASS, 1 SKIP; MongoDB E2E 31/31 and read-only audit/preflight PASS; VPS helper 7/7 and disposable Nginx archive PASS; [Chromium](https://github.com/hoanglamvu04/dothihoalac/actions/runs/47971106160/job/147157135650) all six widths PASS (7/7 Node test entries including parent); production build PASS. Largest JS chunk gzip 122707 bytes (not real CWV). Recheck current HEAD checks before merge.
- [x] Sửa lỗi mobile drawer, giữ kiểm thử sáu viewport và các assertions; không bỏ gate. Fixture không dùng dữ liệu/thông tin đăng nhập production.

## 2. Staging thực — chưa thực hiện

- [ ] Có staging domain/API và DB riêng, môi trường/role test không chứa dữ liệu mật. Backup DB/files theo quy trình hiện hành; ghi SHA đang chạy, cấu hình Nginx trước đó, kiểm tra khả năng restore trên staging.
- [ ] Kiểm tra DNS/TLS, healthz/ready, config SMTP/storage/Google Docs/X-HUB consent. Không thay secret, không bật Google News hoặc analytics tự ý.
- [ ] Build/deploy candidate vào staging theo hướng dẫn VPS hiện có và cấu hình origin archive. Chạy `sudo nginx -t` trước reload; giữ bản backup cấu hình.
- [ ] Chạy `node scripts/check-newsroom-origin.mjs https://<staging-host> --canonical=https://dothihoalac.vn --api=https://<staging-api>/api/v1/` (thay placeholder bằng host staging thực, kiểm tra hướng dẫn script). Kiểm tra 410/404 HTTP thực cho legacy, không chỉ SPA 404; URL tin/chuyên mục giữ hoạt động, sitemap loại URL archive. Không chạy mutation thử vào production.
- [ ] Kiểm thử browser trên staging: 6 viewport, thiết bị iOS/Android thật, header/mobile menu, home, filter/search/pagination, article/fallback/longform, profile, saved articles, auth và thông báo. Thử empty/error/loading; keyboard focus, contrast và zoom 200%. So sánh performance bundle, LCP/CLS/INP và request thật với baseline; không tuyên bố cải thiện nếu chưa đo.
- [ ] RBAC staging: guest/member/editor/reviewer/publisher/admin; bài nháp/private/preview noindex; CMS tạo/sửa/review/publish/schedule/feature, đồng bộ Docs; source review/correction, audit, chống approve lại, archive mutation không hoạt động. Xác minh raw /projects public bị đóng và admin tracker/read lịch sử vẫn hợp lệ. Đánh giá client ngoài repo dùng API /projects trước phát hành.
- [ ] Kiểm tra taxonomy và media thực; chỉ hồ sơ dự án đã chọn được công khai; không tự cấp quyền sử dụng ảnh/video/nguồn cũ. Sitemap thực dùng source API staging phù hợp, xác minh canonical/news schema và Google Search Console sau release; Google News opt-in chỉ khi chủ dự án xác nhận điều kiện pháp lý/nguồn. Không đảm bảo được lập chỉ mục.

## 3. Phê duyệt, phát hành và rollback

- [ ] Chủ dự án duyệt staging và phạm vi nghỉ module cũ, quyết định merge toàn candidate. Không tự merge/deploy trong phiên chưa nghiệm thu. Lưu release SHA trước/sau và backup manifest, CI evidence, biên bản staging trong STATUS/CHANGELOG.
- [ ] Deploy theo quy trình VPS hiện hành, kiểm tra Nginx/TLS, PM2 API, health, origin, sitemap và smoke production chỉ đọc. Kiểm tra log lỗi sau release; không khởi chạy migration xóa dữ liệu.
- [ ] Nếu lỗi nghiêm trọng, dừng rollout, phục hồi đồng bộ frontend/backend/Nginx từ bản release trước đã kiểm chứng, giữ nguyên DB (không ghi đè backup lên dữ liệu phát sinh). Chỉ phục hồi DB nếu có kế hoạch riêng được duyệt và hiểu RPO. Lưu ý rollback về portal cũ có thể tái công khai legacy: giữ origin deny policy khi cần, đánh giá tương thích trước khi bật lại. Kiểm tra health, HTTP, API, auth, sitemap và ghi incident. Không force reset hoặc xóa dữ liệu tự động.

Trạng thái hiện tại: NW01–13 CODE_DONE, runtime candidate `2718654` CI_PASS; STAGING_BLOCKED, chưa merge/production. Mốc main đã đối chiếu 5c4b1b4, candidate behind 0; kiểm tra lại base/HEAD và review toàn diff trước release. Đây là checklist, không phải chứng nhận nghiệm thu.
