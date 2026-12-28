# Plan 12: Nội dung thật (đợt 2, nguồn gitgoods.id.vn)

> Trạng thái: Đợt 2 đã xong (2026-12-28); còn CV
> Backlog: #12 · Người dùng chỉ định `https://gitgoods.id.vn/about` làm nguồn thông tin. Các quyết định dưới đây: Claude tự quyết theo ủy quyền.
> Chế độ chạy: Tuần tự, phiên chính

## 1. Đối chiếu sản phẩm
| Nội dung tạm | Sản phẩm thật | Slug |
|---|---|---|
| DocRedactor | Veil v0.3.0 (Word/Excel, không có PDF) | `veil` |
| DubFlow | NomSub v1.2.0 (10 phút dùng thử, sau đó nạp phút) | `nomsub` |
| Landing page Bức Tường | GitGoods (người dùng yêu cầu thay, 2026-12-28) | `gitgoods` |

URL cũ chuyển hướng 301 bằng `public/_redirects`.

## 2. Việc làm
1. Viết lại 3 sản phẩm (vi/en), 3 ảnh chụp mỗi sản phẩm lấy từ GitGoods.
2. Link: Veil tải từ GitHub Releases; NomSub trỏ về trang sản phẩm GitGoods; GitGoods trỏ về trang chủ của nó.
3. Mạng xã hội: GitHub, LinkedIn, Zalo, Facebook, TikTok `@intern.dsa`.
4. Git graph: ra mắt GitGoods, Veil và NomSub (12/2026), gốc là thời sinh viên IT (2022–2024).
5. `getVideos()` và `getSocials()` bỏ mục còn link `#`, nên nội dung tạm không hiện ra site; điền link là hiện lại.
6. Demo che dữ liệu: không che họ tên, địa chỉ (Veil chưa tự nhận diện).

7. TikTok: 3 bài ảnh (tham lam, đệ quy, quy hoạch động). Khung nhúng TikTok không phát bài ảnh nên thẻ mở bài ở tab mới; link `/video/` vẫn phát tại chỗ.

## 3. Kiểm tra
lint, check, test, build; xem trên trình duyệt trang chủ và 3 trang sản phẩm (vi/en, desktop/mobile); thử redirect.
