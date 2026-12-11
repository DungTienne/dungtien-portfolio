# Plan 03: Pipeline deploy (chuẩn bị)

> Trạng thái: Đã xong phần chuẩn bị (2026-12-12) · chờ người dùng thực hiện các bước cần tài khoản
> Backlog: #03 · Chức năng: hạ tầng · Mockup: -
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md), không chờ duyệt

## 1. Mục tiêu
Mọi thứ trong repo sẵn sàng để nối GitHub + Cloudflare Workers Builds: CI kiểm tra chất lượng, cấu hình Worker bật preview theo branch, và hướng dẫn từng bước cho người dùng. Người dùng yêu cầu: **chỉ chuẩn bị**, không tạo repo / không deploy (2026-12-12).

## 2. Bối cảnh
- `gh` đã đăng nhập (tài khoản của người dùng) nhưng không dùng để tạo repo theo yêu cầu; `wrangler` chưa đăng nhập.
- Adapter Cloudflare 14 sinh `main`/`assets` lúc build; `wrangler.jsonc` chỉ cần cấu hình chung.

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Kiểm tra chất lượng khi push/PR | GitHub Actions `ci.yml`: Node 24, `npm ci`, lint, check, test, build | Workers Builds chỉ build/deploy; CI chặn lỗi trước khi merge |
| 2 | Preview theo branch | `preview_urls: true`, `workers_dev: true`; Workers Builds: branch khác `main` chạy `npx wrangler versions upload` (link preview), `main` chạy `npx wrangler deploy` | Đúng quy trình branch → preview → merge đã chốt |
| 3 | Log | `observability.enabled: true` | Cần Workers Logs để xem lỗi `/api/contact` (phần 10) |
| 4 | Tên miền | Chuyển nameserver `dungtienne.id.vn` về Cloudflare rồi thêm Custom Domain cho Worker | Cần zone trên Cloudflare để Resend verify DNS và Turnstile |

## 4. Task
- [x] T1 `wrangler.jsonc`: preview_urls, workers_dev, observability.
- [x] T2 `.github/workflows/ci.yml`.
- [x] T3 `docs/deploy.md`: các bước người dùng làm + giá trị cần điền.

## 5. Kiểm tra
- `npx wrangler deploy --dry-run` đọc được cấu hình; lint (prettier) pass với file mới.

## 6. Thay đổi so với lúc duyệt
_(trống)_
