# DTHL NEWSROOM V1 — Định hướng sản phẩm chính thức

**Chốt với chủ dự án: 07/12/2026 (UTC+07).**  
**Repository:** hoanglamvu04/dothihoalac. **Website:** https://dothihoalac.vn/  
**Mốc code trước tái định hướng:** `f7a8dc88f15eb6fd6d46a575d14917546ac2c63d` (PR #87).  
**Trạng thái:** định hướng được chốt; chuyển đổi runtime chưa bắt đầu.  
**Ưu tiên:** tài liệu này và roadmap NEWSROOM mới nhất thay thế định hướng Urban Portal đa dịch vụ; lịch sử UI01–UI13 được giữ để tham khảo, không tự tiếp tục kế hoạch cũ.

## 1. Sản phẩm

Đô Thị Hòa Lạc là nền tảng thông tin địa phương tập trung vào tin tức, quy hoạch, hạ tầng, đời sống và phát triển Hòa Lạc/vùng lân cận. Trải nghiệm tham chiếu là trang tin biên tập chuyên nghiệp, không phải marketplace hoặc mạng xã hội. Không sao chép nhận diện của báo khác hoặc tự nhận tư cách cơ quan báo chí. Xác minh phạm vi giấy phép, quyền nguồn và quyền sử dụng ảnh trước khi mở các luồng nội dung mới.

- Tin tức là sản phẩm chính; giao diện trang chủ dành đại đa số diện tích (mục tiêu 85–90% trở lên) cho nội dung tin, chuyên mục, chủ đề và ảnh/video.
- Không hiển thị intro quảng bá, lưới 6 dịch vụ, luồng rao vặt, việc làm, cộng đồng hoặc CTA dịch vụ trên trang chủ.
- Ba trụ cột khác biệt: Quy hoạch, Hạ tầng, Khoa học & Công nghệ. Tin tức bám thực tế địa phương, ghi nguồn, ngày sự kiện và ngày đăng; không tạo thông tin, hình ảnh hoặc lượt xem giả.
- Giữ logo/nhận diện hiện có, màu xanh đậm/đỏ tiết chế; nền đọc sáng, ảnh rõ, đường phân cách mảnh, ít card đổ bóng/bo góc lớn. Giữ quy chuẩn chữ mobile 16px cho title cùng cấp và 12px metadata theo PR #86; tạo phân cấp bằng vị trí, khoảng cách, weight, không ép viết hoa hoặc phóng chữ quá mức. Ảnh thiếu/lỗi dùng minh họa được ghi rõ, không lấy ảnh địa điểm/công trình không liên quan.

## 2. Phạm vi công khai mới và lưu trữ module

**Giữ:** trang chủ, danh sách tin, bài viết, chuyên mục, tìm kiếm tin, hồ sơ chủ đề/dự án dạng biên tập, ảnh/video; giới thiệu, liên hệ, chính sách. Giữ đăng nhập, khôi phục tài khoản, bảo mật và các phần tài khoản cần thiết phục vụ đọc tin; giữ luồng gửi thông tin tới biên tập (không tự xuất bản), CMS, SEO, media, RBAC, kiểm duyệt, audit, Google Workspace và consent X-HUB.

**Ngừng công khai:** cộng đồng/mạng xã hội, sàn rao bán/cho thuê, tuyển dụng, hồ sơ thành viên công khai, content studio/đăng bài đa loại, landing dịch vụ tư vấn/xây dựng/homestay/villa và các view cá nhân chỉ phục vụ module ngừng hoạt động. Bất động sản với tư cách **chuyên mục bài viết thị trường** vẫn được phát triển dưới /tin-tuc, không phải sàn /bat-dong-san. Liên kết website độc lập (ví dụ HOLA Maps, Kiến trúc Hòa Lạc) không phải route nội bộ; không đưa lại các khối dịch vụ vào luồng tin, chỉ cân nhắc liên kết phụ tách biệt theo phê duyệt.

**ARCHIVED_DORMANT (quy ước bắt buộc):**
1. Giữ file source/component/service/model, database, lịch sử Git; không xóa bản ghi, không drop collection/index, không xóa file media hàng loạt, không tự chuyển quyền riêng tư của dữ liệu.
2. Gỡ import/lazy import/prefetch và khai báo route của trang ngừng hoạt động khỏi App.jsx và shell công khai; không dùng display:none, không giữ route ẩn rồi cho truy cập trực tiếp; không tự bật lại bằng query/hash/tài khoản thông thường.
3. Gỡ mọi liên kết nội bộ tới URL đã archive trong menu desktop/mobile, footer, home, search/suggest/facets, hồ sơ/tài khoản, tin liên quan, 404, breadcrumb, thông báo, banner, nội dung CMS và route enhancements. Dữ liệu lịch sử có thể giữ nội bộ nhưng không trỏ ra route chết. Không sửa nội dung bài viết hàng loạt khi chưa có quy trình review.
4. Dừng public API đọc/ghi của module archive, loại dữ liệu khỏi API tổng hợp, cache, autocomplete, faceted search, related/recommendations, profile, public static pages, background notification/alert phát sinh từ loại nội dung cũ. Kiểm tra không bypass bằng slug/id, filter, đăng nhập thường hoặc endpoint dùng chung. Giữ service/model và quyền admin nội bộ thật sự cần thiết; module admin cũ không cần vận hành thì gỡ route/nav admin, không gỡ RBAC hoặc tự mở lại endpoint. API dùng chung cho bài viết/biên tập phải được kiểm tra theo contentType, không chặn cả router dùng chung.
5. Dọn sitemap tổng + sitemap con + file sitemap đang phục vụ + job refresh; bỏ URL cũ khỏi canonical, schema, feed, link. URL cũ trả HTTP 404/410 phù hợp tại origin/CDN (SPA 404/noindex chỉ là lớp UI, chưa đủ). Không redirect đại trà sang trang chủ hoặc chỉ robots Disallow; chỉ 301 khi có nội dung tương đương thực sự và được duyệt. Giữ URL bài viết thật, canonical, nguồn và metadata. Không xóa hay purge media/CDN chưa được phê duyệt; kiểm kê URL tài sản cũ nếu cần ngừng truy cập tài sản trực tiếp.
6. Dùng một hợp đồng phạm vi thống nhất và test chống hồi quy. Không phát hành phần gỡ route mà vẫn quảng bá route chết, hoặc gỡ link nhưng API vẫn công khai. Chuyển đổi phải qua gate NW01; thực hiện trên branch, chỉ release sau kiểm tra UI/API/SEO cùng nhau.

Chi tiết kiểm kê mã nguồn: [NEWSROOM_LEGACY_MATRIX.md](NEWSROOM_LEGACY_MATRIX.md).

## 3. Hệ thống chuyên mục

Bản đề xuất taxonomy V1 (slug bên dưới là đề xuất, chưa tạo dữ liệu). Xác minh category thực tế và mapping trước khi đổi slug. Không tạo liên kết đến category chưa tồn tại; không đổi/xóa category gốc hoặc URL tin đang được index.

| Chuyên mục | Slug đề xuất | Nội dung |
| --- | --- | --- |
| Mới nhất | /tin-tuc (sort mới nhất theo contract hiện có) | Tin cập nhật |
| Thời sự | thoi-su | Chính sách, thông báo, đời sống địa phương |
| Quy hoạch | quy-hoach (đã thấy dùng trong source) | Quy hoạch, sử dụng đất, phát triển đô thị |
| Hạ tầng | ha-tang | Giao thông, công trình, tiến độ |
| Kinh tế | kinh-te | Doanh nghiệp, đầu tư, thương mại |
| Bất động sản | bat-dong-san | Bài phân tích thị trường/dự án, không rao vặt |
| Khoa học & Công nghệ | khoa-hoc-cong-nghe | Khu công nghệ cao, nghiên cứu |
| Giáo dục | giao-duc | Trường học, đại học, sinh viên |
| Đời sống | doi-song | Dân cư, y tế, văn hóa |
| Khám phá | kham-pha | Cảnh quan, ẩm thực, du lịch |
| Ảnh & Video | anh-video | Phóng sự ảnh/video, quyền sử dụng được xác minh |

Menu desktop/mobile lấy từ taxonomy đã kiểm chứng + navigation contract; tìm kiếm tin và tài khoản nhỏ gọn. Tiện ích cũ không mặc nhiên có menu mới. Các chuyên mục có URL /tin-tuc?category=<slug> cho tới khi duyệt route/canonical mới; tránh nhân đôi URL.

## 4. Trải nghiệm công khai mục tiêu

- Header kiểu trang tin: logo, tìm kiếm, mục Mới nhất, menu chuyên mục; thông tin thời gian nếu hiển thị phải lấy đúng múi giờ. Không ưu tiên Đăng bài rao vặt. Mobile ưu tiên đọc, menu/chuyên mục/tìm kiếm; không giữ bottom nav mạng xã hội.
- Home: tin chính (ảnh, title, tóm tắt), dòng tin mới theo thời gian, Quy hoạch & Hạ tầng, Kinh tế & BĐS, Khoa học & Giáo dục, Đời sống & Khám phá, Ảnh & Video; có tin đọc nhiều nếu số liệu thật. Mỗi bài link canonical, ưu tiên dữ liệu thật; chống trùng giữa các khối, trạng thái rỗng/lỗi/tải hợp lý, không placeholder trắng.
- Tin/chuyên mục: bộ lọc ngắn gọn theo taxonomy/khu vực/thời gian, phân trang, ảnh fallback, metadata đồng nhất; tìm kiếm chỉ nội dung tin.
- Bài viết: headline, sapo, nguồn/biên tập, ngày đăng/cập nhật, ảnh & chú thích/quyền sử dụng, nội dung đọc thoáng, related articles, chia sẻ, tin đính chính; không lẫn card rao vặt.
- CMS: dashboard biên tập, nháp/chờ duyệt/xuất bản theo RBAC; ghim tin, hẹn giờ xuất bản, nguồn tin, hồ sơ chủ đề/dự án, SEO, lịch sử chỉnh sửa; đánh giá hiện trạng trước khi thêm chức năng trùng. Không tự thay đổi quyền publish.
- Hệ thống dịch vụ và dữ liệu lịch sử vẫn ở code, không phải feature công khai. Khôi phục một module chỉ bằng task riêng, approval và kiểm thử lại quyền, route, API, SEO.

## 5. Nghiệm thu phát hành

NW01 là nền tảng: không có route UI hợp lệ tới archive; không còn public discovery/API của loại đã archive; sitemap chính/phụ không có URL archive; kiểm tra logged-out, user thường, admin được phân quyền; kiểm tra direct URL và cache; build/lint, test hồi quy bài viết, auth/RBAC, CMS, X-HUB; browser mobile 320/360/390/768 và desktop 1024/1440; kiểm tra HTTP thật tại staging và production sau duyệt. Không đánh dấu PASS nếu chỉ đọc code. Không bật saved-search alerts/X-HUB trái release gates hiện có. Giữ rollback về release trước; không tự deploy production.

Xem thứ tự và trạng thái các đợt tại [ROADMAP.md](ROADMAP.md#newsroom-v1--lộ-trình-hiện-hành), bằng chứng tại [STATUS.md](STATUS.md), nhật ký tại [CHANGELOG.md](CHANGELOG.md).

## Bổ sung chuẩn giao diện mobile — 08/12/2026 (DTHL-NW-M01)
Chủ dự án chốt ảnh lớn và thẻ tin vuông góc như báo điện tử tham chiếu, **chỉ học bố cục thẻ tin**, không sao chép nhận diện hoặc điều hướng. Trên điện thoại: ảnh thẻ chính/list tỷ lệ 3:2, full width, không bo góc/đổ bóng, headline 18px đồng nhất cho mọi thẻ ảnh lớn, kể cả lead (M01.2; weight 700, line-height 1.38, giữ nguyên nội dung tiêu đề gốc, hiển thị thẻ tin tối đa hai dòng theo M01.5; M01.3 dùng chung class `newsroom-card-title` và `newsroom-card-title__link`, không phụ thuộc h1/h3/h2), meta 12px, sapo 15px tối đa 3 dòng, đường phân cách mảnh. Dòng mới nhất dạng compact vẫn được giữ để quét nhanh. Header logo thật căn giữa, menu/tìm kiếm; rail chuyên mục cuộn ngang từ taxonomy thật. Dock 4 mục: Trang chủ, Chuyên mục, Mới nhất, Ảnh & Video nếu taxonomy thực có; nếu không, Hồ sơ dự án. Không đưa banner minh họa, nội dung mẫu, dịch vụ legacy vào production. Ưu tiên mobile trước desktop. Các quy tắc phạm vi/SEO/RBAC cũ vẫn áp dụng.

M01.4: thẻ tin lớn trang chủ dùng cùng markup h3 và class, link chiếm toàn bộ chiều ngang. H1 của trang mô tả trang chủ, không dùng riêng cho tin lead. WebKit text-size-adjust 100% trên title/link; không chặn zoom. Giữ nguyên chữ hoa/thường do CMS cung cấp; nếu tiêu đề IN HOA nhìn lớn hơn dù cùng font, cần biên tập lại tiêu đề theo quy trình nội dung, không tự đổi database hoặc thu nhỏ riêng tin lead.

M01.5 (chủ dự án chốt): mọi tiêu đề thẻ tin/compact story trên trang chủ, danh sách tin và rail đọc thêm giới hạn tối đa 2 dòng, tự hiện dấu … nếu vượt giới hạn, áp dụng mobile và desktop. Dùng chung class link `newsroom-card-title__link`; tiêu đề ngắn không ép chiếm hai dòng. Không cắt chuỗi dữ liệu; giữ nguyên tiêu đề đầy đủ trong trang chi tiết, CMS, DOM accessible name và SEO. Đây là quy tắc hiển thị mới thay cho yêu cầu thẻ tin không cắt dòng trước đó.

M01.6 (chủ dự án chốt 08/12/2026): bổ sung tin theo 9 xã theo thứ tự Yên Xuân, Hòa Lạc, Yên Bài, Đoài Phương, Thạch Thất, Hạ Bằng, Tây Phương, Kiều Phú, Phú Cát ngay sau Tiêu điểm và Tin mới nhất, trước các nhóm chuyên mục hiện có (chủ dự án đổi vị trí tại M01.8 ngày 09/12/2026). Mỗi cột 2 StoryCard, 1 cột hiển thị, vuốt ngang và nút chuyển, bộ đếm và Xem tất cả theo route /khu-vuc/:slug thực. Tải khi gần viewport; lần đầu 10 tin, cột 2 tải cột 6 (2 tin), cột 3 tải cột 7, v.v.; dừng ở tổng số tin, quay lại không tải lại. Chỉ sử dụng taxonomy thật; thiếu xã báo chưa cấu hình, không tự tạo DB. Dùng API public lọc area, không suy luận địa bàn từ title. Giữ nguyên giới hạn 2 dòng M01.5 và thẻ tin mobile đã chốt.

M01.7 (09/12/2026): danh mục xã là taxonomy địa bàn (Area), không phải nhân bản chuyên mục nội dung. Backend kiểm tra đủ chín xã; giữ bản ghi xã hiện có, bổ sung xã thiếu với slug riêng nếu trùng huyện/khu chức năng cũ. Admin Phân loại → Khu vực có bảng kiểm tra và nút bổ sung xác nhận. Không tự bật mục đã tắt, đổi cha, chuyển bài viết cũ hay tạo dữ liệu mẫu. Biên tập viên gán xã thật cho bài mới hoặc rà soát bài cũ trong CMS. Trang chủ và trang khu vực dùng cùng public API. Quy trình apply chỉ qua thao tác admin/CLI được duyệt, không chạy khi khởi động server.

M01.7: trường chọn Khu vực trong biên tập bài viết ưu tiên nhóm 9 xã Newsroom, giữ lựa chọn địa bàn khác và ID đã lưu. Nếu tên/slug khớp hai xã khác nhau hoặc có nhiều xã đang hoạt động cùng danh tính, không chọn tự động để tránh đưa sai tin.

M01.9 (09/12/2026): đường kẻ ngang 1px màu xám xanh nhạt theo `--brand-border-strong`, giữa hai thẻ tin mỗi cột xã, cách 16px mỗi bên. Dùng selector hai wrapper liền nhau, không dùng `article:last-child` vì mỗi bài nằm trong wrapper riêng. Không kẻ dư cuối cột, không đổi ảnh/chữ/vị trí hay tải cuốn chiếu. Các đường phân cách thẻ tin mobile hiện có dùng cùng token màu.

M01.10 (09/12/2026): theo phản hồi màn hình đầu mobile chưa đẹp, thử riêng bố cục Tiêu điểm gọn hơn: tiêu đề mục có vạch đỏ nhỏ; ảnh lead 16:9 object-fit contain (có thể có nền trống hai bên để không cắt chữ ảnh thông báo), sapo tối đa hai dòng; hai tin phụ dạng chữ trái/ảnh phải 29% chiều rộng, ảnh 4:3, chỉ tiêu đề và meta. Giữ class, cỡ chữ 18px/700 và tối đa 2 dòng. Ảnh các thẻ xã/chuyên mục/danh sách vẫn 3:2 full-width, không đổi header/dock/desktop, thứ tự hoặc dữ liệu. Chờ chủ dự án duyệt giao diện thực tế.

M01.11 (09/12/2026, chủ dự án duyệt): mobile home một tin chính và hai tin phụ; bỏ ô minh họa ảnh thiếu/lỗi, thẻ chuyển thành văn bản toàn chiều rộng, không ẩn bài. Ảnh thật và carousel giữ nguyên. Tin mới nhất 3 bài trên trang chủ mobile/desktop; mobile nền xám xanh nhẹ, ngày giờ thật cột trái, title 18px/600 tối đa hai dòng, Xem tất cả cùng heading, bỏ đồng hồ/gạch xanh đậm. Các mục có vạch đỏ nhỏ bên trái, giữ đường kẻ mảnh. Không giảm số tin /tin-tuc, không đổi CMS/API/dữ liệu/header/dock hay thứ tự và tải cuốn chiếu 9 xã. Danh sách và chi tiết ngoài trang chủ không đổi.

M01.12 (09/12/2026): thay cột ngày giờ bên trái của Tin mới nhất trên mobile bằng ngày giờ thật 12px màu xám ngay dưới tiêu đề 18px/600, cùng lề trái, gap 4px; tiêu đề toàn chiều rộng tối đa 2 dòng. Giữ 3 bài, nền nhẹ, đường kẻ, nút Xem tất cả và các cụm xã. Desktop giữ thứ tự hiển thị trước đó.

M01.13 (09/12/2026, chủ dự án chốt đúng ảnh PA3): chỉ sửa thanh chuyên mục dưới logo trên mobile. Một viền ngoài mảnh bo 9px, lề 14px, icon Trang chủ giữ nguyên; các mục chữ sans-serif 14px/500, không nền riêng, không viền từng nút, duy nhất gạch xanh 26×2px dưới mục đang chọn. Vẫn cuộn ngang, nguồn taxonomy và link cũ, vùng chạm 44px. Không đổi logo, tìm kiếm, menu, dock, desktop hoặc nội dung tin. Dùng token theme; chặn nền xanh/gạch đỏ do CSS palette cũ ghi đè.

M01.14 (09/12/2026): theo ảnh phản hồi của chủ dự án, bỏ toàn bộ viền ngoài và bo góc thanh PA3 trên mobile. Giữ lề 14px, icon, chữ 14px/500, gạch xanh 26×2px, cuộn ngang và các phần giao diện khác. Quy tắc này thay thế yêu cầu viền ngoài ở M01.13.

M01.15 (09/12/2026): chủ dự án vẫn thấy viền. Mobile PA3 bỏ border/radius/shadow cả wrapper và nav bên trong bằng selector giới hạn đúng phạm vi; bỏ đường kẻ cũ ngay dưới logo. Giữ nguyên gạch xanh chọn mục, focus bằng bàn phím, lề, chữ, cuộn ngang. Không đổi desktop hoặc phần tin. Kiểm thử phải đo cả hai lớp và đường kẻ masthead; xác minh lại thiết bị thật sau deploy.

M01.16 (11/12/2026, chủ dự án duyệt News Feed V4): mobile lead ảnh lớn 16:9, tiêu đề tối đa 2 dòng; tin còn lại ảnh trái 4:3, title 16px/500 và meta 12px, đường phân cách mảnh. Giữ thứ tự 9 xã và carousel tải cuốn chiếu, fallback chữ khi thiếu ảnh. Trang chuyên mục trang đầu không tìm kiếm có lead lớn, các tin tiếp compact; giữ tên, sort, bộ lọc, URL và SEO. Menu nhóm Tin tức / Tin theo xã / Tiện ích / Tài khoản dùng taxonomy thật; giữ PA3 không viền, logo giữa, tìm kiếm, focus trap và auth. Desktop/API/DB không đổi. Nghiệm thu CI và thiết bị thật trước khi xác nhận production.

M01.17 (11/12/2026): chủ dự án tăng mỗi trang/cột tin theo xã từ 2 lên 4 hàng. Vẫn chỉ hiện 1 cột, tải trước 5 cột (20 tin), chuyển tới cột 2/3 tải cột 6/7 (mỗi lần 4 tin); trang cuối hoặc xã ít tin hiện đúng số tin thực có, không tạo tin giả. Giữ các quy tắc vuốt, phân cách, lazy load và đường dẫn hiện hành. Quy tắc này thay thế số hàng và số tin tải tại M01.6.

M01.18 (11/12/2026): PA3 menu tối giản, icon từng chuyên mục, tiêu đề nhóm rõ và phân cách nhẹ. CMS Phân loại & SEO hỗ trợ dán JSON thuộc tính (không thay thân bài/ảnh Docs), điền vào form hoặc lưu và xuất bản qua luồng Docs có quyền và xác nhận. Chọn đúng xã Newsroom theo taxonomy thật, cảnh báo địa bàn cũ/thiếu lưu/chưa công khai. Không tự xác nhận bản quyền hoặc sửa/migrate dữ liệu cũ.

M01.19 (11/12/2026): chuẩn trình bày thân bài public trên mobile và desktop là line-height 1.5; cách đoạn .5em, tiêu đề phụ .75em trước/.35em sau, figure 12px trước/8px sau, chú thích cách ảnh 4px. Bỏ khoảng cách ảnh kế thừa bên trong figure và ẩn đoạn trống do Docs; giữ nội dung, font, ảnh và cấu trúc ngữ nghĩa. Không sửa bản gốc Google Docs hoặc CMS.

M01.20 (11/12/2026): chủ dự án yêu cầu cân khoảng cách trên/dưới sau M01.19. Giữ line-height 1.5, đoạn văn/danh sách margin 6px hai phía, tiêu đề phụ/figure 8px hai phía, chú thích cách ảnh 6px. Dùng khoảng cách gộp tự nhiên giữa khối, bỏ đoạn rỗng, giữ cỡ chữ và ảnh. Các số đo này thay thế margin M01.19, kiểm tra khoảng cách render thật trong browser.

M01.21 (11/12/2026): menu PA3 mặc định hiện Trang chủ, Mới nhất và bốn chuyên mục đầu; Tin theo xã hiện bốn xã đầu. Hai nút Xem thêm/Thu gọn độc lập, chỉ có nếu còn mục. Khi thu gọn vẫn hiện mục đang chọn (thay ô thứ tư nếu cần); mở lại menu về trạng thái gọn. Giữ thứ tự đầy đủ khi mở rộng, icon, màu, tìm kiếm, focus trap, tiện ích/tài khoản, nguồn taxonomy thật và tất cả route hiện có.

M01.22 (12/12/2026): ảnh đại diện khi đọc bài và ảnh trong thân bài có góc vuông (border-radius 0), không ép tỷ lệ 1:1/cắt ảnh. Hai nút Thích/Không thích cùng hàng; icon và chữ mỗi nút nằm ngang, vùng chạm tối thiểu 44px, khoảng cách giữa nút 8px. Mobile giữ nhóm tiện ích ở hàng riêng. Không đổi chức năng phản hồi, font, giãn dòng 1.5, dữ liệu Docs, admin hoặc các trang khác. Kiểm tra geometry bằng Chromium và WebKit iPhone 13.

M01.23 (12/12/2026): đồng bộ nút Thích/Không thích/Lưu/Chia sẻ/Báo cáo theo pill nhẹ, icon và chữ cùng hàng, trên mobile hai nút cảm xúc một hàng và ba tiện ích hàng kế tiếp. Trang tổng quan tài khoản dùng tên/avatar thật, fallback chữ cái, hero xanh và hai nhóm Quản lý tài khoản / Tin tức & tiện ích, bảy liên kết hiện có. Dock tài khoản chia 3 ô đều, ẩn khi mở menu. Không sửa quyền, API, logic đăng nhập, ảnh bài, nội dung và các trang con tài khoản.

M01.24 (12/12/2026): tìm kiếm danh sách tin public không dấu/có dấu, nhiều từ khóa AND, cụm viết tắt thông dụng, hôm nay/hôm qua/tuần này/7 ngày qua theo UTC+7, tin mới nhất. Ngày lọc rõ ràng ưu tiên hơn câu tìm. UI mặc định Phù hợp cho truy vấn chữ, có Mới nhất/Đọc nhiều; ưu tiên tiêu đề/cụm từ trước thân bài. Bộ lọc xã/chuyên mục giữ nguyên, có nút chủ động tìm toàn trang khi rỗng. Giới hạn truy vấn và thời gian Mongo; không bỏ quyền xem hoặc mở lại route cũ. Không sửa DB, chưa có fuzzy typo hay semantic AI. CI backend cần xanh trước merge.

M02 (13/12/2026, chủ dự án yêu cầu triển khai): desktop từ 1024px tiêu điểm 3 cột (lead lớn 16:9 không cắt ảnh, tin phụ, tin mới), khu vực địa phương 2 cột khi đủ rộng, một cột nếu hẹp cùng rail, mỗi xã vẫn 4 hàng và carousel cũ. Cột Đọc nhiều dùng dữ liệu thật, không lặp bài đã phân bổ, không tạo yêu cầu API trùng. Nhóm chủ đề compact, trang danh sách cùng chiều rộng và phân cấp. Mobile news giữ V4 và thứ tự hiện có. Tài khoản đồng bộ sidebar icon, hồ sơ, bảo mật, phiên đăng nhập, thông báo, tin đã lưu; dùng màu hiện hành, card 10px, nút >=44px, giữ API/auth/quyền/dock. Không bật lại module cũ. CI và nghiệm thu desktop/mobile thực tế cần xác nhận.
