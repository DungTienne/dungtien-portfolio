# Plan 06: Trang chủ (2) – Sản phẩm, Dịch vụ, TikTok, Liên hệ (phần thông tin) + CV

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #06 · Chức năng: F03 (danh sách), F04 (phần tĩnh), F06, F11 · Mockup: `mockups/home.html` (`#san-pham`, `#dich-vu`, `#tiktok`, `#lien-he` cột trái)
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md)

## 1. Mục tiêu
Trang chủ vi/en có đủ 4 section còn lại theo mockup: hộp phần mềm (SoftwareBox), pipeline dịch vụ (ServicePipeline), TikTok (số follower + 3 PhoneCard), cột thông tin liên hệ (email sao chép, mạng xã hội, tải CV). 3D mê cung (08) và form gửi (10) để sau.

## 2. Bối cảnh
- Có sẵn: content helpers (`getFeaturedProjects`, `getServices`, `getServiceScales`, `getVideos`, `getSocials`, `getProfile`), primitives, pattern progressive enhancement của phần 05 (HTML trạng thái cuối, script bật tương tác).
- Mockup: CSS/HTML/JS các section trên trong `mockups/home.html` (sbox xoay theo chuột, pipeline `SVC`/`SCALE` + chạy job, `.ph` phone cards, `.contact`, `.socials`, `#copy`).

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | "Gửi brief này" khi form chưa có (phần 10) | Lưu brief vào `sessionStorage.contactBrief` (`{service, scale}`) + phát sự kiện `window` `contactprefill`, rồi cuộn tới `#lien-he`. Phần 10 form đọc/nghe để điền "Bạn cần gì = Thuê làm dự án" + lời nhắn mẫu | Tách rời 2 phần, không phụ thuộc thứ tự build |
| 2 | ServicePipeline: React hay script | **React island** `ServicePipeline.tsx` (`client:visible`): có state chọn dịch vụ/quy mô + chạy job theo thời gian. HTML server-render trạng thái mặc định (web + vừa, mọi job ✓, tóm tắt hiện sẵn) | Conventions: React cho island có state; vẫn đọc được khi chưa hydrate |
| 3 | PhoneCard trước phần 08 | Thẻ là link `target="_blank" rel="noopener"` tới video TikTok (facade tĩnh, ảnh bìa = khối màu + tiêu đề như mockup). Phần 08 đổi thành mở player tại chỗ | Không tải script TikTok khi chưa cần |
| 4 | Định dạng số | `Intl.NumberFormat` theo ngôn ngữ: follower "1.000+" (vi) / "1,000+" (en); lượt xem gọn "12,4k" / "12.4k" (`notation: 'compact'`). Hàm thuần `src/lib/format.ts` + test | Đúng thói quen đọc số từng ngôn ngữ |
| 5 | CV khi chưa có file | Link CV chỉ hiện khi `profile.cvUrl[lang]` khác `#`; phần 12 thêm `public/cv/*.pdf` | Không để link chết trên site thật |
| 6 | Cột phải `#lien-he` trước phần 10 | Khung giữ chỗ cùng kích thước: dòng mono "// form đang được lắp, tạm thời gửi email nhé" + nút mailto | Section không trống, phần 10 thay thế |
| 7 | Hộp sản phẩm | `SoftwareBox.astro` + script nhỏ xoay theo chuột (tắt khi reduced-motion/touch); cả hộp là link tới `/projects/<slug>` (vi) / `/en/projects/<slug>` – trang chi tiết làm ở phần 09 | Route đã chốt trong architecture |

## 4. File
- `src/components/home/{ProductsSection,SoftwareBox,ServicesSection,TikTokSection,PhoneCard,ContactInfo}.astro`, `src/components/islands/ServicePipeline.tsx`, `src/lib/format.ts` (+ test), `src/lib/pipeline.ts` (dựng danh sách job/log theo dịch vụ + quy mô, thuần, + test), cập nhật `HomePage.astro`, `src/i18n/ui.ts`.

## 5. Kiểm tra
- `npm run lint && npm run check && npm run test && npm run build`.
- agent-browser desktop/mobile, light/dark, vi/en: so với mockup; đổi dịch vụ/quy mô → pipeline chạy lại, tóm tắt đổi; "Gửi brief này" → cuộn tới liên hệ + `sessionStorage.contactBrief`; sao chép email báo "đã chép"; hộp xoay theo chuột; console sạch.

## 6. Thay đổi so với lúc duyệt
- Thêm file dùng chung: `ui/SectionHead.astro` (eyebrow + h2 + lead), `ui/buttonClasses.ts` (island dùng chung class với `Button.astro`), `lib/links.ts` (`isExternalUrl`, `getProductActionKey`).
- `formatViews` không dùng `Intl` compact (Node trả "12 N" cho vi) → tự cắt "12,4k"/"12.4k", "M" từ 1 triệu.
- Link `#` (dữ liệu mẫu) không mở tab mới; chỉ URL http(s) thật mới `target=_blank`.
- "Gửi brief này" là `<a href="#lien-he">` + ghi `sessionStorage.contactBrief` + sự kiện `contactprefill`; hằng/hàm cho phần 10 ở `src/lib/pipeline.ts` (`CONTACT_BRIEF_KEY`, `CONTACT_PREFILL_EVENT`, `parseContactBrief`).
- TikTok: `#maze-stage` giữ chỗ cho phần 08; câu dẫn bỏ ý mê cung (phần 08 thêm lại).
- Hộp sản phẩm trỏ `/projects/<slug>` → 404 tới phần 09.
- Kiểm tra trình duyệt: 4 section desktop light + mobile, pipeline đổi dịch vụ chạy lại, brief lưu đúng, sao chép email; console sạch.
