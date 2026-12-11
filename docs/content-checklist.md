# Nội dung thật cần người dùng cung cấp (phần 12)

> Chuẩn bị ngày 2026-12-12. Bạn có thể gửi dần trong chat; Claude sẽ điền vào đúng file. Mỗi văn bản cần **cả tiếng Việt và tiếng Anh** (Claude dịch được nếu bạn chỉ gửi tiếng Việt).
> Thiếu bản dịch hoặc sai định dạng thì build sẽ báo lỗi, nên không lo lọt nội dung hỏng ra site.

## 1. Thông tin cá nhân · `src/content/data/profile.json`
- [ ] Họ tên đầy đủ (đang là "Họ Tên"). Favicon "H." sẽ đổi theo chữ cái đầu tên thật.
- [ ] Chức danh hiển thị (đang là "Software Engineer").
- [ ] Câu giới thiệu ngắn (Claude viết tạm, cần bạn soát).
- [ ] Tên công ty hiện tại (đang là "[Tên công ty]"). Chỉ nêu tên, mô tả dự án chung chung vì NDA.
- [ ] Thành phố (đang là "[Thành phố]").
- [ ] Email nhận liên hệ công khai trên site (đang là `hello@dungtienne.id.vn`). Email này cần có hộp thư thật, hoặc chuyển tiếp qua Cloudflare Email Routing.
- [ ] Số follower TikTok hiện tại (đang là 1000; site hiển thị "1.000+").

## 2. File CV · `public/cv/`
- [ ] CV PDF tiếng Việt và tiếng Anh (hoặc một bản dùng chung). Nút "Tải CV" đang ẩn cho tới khi có file.

## 3. Mạng xã hội · `src/content/data/socials.json`
- [ ] GitHub, LinkedIn, Zalo (hoặc bỏ mục nào không muốn công khai), và mạng khác nếu có.

## 4. Kinh nghiệm (git graph) · `src/content/data/experience.json`
- [ ] Các mốc: trường (tên, năm), thực tập (công ty, năm), công việc hiện tại (năm bắt đầu). Mỗi mốc 2-4 dòng "diff" mô tả việc đã làm.
- [ ] Mốc ra mắt từng sản phẩm và kênh TikTok (năm/tháng thật).

## 5. Đoạn code debugger · `src/content/data/debugger.json`
- [ ] Soát 7 câu caption (đang mô tả: ban ngày làm backend, buổi tối làm TikTok, cuối tuần làm phần mềm…). Tên tự lấy từ profile.

## 6. Sản phẩm · `src/content/projects/<slug>/{vi,en}.md`
Với **mỗi** sản phẩm (DocRedactor, DubFlow, Bức Tường):
- [ ] Link tải về / dùng thử / GitHub thật (nút đang hiện "Sắp có").
- [ ] Phiên bản, dung lượng, hệ điều hành, giấy phép, giá (DubFlow và Bức Tường do Claude viết tạm).
- [ ] Tính năng, thông số, changelog thật.
- [ ] 2-5 ảnh chụp màn hình (PNG/JPG). Đặt cạnh file `.md` trong thư mục sản phẩm, kèm mô tả ngắn cho từng ảnh.
- [ ] Bức Tường: xác nhận câu disclaimer (không liên kết chính thức với ban nhạc).

## 7. Video TikTok nổi bật · `src/content/data/videos.json`
- [ ] 3 link video dạng `https://www.tiktok.com/@.../video/<số>`, kèm tiêu đề ngắn, chủ đề (DSA/SQL…) và số lượt xem. Có link thật thì player sẽ phát ngay trên trang.

## 8. Dịch vụ · `src/content/data/services.json`
- [ ] Soát thời gian dự kiến cho từng quy mô (Nhỏ/Vừa/Lớn) và các ví dụ "đã từng làm".
