# Hướng dẫn bắt buộc cho AI/ChatGPT/Codex làm việc với DTHL

**Đây là quy ước làm việc trong repository `hoanglamvu04/dothihoalac`.** Thư mục chuẩn quản lý tiến độ là [`luu-y-code/`](luu-y-code/README.md) (tên hiển thị: **LƯU Ý CODE**).

## Quy trình vận hành mới — SentinelX / HOT (15/12/2026)

**Chủ dự án yêu cầu áp dụng mô hình X-HUB cho riêng Đô Thị Hòa Lạc:** đọc [DTHL_SENTINELX_VPS_RUNBOOK.md](luu-y-code/DTHL_SENTINELX_VPS_RUNBOOK.md) trước khi kiểm tra/phát hành VPS. Quy trình mặc định cho nâng cấp thông thường đã được yêu cầu phát hành: code → GitHub → main → SentinelX HOT → xác minh build/API/website → sửa lỗi trên GitHub nếu cần. Không yêu cầu người dùng mở SSH khi SentinelX có đủ quyền. Không mặc định quyền X-HUB áp dụng sang DTHL.

- VPS label hiện tại `xhub-vps` (xác minh lại live), checkout `/var/www/dothihoalac`, PM2 riêng `dothihoalac-api`, website `https://dothihoalac.vn`. Ngày 15/12: SentinelX online, HTTP home/API/articles 200, nhưng **chưa có DTHL wrapper hoặc sudoers cho DTHL**; quyền chỉ đọc đủ cho kiểm tra HTTP. Không gọi `xhub-agent deploy` để phát hành DTHL, không tự cấp quyền/sửa allowlist. Đọc blocker và điều kiện mở gate trong runbook.
- HOT: không bắt chờ toàn bộ CI hoặc chạy lại suite dài mỗi lần chỉnh sửa thông thường. Giữ các workflow/test hiện tại và required checks thật; không tắt, bypass hoặc báo PASS khi chưa chạy. Sửa lỗi đã biết, dùng kiểm tra ngắn phù hợp. Với DB/index, auth/RBAC, bảo mật, hạ tầng hoặc thay đổi rủi ro cao, giữ gate riêng và xin duyệt phạm vi trước khi phát hành.
- Chỉ deploy main đúng SHA, thông qua wrapper DTHL được admin cấp quyền rõ ràng và đã nghiệm thu. Bảo toàn Git clean/fast-forward, build, backup/rollback, health và origin checks. Không tự migration/index/seed, đổi quyền, Nginx, .env, PM2 app/site khác. Full-stack HOT còn phải xác minh rollback đồng bộ và không có schema/index mutation ngoài ý muốn.
- Báo SHA GitHub, SHA thực sự phát hành (frontend/backend riêng nếu khác), build/exit code, API/website, test PASS/FAIL/NOT_RUN, rollback nếu có và blocker. Git HEAD hoặc HTTP 200 riêng lẻ không chứng minh bản mới đang chạy. Sửa tài liệu thuần túy không cần deploy. Quy tắc này thay thế yêu cầu SSH/CI đầy đủ cho bản HOT thông thường trong ghi chú cũ, không thay thế gate bảo mật hay quyền OS.

## Định hướng sản phẩm hiện hành (bắt buộc)

Từ 07/12/2026, **DTHL NEWSROOM V1** là hướng phát triển chính thức thay cho Urban Portal đa dịch vụ. Đọc trước [NEWSROOM_V1](luu-y-code/NEWSROOM_V1.md) và [NEWSROOM_LEGACY_MATRIX](luu-y-code/NEWSROOM_LEGACY_MATRIX.md), sau đó đọc ROADMAP mục Newsroom. Không tự tiếp tục UI04–UI13 cũ.
Giữ source và dữ liệu legacy; loại route/import/link/public API/discovery/sitemap theo NW01, không xóa dữ liệu hoặc chỉ ẩn CSS. Chưa nghiệm thu NW01 thì không tự phát hành runtime chuyển đổi.

## Trước khi sửa code

