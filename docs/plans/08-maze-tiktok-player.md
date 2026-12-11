# Plan 08: Mê cung 3D (BFS/DFS/A*) + player TikTok

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #08 · Chức năng: F04 · Mockup: `mockups/home.html` (`#tiktok`, script "TIKTOK: maze + pathfinding") · ADR-006
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md)

## 1. Mục tiêu
Section TikTok có mê cung 3D như mockup: sinh mê cung (DFS + vài lối mở thêm), chạy BFS / DFS / A* (mặc định A*) tô ô đã duyệt + đường đi, bi lăn theo đường; nút "mê cung mới"; bấm ô để đặt đích; tự chọn đích ngẫu nhiên sau 4s rảnh; dòng thống kê. Bấm thẻ video → xem ngay trên trang.

## 2. Bối cảnh
- Có sẵn: `#maze-stage` trong `TikTokSection.astro` (phần 06), pattern nạp lười + dọn tài nguyên + đọc token/font của phần 07 (`HeroRoom.astro`, `scripts/three/room.ts`, `css.ts`), `PhoneCard.astro` (link ngoài), `isExternalUrl` (`lib/links.ts`).

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Thuật toán | Thuần TS trong `src/lib/maze.ts` (sinh mê cung có seed, BFS, DFS, A* Manhattan, trả về thứ tự duyệt + đường đi) – có test; `scripts/three/maze.ts` chỉ vẽ | Kiểm thử được, đúng conventions "logic trong lib" |
| 2 | Điều khiển | Nút thuật toán là radiogroup (3 chip `aria-pressed`/radio), nút "mê cung mới ↻"; dòng thống kê `aria-live="polite"` chỉ báo khi chạy xong ("A*: duyệt 132 ô, đường dài 41") | Bàn phím + trình đọc màn hình dùng được |
| 3 | Đặt đích bằng bàn phím | Không bắt buộc (bấm ô chỉ là "trò vui" thêm); chạy lại bằng nút thuật toán là đủ | Tránh điều hướng lưới 21×21 phức tạp |
| 4 | Player TikTok | Bấm thẻ (có URL video TikTok thật dạng `/video/<id>`) → mở `<dialog>` chứa iframe `https://www.tiktok.com/player/v1/<id>` (chỉ tạo iframe khi mở – facade); đóng bằng nút/Esc/bấm nền, gỡ iframe khi đóng. URL không phải video TikTok (`#`, link profile) → giữ hành vi link như phần 06 | Không tải script/cookie TikTok cho người không xem |
| 5 | Hiệu năng / a11y | Như ADR-006 + phần 07: nạp lười khi section gần vào màn hình, render chỉ khi thấy, mobile 15×15 + không bóng, reduced-motion → hiện kết quả cuối ngay (không animation duyệt/bi lăn); canvas `aria-hidden`, có mô tả chữ | NFR |
| 6 | Câu dẫn | Thêm lại ý mê cung vào `tiktok.lead` khi cảnh tải được (ẩn nếu lỗi WebGL, như hero) | Nhất quán với phần 07 |

## 4. File
- `src/lib/maze.ts` (+ `maze.test.ts`), `src/scripts/three/maze.ts` (`mountMaze(el, opts): () => void`), `src/components/home/MazeStage.astro` (stage + điều khiển + script nạp lười), `src/components/home/TikTokPlayer.astro` (dialog + script), `src/lib/tiktok.ts` (`getTikTokVideoId(url)`, + test), cập nhật `TikTokSection.astro`, `PhoneCard.astro`, `ui.ts`.

## 5. Kiểm tra
- `npm run lint && npm run check && npm run test && npm run build`; chunk three dùng chung giữa room và maze (không nhân đôi).
- agent-browser desktop/mobile, light/dark: mê cung hiện đúng vị trí như mockup, không đè chữ; đổi BFS/DFS/A* thấy số ô duyệt khác nhau; mê cung mới; bấm ô đặt đích; reduced-motion; thẻ video với URL thử `https://www.tiktok.com/@x/video/7234567890123456789` mở dialog có iframe, Esc đóng và iframe bị gỡ; console sạch.

## 6. Thay đổi so với lúc duyệt
- Thêm `MazeControls.astro`, `src/lib/mazeLabels.ts` (+test), `src/scripts/lazy.ts` (`whenVisible`, `whenIdle`, `saveDataOn` – dùng chung với HeroRoom), `src/scripts/three/dispose.ts` (dọn scene dùng chung), `formatCount` trong `format.ts`.
- PhoneCard vẫn là `<a href>` (chạy khi không JS); JS chặn click trái thường khi có id video để mở dialog.
- Khung chữ TikTok `pointer-events-none` (chỉ nội dung nhận sự kiện) để không chặn click lên mê cung (mockup bị lỗi này).
- Đổi thuật toán chạy lại từ ô xuất phát lần trước; bấm ô khi bi đang lăn thì xuất phát từ vị trí bi. Thông báo `aria-live` chỉ khi người dùng thao tác (đích tự động 4s không đọc).
- Camera vừa khung trên màn rộng-thấp: `max(0.66N, 0.75N/aspect)`; cột cờ dùng `--color-ink` để thấy ở dark mode. Lưới cố định lúc mount (21 desktop / 15 mobile).
- Chunk three dùng chung (~132 KB gzip), maze ~5 KB, room ~6 KB gzip.
- Phiên chính sửa khi QA: dòng commit git graph làm tràn ngang trên mobile (405px/375px) → `minmax(0,1fr)` + `overflow-wrap: anywhere`.
- Chưa thử phát video TikTok thật (chỉ có id giả) → thử lại ở phần 12 khi có link thật.
