# Plan 07: Hero 3D căn phòng

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #07 · Chức năng: F01 · Mockup: `mockups/home.html` (`.hero`, script "HERO: room"), prototype `mockups/3d-c.html` · ADR-006
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md)

## 1. Mục tiêu
Cảnh 3D căn phòng làm việc (isometric) ở hero trang chủ, đúng prototype đã duyệt: màn hình (kinh nghiệm), điện thoại (TikTok), 3 hộp phần mềm trên kệ (sản phẩm), bảng trắng (dịch vụ), máy bay giấy (liên hệ). Bấm vật thể → camera zoom + card mô tả + link tới section. Đổi theme → đèn phòng đổi (nghe `themechange`).

## 2. Bối cảnh
- Có sẵn: `#hero-stage` trong `HomePage.astro` (phần 05), sự kiện `themechange` (02), content helpers (tên sản phẩm, màu, mô tả; follower; dịch vụ).
- Ràng buộc ADR-006: Three.js 0.187.x thuần, module TS `src/scripts/three/room.ts`, dynamic import sau khi trang hiển thị, chỉ render khi canvas trong màn hình, pixel ratio ≤ 1.5 trên mobile, reduced-motion → cảnh đứng yên, nội dung 2D đầy đủ vẫn có.
- Cần cài `three@~0.187.0` + `@types/three` (đã ghi trong architecture).

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Nội dung card + chữ trên texture | Lấy từ content/i18n (tên + màu + `summary` sản phẩm, follower, tên dịch vụ, chuỗi card trong `ui.ts`), truyền vào module qua `data-*` JSON trên `#hero-stage` | Song ngữ, một nguồn dữ liệu |
| 2 | Truy cập bàn phím / trình đọc màn hình | Dưới canvas có danh sách nút "điểm nóng" (5 chip: Kinh nghiệm, TikTok, Sản phẩm, Dịch vụ, Liên hệ); bấm/Enter = focus vật thể tương ứng như khi click. Canvas `aria-hidden`; card là vùng `role="region"` + `aria-live="polite"`, có nút đóng, Esc để đóng | Cảnh 3D không truy cập được bằng bàn phím nếu chỉ raycast |
| 3 | Không có WebGL / lỗi tải | Bắt lỗi, ẩn stage + chip, hero chỉ còn phần chữ (vẫn đủ nội dung) | Không để khung trống |
| 4 | Thời điểm tải | `IntersectionObserver` trên stage + `requestIdleCallback` (fallback `setTimeout`) rồi `import('../scripts/three/room')`; không tải trên màn hình < 860px nếu `navigator.connection.saveData` | Không chặn LCP (tiêu đề hero là LCP) |
| 5 | Mobile | Bản nhẹ: pixel ratio ≤ 1.5, tắt bóng, ít hình hơn trên kệ không cần; canvas nằm dưới phần chữ (chiều cao ~55svh) | NFR hiệu năng |
| 6 | Tạm dừng | Dừng vòng render khi stage ra khỏi màn hình hoặc tab ẩn (`visibilitychange`); dọn tài nguyên khi rời trang | Tiết kiệm pin |
| 7 | Câu dẫn hero | Giữ câu "Bấm vào bất cứ thứ gì trong phòng…"; nếu cảnh không tải được (quyết định 3) thì ẩn câu đó | Tránh nói tới thứ không có |

## 4. File
- `src/scripts/three/room.ts` (dựng cảnh, export `mountRoom(el, data): () => void` trả hàm dọn), `src/scripts/three/textures.ts` (canvas texture: màn hình code, điện thoại, hộp, bảng trắng), `src/lib/roomData.ts` (dựng payload dữ liệu thuần + test).
- `src/components/home/HeroRoom.astro` (stage + chip + card + script nạp lười), cập nhật `HomePage.astro`, `ui.ts`.
- `package.json`: `three`, `@types/three`.

## 5. Kiểm tra
- `npm run lint && npm run check && npm run test && npm run build`; JS của three tách chunk riêng, không nằm trong bundle chính.
- agent-browser: desktop/mobile, light/dark (đổi theme → đèn đổi), click vật thể (toạ độ) → card + link đúng section; chip bàn phím; Esc đóng; reduced-motion đứng yên; console sạch; hero chữ hiện trước khi cảnh tải.

## 6. Thay đổi so với lúc duyệt
- Stage phủ toàn hero (`inset-0`, như canvas của mockup, phòng lệch phải nhờ camera); trên mobile stage là 58svh dưới phần chữ.
- Thêm `src/scripts/three/css.ts` (đọc CSS variable; Fonts API đặt tên family có hậu tố băm nên canvas phải dùng stack từ `--font-*`). `room.ts` xuất thêm `preloadRoomFonts` và `parseRoomData` để script ở HeroRoom chỉ nạp đúng một chunk lười.
- Texture hộp dùng `summary` làm dòng phụ; card sản phẩm dùng `hook` làm nội dung (dài hơn, khớp mockup).
- Chip "Sản phẩm": bấm lần lượt duyệt 3 hộp rồi đóng. Card đóng dùng `inert` (không dùng visibility vì chuyển visibility làm `focus()` thất bại).
- Màu vật liệu accent/olive/mustard đọc từ token và đổi theo theme (giá trị dark của token).
- Fonts preload: `preloadRoomFonts` tải đúng font + subset tiếng Việt trước khi vẽ texture.
- Chunk three: ~550 KB raw / ~137 KB gzip, tách riêng, chỉ nạp lười (khớp ước tính ADR-006).
- Phiên chính sửa khi QA: khi zoom vào vật thể, phần chữ hero (desktop) mờ còn 15% để không đè lên cảnh (mockup bị đè).
- Còn lại (chấp nhận): không JS thì câu "Bấm vào bất cứ thứ gì trong phòng" vẫn hiện; LangHint có thể che chip với trình duyệt không có tiếng Việt (đóng được).
- Kiểm tra trình duyệt: light/dark (đèn đổi), zoom + card qua chip, Esc, reduced-motion đứng yên, WebGL bị chặn → ẩn stage, mobile 375px; console sạch.
