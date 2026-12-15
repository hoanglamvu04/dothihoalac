# Đô Thị Hòa Lạc — SentinelX VPS runbook (15/12/2026)

> Nguồn vận hành hiện hành cùng AGENTS.md và luu-y-code/HANDOFF.md. Áp dụng riêng cho DTHL. X-HUB là mô hình tham khảo, không phải nguồn quyền triển khai của DTHL.

## 1. Phạm vi và trạng thái đã kiểm chứng

- Repository: `hoanglamvu04/dothihoalac`; branch `main`; website `https://dothihoalac.vn`.
- VPS: SentinelX label `xhub-vps` online, operational=true (15/12/2026); một host đang hoạt động. Luôn kiểm lại label và host_id qua sentinel_list_hosts trước mỗi phiên; không tự đổi default host hoặc label.
- Checkout DTHL: `/var/www/dothihoalac`. PM2 app theo repo: `dothihoalac-api`. API readiness: `http://127.0.0.1:5000/api/v1/health/ready`. Xác minh lại khi có quyền status DTHL; không suy đoán cấu hình .env.
- Kết quả read-only 15/12: agent user `sentinelx`; checkout/.git/client/server root:root; Git rev-parse bị từ chối dubious ownership; DTHL local readiness HTTP 200, public home HTTP 200, /api/v1/articles?limit=1 HTTP 200.
- **DEPLOY_BLOCKED / READ_ONLY_OK:** `/usr/local/sbin/dthl-agent` chưa hiện diện; sudo -n -l với status/deploy-frontend/deploy-full trả command not found. Không xác nhận được runtime SHA. Chưa cài wrapper, chưa cấp thêm sudo, không deploy trong phiên ghi tài liệu. Không giả định wrapper X-HUB có quyền DTHL.
- GitHub main lúc kiểm tra: `fa13d541cfb85337470320c5809cce5ad29511cc`, M02 đã merge, CI push Code Notes 49258295200 và application 49258295198 đều PASS. Đây là evidence GitHub, không phải release VPS.

## 2. Quy trình owner chốt

Code → GitHub → main → SentinelX HOT (khi đủ quyền) → kiểm tra build, API, website và phiên bản → vá lỗi nếu cần.

Không yêu cầu mở SSH/máy tính cho thao tác có thể thực hiện an toàn qua SentinelX. Không mặc định chạy hoặc chờ toàn bộ CI mỗi lượt sửa thông thường. Các workflow hiện hành giữ nguyên; không bỏ required checks, không bypass lỗi đã biết. HOT có thể có test NOT_RUN hoặc CI đang chạy. Đợt thay đổi dữ liệu/schema/index, auth/RBAC, secret, hạ tầng, quyền hoặc rủi ro cao phải có gate riêng, backup/preflight và duyệt phạm vi. Không tự chạy migration/seed/index repair hoặc bật feature flags.

Chỉ deploy code đã vào origin/main, xác minh SHA và không có thay đổi tracked/untracked xung đột. Không tự deploy khi chỉ ghi tài liệu hoặc owner yêu cầu chỉ đưa code lên GitHub. Giữ build, backup/rollback, origin policy, readiness và dữ liệu thật; nếu lỗi dừng/rollback, sửa trên GitHub, không patch tùy tiện production. Không mở lại route/API legacy để làm monitor xanh.

## 3. SentinelX hiện dùng được ngay: kiểm tra chỉ đọc

1. Gọi `sentinel_list_hosts({})`; chọn host operational=true có label xhub-vps. Nếu không có, báo nguyên nhân kết nối/slot/quyền theo output, không enroll máy mới.
2. Gọi `sentinel_script_run` với host_id chính xác, interpreter=bash, sudo=false, nội dung chỉ đọc sau đây:

```bash
set -u
curl -sS -o /dev/null -w 'local_ready_http=%{http_code}\n' --max-time 8 http://127.0.0.1:5000/api/v1/health/ready
curl -sS -L -o /dev/null -w 'home_http=%{http_code}\n' --max-time 10 https://dothihoalac.vn/
curl -sS -L -o /dev/null -w 'articles_http=%{http_code}\n' --max-time 10 'https://dothihoalac.vn/api/v1/articles?limit=1'
```

Chỉ kiểm tra HTTP 200 là liveness/readiness, không chứng minh deploy thành công hay đúng phiên bản. Nếu cần kiểm tra thêm, dùng endpoint read-only thuộc DTHL; không in .env/cookie/token/PII, không tác động app khác. Không suy ra PM2 root state từ user sentinelx.

## 4. Gate cần admin cấp một lần — CHƯA CÀI ĐẶT

Đề xuất wrapper root-owned cố định `/usr/local/sbin/dthl-agent` với sudoers exact command/argument cho Linux principal sentinelx. Đây là **hợp đồng dự kiến**, chưa có executable hoặc quyền trên VPS; không gọi lệnh deploy dưới đây trước khi admin cung cấp, review và xác nhận thực tế.

