# Plan 14: Easter egg trong DevTools Console

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #14 · Người dùng yêu cầu (2026-12-12): mở DevTools Console thấy thông tin về mình theo kiểu vui, sáng tạo (cảm hứng từ ClickUp). Người dùng duyệt **cả 6 ý** Claude đề xuất.
> Chế độ chạy: Tuần tự

## 1. Mục tiêu
Dev mở Console thấy site "kể lại" như một chương trình đang chạy: banner chào, `git log` sự nghiệp, đối tượng `tien` có lệnh gõ được, thử thách DSA có thưởng, vài lệnh Unix giả và lời mời nhận freelance. Nội dung song ngữ theo trang. Không ảnh hưởng hiệu năng hay CSP, và không tạo `console.error`.

## 2. Nội dung (6 ý đã duyệt)
1. **Banner**: logo "T." bằng ký tự (dùng màu cam `#E2552F` và kem qua `%c`), dòng "👀 Ồ, bạn mở DevTools. Dev nhận ra dev rồi đấy." và gợi ý gõ `tien.help()`.
2. **`git log` sự nghiệp**: in giống `git log --oneline --graph`, lấy từ `experience.json` (id, ref, message, when), lọc theo ngôn ngữ.
3. **`window.tien`**:
   - `help()`: in bảng lệnh.
   - `whoami()`: tên, chức danh, công ty, thành phố, TikTok.
   - `hire()`: điền sẵn form bằng cơ chế `contactBrief` / `contactprefill` có sẵn, lời nhắn "Mình tìm thấy bạn qua DevTools 👀", rồi cuộn tới `#lien-he`. Nếu không ở trang chủ thì chuyển về trang chủ đúng ngôn ngữ.
   - `tiktok()`: mở kênh ở tab mới (`noopener`).
   - `stack()`: in `console.table` kỹ năng từ `skills.json`.
   - `challenge()` và `solve(answer)`: xem ý 4.
4. **Thử thách DSA**:
   - 4-5 bài nhỏ (two sum, valid parentheses, binary search, đếm SQL…), chọn theo ngày.
   - `solve()` so sánh sâu (số, boolean, mảng). Sai thì in "Wrong Answer 😅" kèm gợi ý.
   - Đúng thì in "Accepted ✅", phát sự kiện `window` tên `roomparty` và mở khóa lệnh `tien.secret()` (một lời cảm ơn và mời liên hệ).
   - Trên trang chủ, phòng 3D chạy **party mode** khoảng 4 giây: đèn bàn đổi màu theo nhịp. Khi người dùng bật reduced-motion thì chỉ đổi màu một lần.
5. **Lệnh Unix giả** (getter trên `window`, chỉ chạy khi được gõ):
   - `sudo` in "sudo: thiếu lệnh, thử sudo.hire.tien".
   - `sudo.hire.tien` in "Permission granted ✅" rồi gọi `tien.hire()`.
   - `rm` in "Bình tĩnh, đây là portfolio chứ không phải server production 😄".
   - `ls` in danh sách "thư mục" (sections).
   - Getter không ghi đè thuộc tính sẵn có của `window`.
6. **Lời mời ngược kiểu ClickUp**: "Bạn đang tìm dev? Mình đang nhận dự án freelance → tien.hire()".

## 3. Kỹ thuật
- **Logic thuần** trong `src/lib/consoleEgg.ts`: danh sách bài, `pickChallenge(date)`, `isCorrect(challenge, answer)`, `formatGitLog(entries)`, `bannerLines()`. Có test đầy đủ ở `consoleEgg.test.ts`.
- **Client** trong `src/scripts/consoleEgg.ts`: đọc dữ liệu, in ra console, gắn `window.tien` và các getter.
- **Nạp**: `BaseLayout` có một `<script>` (Astro bundle) gọi `whenIdle()` từ `src/scripts/lazy.ts`, rồi `import()` động `consoleEgg`. Không tăng JS ban đầu đáng kể.
- **Dữ liệu**: `BaseLayout` render `<script type="application/json" id="console-data">` chứa:
  - lang, tên, chức danh, công ty, thành phố, link TikTok;
  - kinh nghiệm rút gọn, kỹ năng;
  - chuỗi i18n `console.*`, đường dẫn trang chủ theo ngôn ngữ.
  Script JSON không thực thi nên không cần hash CSP.
- **Chuỗi hiển thị**: key `console.*` trong `src/i18n/ui.ts` (vi và en), đúng conventions không hard-code.
- **Party mode**: `room.ts` nghe `roomparty` (gỡ khi dispose qua `signal`), đổi màu và cường độ `lamp`, rồi trả về giá trị cũ. Gọi `requestRender()`.
- Chỉ dùng `console.log` / `console.info` / `console.table`. Lighthouse trừ điểm khi console có error.

## 4. Task (tuần tự)
- [x] T1 `consoleEgg.ts` (lib) + test.
- [x] T2 Key i18n `console.*` + dữ liệu JSON trong `BaseLayout` + script nạp lười.
- [x] T3 `src/scripts/consoleEgg.ts` (in banner, git log, lời mời; `window.tien`; getter).
- [x] T4 Party mode trong `room.ts`.

## 5. Kiểm tra cuối
- `npm run lint && npm run check && npm run test && npm run build`.
- agent-browser:
  - Đọc console trang `/` và `/en/`: có banner, git log, lời mời.
  - Chạy thử `tien.help()`, `tien.whoami()`, `tien.challenge()`, `tien.solve(...)` (cả sai lẫn đúng), `sudo.hire.tien`, `rm`, `ls`.
  - Party mode chạy trên trang chủ. `tien.hire()` điền sẵn form.
  - Không có lỗi CSP hay error trong console.

## 6. Thay đổi so với lúc lập plan
- `ContactBrief` bắt buộc có dịch vụ và quy mô, nên thêm `ContactNote { message }` (`pipeline.ts`, có test). Form nhận note để `tien.hire()` chỉ điền lời nhắn.
- `csp.ts`: bỏ qua thêm `application/json` khi hash (script JSON không chạy).
- Đề bài và gợi ý của thử thách để thành cặp vi/en trong `consoleEgg.ts` (dữ liệu, không phải chuỗi giao diện); các chuỗi còn lại nằm trong `ui.ts` (`console.*`).
- 5 bài: Two Sum, Valid Parentheses, Binary Search, SQL COUNT, Remove Duplicates; xoay theo ngày.
- Banner vẽ chữ "T." (bản đầu bị thành "T!", phiên chính đã sửa).
- Mỗi trang thêm khoảng 4 KB JSON nội tuyến.
