# DTHL Newsroom V1 — generated policy, include in DTHL server {} only.
# Return-only server-level rewrite rules run before SPA try_files.
if ($uri ~* "^/(?:cong-dong|bat-dong-san|nha-dat|viec-lam|thanh-vien|dang-bai|studio|tu-van|tu-van-kien-truc|uoc-tinh-chi-phi-xay-dung|tim-homestay|dat-villa|tai-khoan/noi-dung|tai-khoan/bai-viet|tai-khoan/tin-nha-dat|tai-khoan/tim-kiem-da-luu|tai-khoan/hoat-dong|tai-khoan/bao-cao|quan-tri/cong-dong|quan-tri/nha-dat|quan-tri/viec-lam)(?:/|$)") { return 410; }
if ($uri ~* "^/trang(?:$|/(?!(?:gioi-thieu|dieu-khoan-su-dung|chinh-sach-quyen-rieng-tu|quy-dinh-dang-bai)/?$).*)") { return 410; }
