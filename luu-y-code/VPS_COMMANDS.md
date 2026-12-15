# VPS — Lệnh cập nhật mã nguồn Đô Thị Hòa Lạc

**Đường dẫn VPS theo workflow deploy của repo:** `/var/www/dothihoalac`  
**Repository:** `hoanglamvu04/dothihoalac`  
**PM2 backend mặc định:** `dothihoalac-api`  
**Website:** https://dothihoalac.vn/

> **Cập nhật 15/12/2026:** SentinelX kết nối được VPS label `xhub-vps`; ưu tiên [DTHL_SENTINELX_VPS_RUNBOOK.md](DTHL_SENTINELX_VPS_RUNBOOK.md) thay cho yêu cầu SSH. Quyền DTHL hiện chỉ đủ kiểm tra HTTP, chưa có wrapper deploy riêng. Các lệnh bên dưới là fallback cho quản trị viên có quyền, không phải lệnh tự động qua agent. Không sử dụng quyền X-HUB để deploy DTHL. HOT thông thường không cần đợi toàn bộ CI, nhưng giữ build, safety gates, backup/rollback và kiểm tra HTTP/API. Bản sửa docs này không triển khai VPS.

## 1. Lệnh lần đầu — kéo code, xem trạng thái

Dán trên terminal SSH của VPS:

```bash
cd /var/www/dothihoalac && git pull --ff-only origin main && bash scripts/vps-update.sh --status
```

Lệnh chỉ cập nhật **source** và kiểm tra SHA/PM2/API readiness. **Không build**, **không restart/reload**, **không tạo MongoDB index**, **không sửa Nginx, .env hoặc dữ liệu**. Nếu Git báo local changes/conflict, đọc `git status`; không dùng `git reset --hard` bừa bãi.

## 2. Từ lần thứ hai — helper cập nhật an toàn

```bash
cd /var/www/dothihoalac && bash scripts/vps-update.sh --pull && bash scripts/vps-update.sh --status
```

Helper chỉ fast-forward branch main. Nó từ chối chạy nếu thư mục khác `/var/www/dothihoalac`, remote không phải `hoanglamvu04/dothihoalac`, đang ở branch khác main hoặc có thay đổi tracked chưa commit. Nó không triển khai production.

## 3. Kiểm tra MongoDB chỉ đọc (sau backup và xác minh server/.env)

```bash
cd /var/www/dothihoalac && bash scripts/vps-update.sh --preflight
```

Lệnh này chạy `server/scripts/preflight-discovery-release.mjs` (read-only), chỉ kiểm tra index và số nhóm bản ghi trùng, không tạo/sửa index và không in connection URI. Trước khi bật alerts phải có **hai unique indexes** và **saved_search_fair_scan_order**, với số nhóm trùng bằng 0. PASS trên CI không thay thế PASS trên staging/VPS.

## 4. Khi nào website thật thay đổi?

Kéo code không đồng nghĩa website đang chạy bản mới. Backend PM2 có thể vẫn chạy mã nguồn nạp từ trước và frontend Nginx vẫn phục vụ `client/dist` cũ.

**Sau khi đã nghiệm thu staging, database preflight, backup/restore và approval phát hành**, dùng workflow deploy thủ công hiện có trong GitHub:

GitHub → Actions → **Deploy Do Thi Hoa Lac VPS** → Run workflow → nhập `DEPLOY_DTHL`.

Workflow thực hiện build/restart qua `server/deploy.sh`, `client/deploy.sh` và kiểm tra readiness/smoke. Helper `scripts/vps-update.sh` **cố ý không có chế độ --deploy** để tránh cập nhật production khi chưa nghiệm thu.

## 5. Lệnh tra cứu khi có lỗi

```bash
cd /var/www/dothihoalac && git rev-parse --short HEAD
pm2 describe dothihoalac-api
curl -fsS --max-time 8 http://127.0.0.1:5000/api/v1/health/ready
```

Không in `server/.env`, token, cookie hay URI MongoDB vào tin nhắn/log. Chỉ restart process DTHL khi được phép; không restart các dự án khác trên cùng VPS.

## 6. Quy tắc tiếp tục phát triển

Khi nâng cấp code phải cập nhật `luu-y-code/STATUS.md` và `luu-y-code/CHANGELOG.md` cùng PR; khi thay đổi kế hoạch hoặc cách triển khai, cập nhật `ROADMAP.md`, `HANDOFF.md` và file VPS này.

