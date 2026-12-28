# Yêu cầu & nghiệp vụ

> Trạng thái: Đã chốt (2026-12-11)

## 1. Tổng quan
- **Vấn đề cần giải quyết:** Có một nơi duy nhất giới thiệu chủ sở hữu ở 3 vai trò: Software Engineer chuyên nghiệp (mạnh .NET), content creator về DSA/Leetcode/SQL trên TikTok, và người làm dự án/phần mềm cá nhân, kiêm nhận freelance.
- **Mục tiêu / tiêu chí thành công:** Giới thiệu bản thân tới mọi người (xây dựng thương hiệu cá nhân) và cho **khách hàng** thấy mình có gì: kỹ năng, dự án, phần mềm, dịch vụ. Thành công = khách hàng liên hệ thuê làm / hỏi về phần mềm qua site.
- **Loại dự án:** Cá nhân, không giới hạn thời gian.
- **Quyết định đã xác nhận (2026-12-11):** song ngữ Việt/Anh; nội dung cập nhật bằng file Markdown/JSON trong repo (không có trang admin); Blog để sau MVP; nêu tên công ty nhưng mô tả dự án công ty chung chung; liên hệ bằng form + link MXH.

## 2. Người dùng & vai trò
| Vai trò | Mô tả | Quyền chính |
|---|---|---|
| Khách hàng thuê freelance | Cần làm web/app, tool, backend/API, database | Xem dịch vụ, dự án mẫu, gửi form liên hệ |
| Người dùng phần mềm | Muốn dùng thử / tải / mua phần mềm cá nhân | Xem trang sản phẩm, dùng thử, tải về, liên hệ |
| Follower / dev / nhà tuyển dụng | Đến từ TikTok, GitHub, LinkedIn | Xem nội dung, kinh nghiệm, tải CV |
| Chủ sở hữu | Bạn | Cập nhật nội dung bằng cách sửa file Markdown/JSON rồi push |

## 3. Chức năng
| Mã | Chức năng | Ưu tiên | Ghi chú |
|---|---|---|---|
| F01 | Hero: tên, chức danh, câu giới thiệu, CTA ("Thuê tôi", "Xem sản phẩm") | MVP | Logo header = tên đầy đủ + dấu chấm cam (người dùng xác nhận 2026-12-12) |
| F02 | Kinh nghiệm & kỹ năng | MVP | Nêu tên công ty, mô tả dự án chung chung. **Không nhấn mạnh riêng .NET** (xem quy tắc dưới) |
| F03 | Dự án / sản phẩm: danh sách + trang chi tiết từng sản phẩm | MVP | Mỗi sản phẩm có thể có nhiều link: dùng thử (web), tải về (desktop/mobile), GitHub |
| F04 | Khu vực TikTok "Intern mới học giải thuật": giới thiệu kênh, số follower, chủ đề, video nổi bật (embed) | MVP | Số follower cập nhật tay trong file JSON (đề xuất) |
| F05 | Liên hệ: form gửi email + link MXH | MVP | Form qua dịch vụ ngoài, không backend riêng. Form có ô "Nhu cầu": thuê làm / hỏi về phần mềm / khác (đã xác nhận) |
| F06 | Tải CV (PDF) | MVP | Đã xác nhận |
| F07 | Blog kiến thức DSA/Leetcode/SQL (Markdown) | Sau MVP | Kiến trúc cần sẵn chỗ cho blog |
| F08 | Thống kê Leetcode | Sau MVP | (đề xuất) |
| F09 | Song ngữ Việt / Anh | MVP | Mặc định tiếng Việt. Không tự chuyển trang theo trình duyệt; trình duyệt không có `vi` thì hiện dải gợi ý nhỏ sang bản EN, đóng được và nhớ lựa chọn (người dùng xác nhận 2026-12-12) |
| F10 | Dark / light mode | MVP | Đã xác nhận |
| F11 | Dịch vụ freelance: web/app, tool, backend/API, database/SQL + quy trình làm việc + CTA | MVP | Không công khai giá, ghi "liên hệ báo giá" (đã xác nhận) |

