# Portfolio cá nhân (dungtienne.id.vn)

Portfolio song ngữ Việt/Anh của một Software Engineer kiêm TikTok creator (DSA/Leetcode/SQL) và freelancer: giới thiệu bản thân, sản phẩm cá nhân, dịch vụ, để khách hàng liên hệ.

> Dự án được quản lý theo quy trình **project-lifecycle**. Tài liệu trong `docs/` là nguồn sự thật. Mỗi phiên mới không nhớ gì về phiên trước, nên hãy đọc tài liệu trước khi làm.

## Bắt đầu mỗi phiên
1. Đọc `docs/progress.md` để biết giai đoạn hiện tại, việc đang dở và bước tiếp theo.
2. Đọc các tài liệu liên quan tới việc sắp làm (bản đồ bên dưới).
3. Tóm tắt ngắn cho người dùng biết mình đang ở đâu rồi mới bắt đầu.

## Quy tắc bắt buộc
- **Không tự ý thay đổi** tech stack, kiến trúc, cấu trúc thư mục, conventions, design tokens hay phạm vi chức năng đã chốt. Nếu thấy cần đổi hoặc yêu cầu mâu thuẫn với tài liệu: dừng lại, giải thích ảnh hưởng, hỏi người dùng. Nếu được đồng ý thì ghi ADR vào `docs/decisions.md`, cập nhật tài liệu, rồi mới sửa code.
- Code theo đúng `docs/conventions.md` và theo pattern của code hiện có.
- Mỗi phần việc ở giai đoạn 5: vào **Plan mode** trước khi sửa code, hỏi người dùng mọi quyết định nghiệp vụ (không tự quyết), chia plan thành task/đợt, chờ duyệt, lưu plan vào `docs/plans/NN-ten-phan-viec.md`, rồi giao sub-agent triển khai. Mặc định tuần tự; **chỉ chạy song song khi người dùng đồng ý**.
- **Ủy quyền của người dùng (2026-12-12):** làm tuần tự các phần việc trong backlog mà không cần dừng chờ duyệt; được tự quyết các quyết định nghiệp vụ/kỹ thuật thay người dùng (ghi rõ "Claude tự quyết theo ủy quyền" trong plan + requirements/decisions); được bỏ qua Plan mode nhưng **vẫn phải viết plan** vào `docs/plans/` trước khi code; sau mỗi phần việc phải tự test trên trình duyệt (agent-browser). Việc cần tài khoản/đăng nhập của người dùng thì làm phần chuẩn bị được, rồi ghi lại bước người dùng cần làm.
- Chọn model cho sub-agent: research/phân tích → nhẹ (Haiku); triển khai → tầm trung (Sonnet); brainstorm, nghiệp vụ, lập plan → phiên chính (model hiện tại/mạnh).
- Làm xong một phần việc thì **cập nhật tài liệu** (progress, và architecture/requirements/decisions/ui-design nếu bị ảnh hưởng). Tài liệu chưa cập nhật thì chưa tính là xong.
- Nội dung: **không làm nổi bật riêng .NET** (xem quy tắc trình bày kỹ năng trong requirements).
- Trước khi kết thúc phiên, cập nhật "Nhật ký phiên" trong `docs/progress.md`, kèm bước tiếp theo cụ thể.

## Trạng thái giai đoạn
| Giai đoạn | Trạng thái |
|---|---|
| 1. Yêu cầu & nghiệp vụ | Đã chốt (2026-12-11) |
| 2. Kiến trúc & tech stack | Đã chốt (2026-12-11) |
| 3. Conventions | Đã chốt (2026-12-11) |
| 4. Giao diện mẫu | Đã chốt (2026-12-12) |
| 5. Code | Đang làm |

## Tech stack đã chốt
Astro 7 (static; adapter `@astrojs/cloudflare` 14 chỉ cho `/api/contact`), TypeScript strict, Tailwind CSS 4, React 19 (chỉ island), Three.js 0.187 (hero 3D + TikTok, ADR-006), Content Collections (Markdown/JSON), i18n vi (`/`) + en (`/en/`), host Cloudflare Workers Static Assets, form liên hệ: Worker + Resend 6 + Turnstile. Chi tiết: `docs/architecture.md`.

## Skills cho stack
- Code component/page/content/adapter Astro: dùng skill `astro` (cài lại: `npx skills add astrolicious/agent-skills --skill astro -y`).
- Styling, design tokens, dark mode: dùng skill `tailwind-design-system` (cài lại: `npx skills add wshobson/agents --skill tailwind-design-system -y`).
- Test trình duyệt: `agent-browser` (global). Skill mâu thuẫn với `docs/conventions.md` thì làm theo conventions.

## Lệnh thường dùng
- Cài: `npm ci` (Node ≥ 22.23.4, khuyến nghị 24 – `.nvmrc`)
- Dev: `npm run dev` (http://localhost:4321)
- Kiểm tra trước khi coi là xong: `npm run lint && npm run check && npm run test && npm run build`
- Format: `npm run format` · Thử cấu hình Cloudflare: `npx wrangler deploy --dry-run`

## Bản đồ tài liệu
- `docs/requirements.md`: nghiệp vụ, chức năng (mã Fxx), yêu cầu phi chức năng
- `docs/architecture.md`: kiến trúc, cấu trúc thư mục, data model, API, biến môi trường
- `docs/conventions.md`: quy ước code (có ví dụ)
- `docs/ui-design.md` + `mockups/`: màn hình, design tokens, mockup HTML
- `docs/progress.md`: backlog, đã xong, nhật ký phiên
- `docs/decisions.md`: nhật ký quyết định (ADR)
- `docs/plans/`: plan đã duyệt của từng phần việc giai đoạn 5
- `docs/content-checklist.md`: nội dung thật người dùng cần gửi (phần 12)
- `docs/deploy.md`: các bước deploy người dùng cần làm (GitHub, Cloudflare, tên miền, Turnstile, Resend)
