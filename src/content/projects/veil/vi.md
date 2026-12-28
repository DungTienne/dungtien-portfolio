---
title: Veil
hook: Che số điện thoại, CCCD, email, số tài khoản trong file Word, Excel trước khi gửi đối tác hoặc đưa vào AI.
summary: Che dữ liệu cá nhân trong file Word, Excel
color: '#2F5D8A'
category: desktop
version: v0.3.0
size: 75 MB
os: Windows 10/11
license: Mã nguồn mở MIT
price: Miễn phí
paid: false
featured: true
order: 1
tech: ['C# / .NET 10', 'Avalonia', 'OpenXML', 'ExcelDataReader']
links:
  - type: download
    url: https://github.com/DungTienne/veil/releases/latest
    label: Tải cho Windows
  - type: github
    url: https://github.com/DungTienne/veil
    label: Mã nguồn trên GitHub
features:
  - title: Nhận diện 16 loại dữ liệu
    desc: Thiết kế cho dữ liệu Việt Nam, gồm số điện thoại, email, CCCD, mã số thuế, BHXH, số tài khoản, biển số xe, khóa API.
  - title: Duyệt trước khi xuất
    desc: Một số điện thoại xuất hiện 500 lần chỉ là một dòng. Mỗi kết quả có lý do phát hiện, độ tin cậy và ngữ cảnh.
  - title: 6 cách xử lý
    desc: Xóa hẳn, che toàn bộ, che một phần, thay nhãn, mã giả nhất quán hoặc dữ liệu giả cùng định dạng.
  - title: Khôi phục sau khi AI sửa
    desc: Gửi bản sạch cho AI, đưa file AI trả về vào Veil. Giá trị gốc trở lại đúng chỗ, thay đổi của AI vẫn giữ nguyên.
specs:
  - label: Hệ điều hành
    value: Windows 10 / 11, 64-bit
  - label: Định dạng
    value: .docx, .xlsx, .xls
  - label: Dung lượng
    value: Khoảng 75 MB, một file .exe, không cần cài đặt
  - label: Kết nối mạng
    value: Không cần. Xử lý hoàn toàn offline
  - label: Giấy phép
    value: Mã nguồn mở MIT
  - label: Ngôn ngữ
    value: Tiếng Việt
  - label: Chưa hỗ trợ
    value: PDF, PowerPoint, chữ trong ảnh; họ tên và địa chỉ cần tạo quy tắc riêng
releases:
  - version: v0.3.0
    date: 2026-12-22
    notes: Khôi phục dữ liệu đã che sau khi AI sửa file.
  - version: v0.2.0
    date: 2026-12-17
    notes: Nhận diện thêm 12 loại dữ liệu, nâng tổng số lên 16.
  - version: v0.1.0
    date: 2026-12-14
    notes: Phát hành bản đầu tiên.
screenshots:
  - src: ./review.png
    alt: Màn duyệt kết quả của Veil, liệt kê số điện thoại, email, CCCD và số tài khoản tìm thấy trong một file Excel
    caption: Duyệt từng kết quả trước khi xuất
  - src: ./paste-text.png
    alt: Màn dán văn bản của Veil, văn bản gốc bên trái và bản đã thay bằng mã giả bên phải
    caption: Làm sạch một đoạn chữ để chép sang công cụ AI
  - src: ./restore.png
    alt: Màn khôi phục của Veil, đặt giá trị gốc trở lại câu trả lời của AI
    caption: Khôi phục dữ liệu gốc sau khi AI sửa
demo: doc-redactor
---

Veil quét cả file, cho bạn duyệt từng kết quả, rồi xuất ra một bản sạch mới và giữ định dạng của
file Word, Excel. File gốc không bao giờ bị sửa.

Mọi thứ chạy trên máy của bạn, không có nội dung nào được gửi đi. Không công cụ tự động nào bắt được
mọi trường hợp, nên hãy xem lại bản sạch trước khi gửi.