### Quy tắc trình bày kỹ năng (người dùng yêu cầu 2026-12-11)
- Thế mạnh nhất là .NET nhưng **không được làm nổi bật riêng .NET** (hero, chức danh, tiêu đề, phần trăm thanh kỹ năng...), để người xem không hiểu nhầm là chỉ làm được .NET.
- Trình bày như full-stack / software engineer đa năng: kỹ năng chia theo nhóm (Backend, Frontend, Database/SQL, DevOps/Tool), .NET chỉ là một mục trong nhóm Backend, ngang hàng các mục khác.
- Dịch vụ mô tả theo **giá trị mang lại** (web/app, tool, API, database), không theo công nghệ.

## 4. Nội dung ban đầu
### Dự án / sản phẩm
| # | Tên | Mô tả | Kiểu phân phối | Ghi chú |
|---|---|---|---|---|
| P1 | Landing page Bức Tường Band | Landing page kể chuyện (storytelling) về ban nhạc | Web (link xem) | Là dự án fan/cá nhân, ghi rõ không liên kết chính thức với ban nhạc; ảnh cần có nguồn (đề xuất) |
| P2 | Phần mềm dịch + lồng tiếng video Douyin | Nhập link Douyin → dịch phụ đề + lồng tiếng | Tải về file cài đặt | |
| P3 | Phần mềm xóa dữ liệu nhạy cảm | Ẩn/xóa thông tin nhạy cảm trong file Word, Excel, PDF | Tải về file cài đặt | Hợp với khách doanh nghiệp, nên nhấn mạnh xử lý offline/không gửi dữ liệu đi (nếu đúng) |

### Kênh & liên kết
- TikTok: "Intern mới học giải thuật", hơn 1k followers.
- Tên miền: `dungtienne.id.vn` (có thể đổi tên miền sau → không hard-code tên miền trong code).
- Các link khác (GitHub, LinkedIn, email, Zalo, Facebook): _chờ cung cấp_.

**Tên thật (2026-12-28, nguồn gitgoods.id.vn):** P1 = GitGoods, trang đăng sản phẩm của chủ site (người dùng yêu cầu thay landing page Bức Tường), P2 = NomSub (dùng thử 10 phút, sau đó nạp phút), P3 = Veil (Word/Excel, chưa hỗ trợ PDF; MIT).

## 5. Đối tượng dữ liệu chính
- **Profile**: tên, chức danh, giới thiệu (vi/en), ảnh, MXH, link CV.
- **Experience**: công ty, vị trí, thời gian, mô tả (vi/en), công nghệ.
- **Skill**: tên, nhóm (backend/frontend/database/tool).
- **Project**: slug, tên, mô tả ngắn + nội dung chi tiết (vi/en), ảnh, công nghệ, danh sách link (loại: demo/download/github), có thu phí không, nổi bật hay không.
- **Service**: tên, mô tả (vi/en), icon.
- **Video**: tiêu đề, chủ đề, link TikTok.
- **Post** (sau MVP): tiêu đề, nội dung Markdown, tag, ngày đăng, ngôn ngữ.

## 6. Yêu cầu phi chức năng
- Nền tảng: Web, responsive, ưu tiên mobile (khách từ TikTok vào bằng điện thoại).
- Quy mô: nhỏ.
- SEO: quan trọng (khách hàng tìm qua Google; chia sẻ link có ảnh preview đẹp).
- Bảo mật: không công khai thông tin dự án công ty thuộc NDA; form liên hệ cần chống spam.
- Ngôn ngữ giao diện: Việt + Anh.
- Tích hợp: TikTok embed, dịch vụ gửi form, GitHub.
- Thời hạn: không giới hạn.

## 7. Ngoài phạm vi
- Trang admin / CMS (cập nhật bằng file).
- Thanh toán online (nếu có bản trả phí thì chỉ "liên hệ mua").
- Tài khoản người dùng / đăng nhập.
- Mentoring, booking quảng cáo.

## 8. Câu hỏi còn mở
- [x] Tên hiển thị: tên đầy đủ (bổ sung giá trị khi nhập nội dung)
- [x] P2, P3: phân phối bằng file cài đặt
- [x] P2 trả phí theo phút, P3 miễn phí (2026-12-28)
- [ ] Link MXH, email, tên đầy đủ, ảnh, CV PDF: người dùng bổ sung sau (giai đoạn 5)
