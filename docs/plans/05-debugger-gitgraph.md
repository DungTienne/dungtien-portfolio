# Plan 05: Trang chủ (1) – Hero 2D, Debugger, Git graph

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #05 · Chức năng: F01 (phần chữ của hero), F02 · Mockup: `mockups/home.html` (hero copy, `#gioi-thieu`, `#kinh-nghiem`)
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md)

## 1. Mục tiêu
Trang chủ (vi + en) có: phần chữ của hero (tiêu đề, mô tả, 2 CTA – canvas 3D thêm ở phần 07), section **Giới thiệu dạng debugger** và **Kinh nghiệm dạng git graph**, giống mockup, dữ liệu lấy từ content (phần 04).

## 2. Bối cảnh
- Có sẵn: `BaseLayout` (prop `overlay`), `Header`, `Button`, `Chip`, `Eyebrow`, `src/components/pages/HomePage.astro` (đang là trang demo – thay thế), i18n `useTranslations`, `localizePath`; content: `getProfile`, `getDebuggerSteps`, `getSkills`, `getExperience`, `pickL10n`.
- Mockup tham chiếu: `mockups/home.html` – CSS `.dbg-*`, `.ide`, `.code`, `.panes`, `.vars`, `.keys`, `.git*`, `.commit*`; JS `renderStep`, `dbgScroll`, `drawGit`, `gitScroll` (đã chạy ổn, kể cả bản sửa lỗi: keyTimers, `&lt;pending&gt;`, vars 6 dòng gần nhất, ẩn Variables trên mobile, vẽ đường git từ dưới lên, z-index SVG).

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Debugger, git graph dùng React hay không | **Component `.astro` + `<script>` TS** (progressive enhancement), không React | Nội dung render sẵn HTML (SEO, không JS vẫn đọc được); tương tác chỉ là đổi class theo cuộn, không cần state framework – đúng tinh thần "ưu tiên .astro" |
| 2 | Không có JS / `prefers-reduced-motion` | Debugger hiện trạng thái cuối (mọi dòng đã chạy, toàn bộ caption dạng danh sách, toolbox đủ phím), không sticky; git graph vẽ sẵn toàn bộ | Không giấu nội dung sau animation |
| 3 | Tên trong code debugger | Chèn `profile.name` vào token code/vars có placeholder `{name}` thay vì lặp "Họ Tên" trong `debugger.json` | Người dùng chỉ sửa tên ở `profile.json` |
| 4 | Hero tạm (trước phần 07) | Khối chữ hero bên trái + vùng phải để trống có viền mảnh, chiều cao 100svh, `overlay` header | Phần 07 chỉ cần gắn canvas vào vùng này |
| 5 | Chuỗi giao diện mới | Thêm vào `ui.ts` (hero, nhãn section, nút step over/lùi, `resolve() →`, "git log --graph --all", tiêu đề lane, mô tả) | Conventions: không hard-code chuỗi |

## 4. File
- `src/components/home/HeroCopy.astro`, `DebuggerIntro.astro`, `GitGraph.astro` (+ script tương ứng trong component, logic tính toán thuần tách ra `src/lib/debugger.ts`, `src/lib/gitGraph.ts` để test).
- `src/components/pages/HomePage.astro` ghép: Hero → `#gioi-thieu` → `#kinh-nghiem` (các section sau thêm ở 06).
- `src/i18n/ui.ts` thêm key; `src/content/data/debugger.json` đổi tên thành `{name}`.
- Test: `src/lib/debugger.test.ts` (gộp biến theo bước, giới hạn 6 biến gần nhất, đánh dấu biến mới, map tiến độ cuộn → bước), `src/lib/gitGraph.test.ts` (tính lane path: commit cùng lane nối từ cũ → mới, nhánh tách/merge tìm đúng commit gốc).

## 5. Kiểm tra
- `npm run lint && npm run check && npm run test && npm run build`.
- agent-browser 1280×800 + 390×844, vi + en, light + dark: so với mockup; cuộn qua debugger thấy từng bước đổi, nút step over/lùi chạy; git graph vẽ từ dưới lên, bấm commit mở diff (`aria-expanded`); bật reduced-motion → trạng thái cuối; console sạch.

## 6. Thay đổi so với lúc duyệt
- Thêm `Keycap.astro` (dùng chung cho toolbox). Khung IDE dùng `role="group"` + aria-label (mockup dùng `role="img"` sẽ giấu nút step với trình đọc màn hình).
- Màu IDE cố định tối khai báo thành biến `--ide-*` trong component.
- Không JS: git graph hiện chấm + diff, **không có đường nối lane** (đường được vẽ theo đo layout) – chấp nhận.
- Phiên chính sửa khi test trình duyệt: công thức vẽ git graph theo mockup chỉ vẽ xong commit mới nhất khi nó đã trôi khỏi màn hình → đổi cửa sổ tiến độ thành "đỉnh đồ thị đi từ 90% → 25% chiều cao viewport" (`revealCutoff`, test cập nhật).
- `[Tên công ty]` trong caption/commit chưa thay từ `profile.company` → điền nội dung thật ở phần 12.
- Câu dẫn hero nhắc tới "căn phòng" 3D – hợp lý sau phần 07.
- Kiểm tra trình duyệt: hero, debugger (cuộn từng bước, step over/lùi, toolbox, `Promise { <pending> }` hiển thị đúng), git graph (vẽ dưới lên, mở diff) ở desktop light vi + mobile dark en; console sạch.
