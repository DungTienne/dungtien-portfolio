# Hướng dẫn deploy (người dùng thực hiện)

> Chuẩn bị ngày 2026-12-12 (phần 03). Repo đã có sẵn: `wrangler.jsonc`, CI `.github/workflows/ci.yml`. Các bước dưới cần tài khoản của bạn nên Claude không tự làm.
> Làm xong bước nào thì đánh dấu, và báo lại để Claude cập nhật `progress.md`.

## Bước 1 · Đưa code lên GitHub (repo public)
- [ ] Trong thư mục dự án, chạy:
  ```bash
  gh repo create portfolio --public --source . --push
  ```
  (hoặc tạo repo rỗng trên github.com rồi `git remote add origin … && git push -u origin main`).
- [ ] Mở tab **Actions** trên GitHub, kiểm tra workflow **CI** chạy xanh.

## Bước 2 · Tạo Worker trên Cloudflare và nối với GitHub
- [ ] Đăng nhập dash.cloudflare.com → **Workers & Pages** → **Create** → **Import a repository** → chọn repo `portfolio`.
- [ ] Cấu hình build:
  | Mục | Giá trị |
  |---|---|
  | Project name | `portfolio` (phải trùng `name` trong `wrangler.jsonc`) |
  | Build command | `npm run build` |
  | Deploy command | `npx wrangler deploy` |
  | Preview command (non-production branch) | `npx wrangler preview` (mặc định mới của Cloudflare, wrangler ≥ 4.173; bản cũ: `npx wrangler versions upload`) |
  | Root directory | `/` |
- [ ] **Settings → Variables and Secrets → Build variables**: `NODE_VERSION = 24`, `PUBLIC_SITE_URL = https://dungtienne.id.vn`.
- [ ] Bấm deploy lần đầu, mở link `portfolio.<tài-khoản>.workers.dev` để kiểm tra.
- [ ] Thử tạo một branch, push → Cloudflare comment link **preview** trên commit/PR.

## Bước 3 · Gắn tên miền dungtienne.id.vn
- [ ] Cloudflare → **Add a domain** → nhập `dungtienne.id.vn` → gói Free.
- [ ] Vào trang quản lý tên miền ở nhà đăng ký `.id.vn`, đổi **nameserver** sang 2 nameserver Cloudflare cung cấp. Chờ trạng thái **Active** (vài phút đến vài giờ).
- [ ] Worker `portfolio` → **Settings → Domains & Routes → Add → Custom domain** → `dungtienne.id.vn` (thêm cả `www.dungtienne.id.vn` nếu muốn).
- [ ] **Analytics → Web Analytics**: bật cho `dungtienne.id.vn` (không cần sửa code khi dùng qua proxy Cloudflare). CSP trong `public/_headers` đã cho phép `static.cloudflareinsights.com` (script) và `cloudflareinsights.com` (gửi dữ liệu). Giữ **Rocket Loader** và **Auto Minify JavaScript** ở trạng thái tắt: chúng sửa script nội tuyến và làm hash CSP sai (ADR-007).

## Bước 4 · Dịch vụ cho form liên hệ (cần trước phần 10)
- [ ] **Turnstile**: Cloudflare → Turnstile → Add widget, domain `dungtienne.id.vn` (+ `localhost` để test), chế độ Managed → lấy **Site key** và **Secret key**.
- [ ] **Resend**: tạo tài khoản resend.com → **Domains → Add** `dungtienne.id.vn` → thêm các bản ghi DNS (SPF, DKIM) mà Resend đưa vào Cloudflare DNS → chờ Verified → tạo **API key** (quyền Sending).
- [ ] Đặt biến cho Worker. Có **hai chỗ khác nhau** trong Settings: **Variables and Secrets** (đầu trang, Worker đọc lúc chạy) và **Build → Variables and secrets** (chỉ dùng lúc build). 4 dòng đầu đặt ở chỗ thứ nhất (loại **Secret** cho 2 dòng đầu); `PUBLIC_*` và `NODE_VERSION` ở chỗ thứ hai. `wrangler.jsonc` có `keep_vars: true` nên biến Text trên dashboard không bị xóa khi deploy:
  | Tên | Loại | Giá trị |
  |---|---|---|
  | `RESEND_API_KEY` | Secret | API key của Resend |
  | `TURNSTILE_SECRET_KEY` | Secret | Secret key Turnstile |
  | `CONTACT_TO_EMAIL` | Text | email bạn muốn nhận liên hệ |
  | `CONTACT_FROM_EMAIL` | Text | ví dụ `no-reply@dungtienne.id.vn` |
  | `PUBLIC_TURNSTILE_SITE_KEY` | Build variable | Site key Turnstile |
- [ ] Có thể thử form ngay không cần tài khoản: `.dev.vars.example` / `.env.example` đã ghi sẵn khóa test chính thức của Turnstile (luôn pass); thiếu `RESEND_API_KEY` thì `/api/contact` trả `SEND_FAILED`. Khóa test chỉ dùng khi phát triển, không dùng ở production.
- [ ] Để chạy thử trên máy: chép `.dev.vars.example` → `.dev.vars`, `.env.example` → `.env` và điền giá trị (hai file này đã nằm trong `.gitignore`).

## Khi cần đăng nhập wrangler trên máy
```bash
npx wrangler login
```
