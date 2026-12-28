# Nội dung thật cần người dùng cung cấp (phần 12)

> Chuẩn bị ngày 2026-12-12. Bạn có thể gửi dần trong chat; Claude sẽ điền vào đúng file. Mỗi văn bản cần **cả tiếng Việt và tiếng Anh** (Claude dịch được nếu bạn chỉ gửi tiếng Việt).
> Thiếu bản dịch hoặc sai định dạng thì build sẽ báo lỗi, nên không lo lọt nội dung hỏng ra site.

## 1. Thông tin cá nhân · `src/content/data/profile.json`
- [x] Họ tên: Lê Dũng Tiến (2026-12-12). Favicon đổi sang "T." (chữ cái đầu tên gọi, Claude tự quyết theo ủy quyền).
- [x] Chức danh: Software Engineer.
- [x] Câu giới thiệu: Claude viết theo yêu cầu (2026-12-12), người dùng có thể soát lại.
- [x] Công ty hiện tại: CMC Tech & Solution (mô tả chung chung vì NDA).
- [x] Thành phố: Hà Nội.
- [x] Email công khai: email Gmail người dùng cung cấp (profile.json, socials.json).
- [x] Follower TikTok: 1213 (site hiển thị "1.000+"). Cập nhật tay khi tăng.

## 2. File CV · `public/cv/`
- [ ] CV PDF tiếng Việt và tiếng Anh (hoặc một bản dùng chung). Nút "Tải CV" đang ẩn cho tới khi có file.

## 3. Mạng xã hội · `src/content/data/socials.json`
- [x] GitHub, Zalo, Facebook (2026-12-28, lấy từ gitgoods.id.vn).
- [x] LinkedIn và TikTok `@intern.dsa` (người dùng gửi 2026-12-28).

## 4. Kinh nghiệm (git graph) · `src/content/data/experience.json`
- [x] Mốc công việc (2026-12-12): Thực tập sinh BKAV 05/2025–12/2025 (commit gốc), Software Engineer BKAV 01/2026–07/2026, Software Engineer CMC Tech & Solution 07/2026–nay. Dòng "diff" do Claude viết chung chung (NDA), người dùng có thể soát. Mốc sinh viên IT 2022–2024 thêm ngày 2026-12-28.
- [x] Mốc GitGoods và 3 sản phẩm: 12/2026 (theo ngày phát hành trên GitGoods/GitHub).
- [x] Mở kênh TikTok 22/06/2025, 1k follower khoảng 12/2025 (người dùng cho biết 2026-12-28).

## 5. Đoạn code debugger · `src/content/data/debugger.json`
- [ ] Soát 7 câu caption (đang mô tả: ban ngày làm backend, buổi tối làm TikTok, cuối tuần làm phần mềm…). Tên tự lấy từ profile.

## 6. Sản phẩm · `src/content/projects/<slug>/{vi,en}.md`
Veil, NomSub, GitGoods (2026-12-28, nguồn gitgoods.id.vn và GitHub Releases):
- [x] Link tải về / xem / GitHub thật.
- [x] Phiên bản, hệ điều hành, giấy phép, giá.
- [ ] NomSub: công nghệ sử dụng và dung lượng (đang bỏ trống).
- [x] Tính năng, thông số, changelog thật.
- [x] 2-5 ảnh chụp màn hình (PNG/JPG). Đặt cạnh file `.md` trong thư mục sản phẩm, kèm mô tả ngắn cho từng ảnh.

## 7. Video TikTok nổi bật · `src/content/data/videos.json`
- [x] 3 bài ảnh từ `@intern.dsa` (2026-12-28), lượt xem lấy cùng ngày, cập nhật tay. Bài ảnh `/photo/` mở trên TikTok vì khung nhúng không phát được. Muốn phát ngay trên trang thì gửi 3 link video dạng `https://www.tiktok.com/@.../video/<số>`, kèm tiêu đề ngắn, chủ đề (DSA/SQL…) và số lượt xem. Có link thật thì player sẽ phát ngay trên trang.

## 8. Dịch vụ · `src/content/data/services.json`
- [ ] Soát thời gian dự kiến cho từng quy mô (Nhỏ/Vừa/Lớn) và các ví dụ "đã từng làm".