## 7. NEWSROOM V1 — origin gate NW01 (không tự động cài trên VPS)

Repo chưa chứa vhost Nginx đang chạy; không giả định tên file /etc/nginx/sites-enabled. Sau khi được duyệt, trên **staging riêng**: người vận hành sao lưu vhost DTHL và kiểm tra `sudo nginx -T` tại máy (không gửi toàn bộ cấu hình/bí mật lên chat). Thêm dòng sau vào server block phục vụ SPA DTHL, trước các rewrite/SPA fallback, không vào server block site khác:

```nginx
include /var/www/dothihoalac/deploy/nginx/newsroom-archive.inc;
```

Đường dẫn staging phải là checkout của chính staging, không trỏ sang production. File include chỉ return HTTP 410 cho route archive và generic static slug không allowlist; không đụng API, assets, CMS hoặc route tin. Kiểm tra `sudo nginx -t` trước reload; nếu thất bại hoàn nguyên vhost từ backup, không reload. Với approval staging mới `sudo systemctl reload nginx`. Kiểm tra CDN không cache HTML 200 cũ; không purge toàn CDN tùy tiện.

Sau khi staging đã chạy đúng SHA và có bài viết thật, chạy read-only từ checkout:

```bash
node scripts/check-newsroom-origin.mjs https://STAGING-DTHL-HOST --canonical=https://dothihoalac.vn
```

Thay hostname bằng URL staging thật; nếu sitemap staging canonical theo staging thì bỏ --canonical; nếu API riêng thêm --api=https://API-STAGING/api/v1/. Script kiểm tra HTTP 404/410 (kể cả encoded/case/HEAD), route giữ lại, API archive, bài viết thật, sitemap tổng và split. Không gọi production deploy chỉ để test. Nghiệm thu thêm browser/auth/admin và asset URL audit; nếu còn lỗi không merge. Sau khi được duyệt release, áp dụng vhost production tương ứng và chạy cùng smoke với https://dothihoalac.vn; khôi phục vhost + release trước nếu lỗi. Không chạy script deploy frontend-only cho thay đổi NW01 full-stack.

**Gate CI/deploy (C.3):** workflow `deploy-api.yml` kiểm tra origin-only trước restart backend và smoke đầy đủ sau build. Người vận hành cần chuẩn bị origin include đúng vhost và nghiệm thu staging trước khi dispatch; triển khai trong cửa sổ bảo trì có rollback đã duyệt. Workflow không tự rollback toàn bộ backend/Nginx nếu smoke cuối fail, phải rollback phối hợp theo runbook.

## 8. OPS03 — Tránh sitemap làm Git pull thất bại

Script `client/deploy.sh` mới sinh sitemap trong thư mục tạm, xác minh và chép vào dist chưa phát hành, không sửa client/public/sitemap.xml. Nếu VPS đang chạy script cũ, kiểm tra `git status --short --untracked-files=no`; chỉ khi xác nhận sitemap bị thay đổi do build mới dùng `git restore --worktree -- client/public/sitemap.xml`, sau đó pull qua helper. Không khôi phục các file khác hoặc xóa database. Build thủ công npm run build không qua deploy.sh vẫn có thể ghi vào public; chỉ dùng deploy.sh cho cập nhật giao diện production. Refresh sitemap riêng vẫn dùng scripts/refresh-sitemap-production.sh.

## M01.7 — Kiểm tra và bổ sung danh mục 9 xã

Sau khi pull đúng main và cài dependencies backend theo deploy.sh, tại `/var/www/dothihoalac/server`:

```bash
npm run taxonomy:communes
```

Mặc định chỉ đọc DB thực được cấu hình MONGO_URI. Xem ready/missing/blocked. Sau khi xác nhận đúng DB và các thay đổi dự kiến, dùng:

```bash
npm run taxonomy:communes -- --apply
```

Chỉ thêm xã còn thiếu, giữ ID, slug, metadata, bài viết cũ. Nếu báo blocked, xử lý riêng mục inactive/hidden/ambiguous/conflict trong CMS; nếu thiếu unique slug index, dừng và kiểm tra, không tự sửa index. Không dùng seed toàn hệ thống trên production. Có thể thay lệnh apply bằng Admin → Phân loại → Khu vực → Bổ sung xã còn thiếu sau khi triển khai backend/frontend mới. Reload taxonomy và nghiệm thu trang chủ, các link /khu-vuc/:slug và gán bài viết. Không tự migrate bài cũ theo tên.