| Action dự kiến | Phạm vi |
| --- | --- |
| status | Chỉ đọc Git SHA/dirty state, release frontend/backend SHA nếu có, PM2 dothihoalac-api, readiness/HTTP. Không in secrets. |
| fetch | Chỉ fetch origin/main DTHL, không build/restart hoặc tự reset. Chỉ cấp riêng nếu cần. |
| deploy-frontend | Fast-forward main sạch, build và verify sitemap bằng client/deploy.sh; không restart backend. Chỉ khi diff kể từ bản thực tế là frontend/compatible; nếu backend thay đổi, dừng. |
| deploy-full | Chỉ DTHL backend + frontend, giữ schema/index/DB và rollback phối hợp; cần review và nghiệm thu riêng trước khi cấp. |

Không cấp sudo ALL, arbitrary shell/command/args, không ghi sửa wrapper bởi agent, không dùng xhub-agent, không sửa allowlist/chmod/chown/safe.directory toàn cục để lách lỗi. Không cấp quyền chỉ vì plugin online. Admin xác định đúng owner, PM2 home, remote, đường dẫn thực, lock tránh deploy đồng thời với sitemap refresh/workflow, kiểm tra sudoers bằng visudo và chỉ cấp các action thực sự đã được duyệt. Agent không tự cài/cấp quyền. Không mượn secret hoặc workflow SSH của dự án khác. Nếu cần một thao tác quản trị để provision, thông báo rõ lý do; không yêu cầu người dùng SSH trong các lượt sau khi wrapper được nghiệm thu.

## 5. Sau khi wrapper DTHL được cấp và kiểm chứng

- Xác nhận host online + quyền lệnh cụ thể bằng status read-only. Cố định repo/branch/domain/PM2, xác minh target main SHA, release đang chạy, clean state và backup/rollback khả dụng. Không có wrapper hoặc quyền bị từ chối thì STOP.
- Khi owner yêu cầu release, chọn frontend/full theo diff so với release thực tế, không dựa vào HEAD Git nếu runtime khác. Với exact wrapper đã nghiệm thu, dùng sentinel_script_run (sudo=false), gọi `sudo -n /usr/local/sbin/dthl-agent deploy-frontend` hoặc action full đã được cấp đúng tên. Đây là ví dụ theo hợp đồng dự kiến, không phải lệnh đã khả dụng.
- Giữ helper `scripts/vps-update.sh --pull` (fast-forward, refuse dirty checkout); `client/deploy.sh` build vào staging dist, verify sitemap và swap/rollback smoke. `server/deploy.sh` có cơ chế đổi dependencies, restart đúng app, readiness, rollback phụ thuộc PREVIOUS_COMMIT. Chưa có wrapper tích hợp rollback đồng bộ frontend/backend và release manifest; không coi các script này là hệ thống HOT hoàn chỉnh. Mongoose connect hiện tại không đặt autoIndex=false rõ ràng; full-stack cần audit startup/index/DB side effects trước khi cấp quyền, không tự đổi config production.
- Cần có release marker frontend/backend (SHA thực sự được build/chạy, không chỉ Git HEAD); nếu chưa có thì báo rõ giới hạn xác minh, không gọi /release.json hoặc /api/version của X-HUB như thể DTHL đã hỗ trợ. Không tuyên bố exact runtime SHA nếu không có evidence. Frontend-only không thay đổi backend SHA.
- Build/deploy job phải có exit code 0, đúng target SHA, API ready, public home/articles HTTP 200 và smoke phù hợp (`node scripts/check-newsroom-origin.mjs https://dothihoalac.vn` khi gate origin đã nghiệm thu); kiểm tra sitemap nếu thay đổi SEO. Nếu lỗi thì dừng, thu log không chứa bí mật, rollback theo plan, verify lại. Không khởi động lại toàn bộ PM2 hoặc Nginx. Không chạy lại nếu job còn running; kết quả job nền phải được đọc từ notifications trước khi báo thành công.

## 6. Fallback hiện tại

[VPS_COMMANDS.md](VPS_COMMANDS.md) và workflow `.github/workflows/deploy-api.yml` là đường dẫn thủ công cho operator có quyền và approval. Workflow cũ dùng reset --hard và origin gate; không tự dispatch để thử quyền hoặc thay đổi permissions. Ưu tiên helper fast-forward. Không tự sửa ownership để chạy deploy.sh bằng sentinelx. Việc deploy thực tế vẫn blocked đối với agent khi chưa có quyền riêng.

## 7. Mẫu báo cáo và bàn giao

- Commit GitHub + target runtime SHA frontend/backend, before/after nếu có.
- Mode: HOT hoặc FULL QA; CI PASS/FAIL/PENDING/NOT_RUN theo evidence.
- Build/exit code, PM2 DTHL, API readiness, public home/articles, origin/sitemap nếu liên quan; rollback và lỗi thực tế.
- Trạng thái phân biệt CODE_MERGED, CI_PASS, READ_ONLY_OK, DEPLOY_BLOCKED, PRODUCTION_PASS (chỉ khi xác minh).
- Mỗi lần thay đổi code/quy trình: cập nhật STATUS + CHANGELOG; roadmap/handoff khi đổi scope. Không ghi secrets. Chỉ đổi tài liệu không cần phát hành lại site.