1. Đọc lần lượt [README](luu-y-code/README.md), [STATUS](luu-y-code/STATUS.md), [ROADMAP](luu-y-code/ROADMAP.md), [HANDOFF](luu-y-code/HANDOFF.md), [VPS_COMMANDS](luu-y-code/VPS_COMMANDS.md) và các mục mới nhất của [CHANGELOG](luu-y-code/CHANGELOG.md).
2. Kiểm tra `main`, PR đang mở, CI, tài liệu và source thực tế; **không coi STATUS là dữ liệu chạy thời gian thực**. Xác minh thông tin có thể đã đổi từ ngày ghi nhận.
3. Chọn đúng task ID trong ROADMAP hoặc tạo task ID mới; ghi rõ điều kiện hoàn thành, rủi ro và thành phần bị ảnh hưởng trước khi bắt đầu.
4. Không ghi secrets, API key, token, dữ liệu người dùng hay thông tin nhạy cảm vào commit/tài liệu/log.

## Trong và sau mỗi thay đổi

- Giữ nguyên CMS, CRM, login, RBAC và các tích hợp đang hoạt động trừ khi nhiệm vụ yêu cầu.
- Khi một PR có thay đổi dưới `client/`, `server/`, `scripts/`, `.github/workflows/` hoặc cấu hình root: **phải cập nhật trong cùng PR cả `luu-y-code/STATUS.md` và `luu-y-code/CHANGELOG.md`**. Workflow **Code Notes Gate** kiểm tra quy tắc này.
- Sửa `luu-y-code/ROADMAP.md` khi thay đổi kế hoạch/phạm vi/ưu tiên; sửa `luu-y-code/HANDOFF.md` khi quy trình, lệnh chạy, cấu hình hay điểm bàn giao thay đổi.
- Ghi đúng trạng thái `TODO`, `IN_PROGRESS`, `CODE_DONE`, `CI_PASS`, `BLOCKED`, `STAGING_PASS`, `PRODUCTION_PASS`; **CI_PASS không đồng nghĩa đã deploy**. Cung cấp commit, PR và link CI làm chứng cứ.
- Với HOT thông thường, kiểm tra phù hợp và không chờ toàn bộ CI; giữ required checks và gate rủi ro cao theo quy trình mới. Ghi kết quả **thực tế**, không tự suy đoán PASS.
- Khi hoàn thành, bàn giao ngắn gọn: đã thay đổi gì, commit/PR, test thực tế, phần chưa xong, và chính xác bước tiếp theo.

## Cổng an toàn môi trường

- `main` **không tự deploy VPS**: workflow `.github/workflows/deploy-api.yml` là fallback thủ công. Bản phát hành được chủ dự án yêu cầu ưu tiên SentinelX khi đủ quyền; không deploy chỉ vì sửa tài liệu hoặc yêu cầu chỉ push code.
- Đường dẫn VPS được xác nhận từ workflow: `/var/www/dothihoalac`. Xem `luu-y-code/VPS_COMMANDS.md`; script `scripts/vps-update.sh` chỉ có pull/diagnostics/preflight, tuyệt đối không reload/deploy.
- Luồng saved-search alerts phải qua preflight MongoDB/staging trước khi bật `SAVED_SEARCH_ALERTS_ENABLED`.
- WA-002/WA-005 X-HUB phải có consent hợp lệ, nghiệm thu nguồn và secret cấu hình server; giữ cờ tính năng mặc định tắt nếu chưa đủ điều kiện.
- Không đánh dấu nghiệm thu staging hoặc production nếu chưa có bằng chứng trên môi trường tương ứng.

## Dành cho ChatGPT phiên khác

Khi nhận yêu cầu mới, **mở `AGENTS.md` và toàn bộ `luu-y-code/` trước, rồi mới code**. Các file này là tài liệu bàn giao do repository lưu giữ, không phải bộ nhớ cá nhân của phiên chat trước. Nếu tài liệu mâu thuẫn với source/CI hiện hành, kiểm tra và sửa tài liệu thay vì làm theo thông tin lỗi thời.
