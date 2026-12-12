# Plan 13: Tăng cường bảo mật

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #13 · Yêu cầu người dùng (2026-12-12): "research các best practices bảo mật bằng các sub-agent để áp dụng vào dự án"
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md)

## Context
Site đã chạy thật ở `dungtienne.id.vn`. 3 sub-agent Haiku đã research (2026-12-12): (1) header và trình duyệt, (2) API `/api/contact`, (3) repo, CI, chuỗi phụ thuộc, tài khoản và DNS. Plan này lọc kết quả thành việc sửa code, cùng danh sách việc người dùng tự làm trên dashboard.

## 1. Đã ổn (không đổi)
- CSP dùng hash cho script nội tuyến, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri`, `form-action`. Có `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Form liên hệ đã có:
  - Turnstile fail-closed, timeout 8s; honeypot; giới hạn body 16 KB và độ dài từng trường.
  - Email dạng text; `to` cố định, khách chỉ nằm ở `replyTo` (không thành open relay).
  - Log không chứa dữ liệu khách; trả `no-store`; không có CORS.
- Git: `.gitignore` đủ (`.env`, `.dev.vars`, `.wrangler`). Quét lịch sử không thấy secret. `npm audit`: 0 lỗ hổng.

## 2. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | `style-src 'unsafe-inline'` | **Giữ**, ghi nhận là rủi ro chấp nhận | Astro và Font sinh 5-7 thẻ `<style>` nội tuyến mỗi trang. Tách `style-src-attr` thì phải hash cả style, dễ vỡ, lợi ích thấp vì script đã khóa chặt. |
| 2 | `strict-dynamic`, COEP, Trusted Types | **Không làm** | `strict-dynamic` bỏ qua allowlist (Turnstile, Analytics). COEP chặn iframe TikTok. Trusted Types xung đột với script bên thứ ba. |
| 3 | HSTS | Bật ở **dashboard** (Edge Certificates), không đặt trong `_headers` | Phủ cả response của Worker. Bắt đầu 6 tháng, chưa preload. |
| 4 | Rate limit `/api/contact` | **WAF rate limiting rule** trên dashboard (gói free có 1 rule) | Không chắc binding `ratelimits` có trên gói free. Rule WAF chặn trước khi tới Worker. |
| 5 | Turnstile `hostname` | So với host của chính request (`new URL(request.url).hostname`). Bỏ qua khi dùng secret test chính thức `1x000…AA`. | Chạy đúng trên domain thật, workers.dev, preview và localhost mà không cần danh sách cứng. |
| 6 | CSRF | Từ chối `Sec-Fetch-Site: cross-site` và `Origin` khác host, trả 403 với mã mới `FORBIDDEN` | Bảo vệ nhiều lớp (CORS preflight đã chặn phần lớn). `security.checkOrigin` của Astro bỏ qua JSON. |
| 7 | `workers_dev` | **Giữ** `true` | Preview URL dựa vào workers.dev; canonical đã trỏ về domain chính nên không lo trùng nội dung. |
| 8 | Liên hệ trong `security.txt` | Email công khai đã có trên site | Người dùng đã đồng ý công khai email này. |
| 9 | Pin GitHub Actions | Pin SHA bản v4.4.0 (giữ major v4); Dependabot đề xuất nâng | Không đổi hành vi CI trong phần này. |
| 10 | Dependabot và các bản đã pin (ADR) | Bỏ qua bản major của `@astrojs/cloudflare` và `typescript` | Hai bản này được pin có chủ đích. Nâng major cần ADR mới. |

## 3. Task (một đợt, tuần tự)
- [x] **T1 Header tĩnh**: `public/_headers`:
  - Thêm `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `X-Permitted-Cross-Domain-Policies: none`, `Origin-Agent-Cluster: ?1`.
  - Mở rộng `Permissions-Policy` thêm `browsing-topics=(), accelerometer=(), gyroscope=(), magnetometer=()`.
  - Ngoại lệ `Cross-Origin-Resource-Policy: cross-origin` cho `/og/*`, `/favicon.svg`, `/icon-*.png`, `/apple-touch-icon.png`, để ảnh chia sẻ và icon dùng được từ site khác.
- [x] **T2 Header của API**: response JSON của `/api/contact` thêm `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`. Lý do: `_headers` không áp cho response do Worker tạo.
- [x] **T3 Turnstile**: `verifyTurnstile` nhận `expectedHostname?`. Khi kiểm tra thành công mà `hostname` khác thì trả `rejected`. Có test.
- [x] **T4 Origin/CSRF**: handler trả 403 `FORBIDDEN` khi `Sec-Fetch-Site: cross-site` hoặc `Origin` khác origin request. Thêm mã lỗi `FORBIDDEN` vào kiểu và vào thông báo của form (dùng `contact.serverError` hoặc key mới). Có test.
- [x] **T5 Làm sạch email**: `contactEmail.ts` bỏ thêm ký tự bidi (U+202A-202E, U+2066-2069) và zero-width (U+200B-200F, U+FEFF) trong tên/tiêu đề. Có test.
- [x] **T6 security.txt**: tạo `public/.well-known/security.txt` gồm Contact, Expires 2027-12-12, Canonical, Preferred-Languages vi, en.
- [x] **T7 CI**:
  - `ci.yml`: `permissions: contents: read`, pin SHA và `persist-credentials: false`, bước `npm audit --omit=dev --audit-level=high`.
  - Tạo `.github/dependabot.yml`: npm và github-actions chạy hằng tuần, gom minor/patch thành một nhóm, bỏ qua major của `@astrojs/cloudflare` và `typescript`.

## 4. Việc người dùng làm trên dashboard (ghi vào `docs/deploy.md`)
- Cloudflare:
  - SSL/TLS → Edge Certificates: bật **HSTS** (max-age 6 tháng, chưa includeSubDomains/preload); Minimum TLS **1.2**; bật TLS 1.3.
  - Security → WAF → **Rate limiting rule**: `POST /api/contact`, 5 request / 10 giây / IP → Block.
  - Giữ tắt Rocket Loader, Auto Minify JS, Email Obfuscation, Bot Fight Mode.
- DNS:
  - `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:<email>`, sau 2 tuần chuyển `p=quarantine`.
  - DNSSEC nếu nhà đăng ký `.id.vn` hỗ trợ bản ghi DS.
- GitHub:
  - Bật Secret scanning + Push protection, Dependabot alerts/security updates, CodeQL default setup.
  - Tạo ruleset cho `main`: bắt buộc check `quality`, chặn force push và xóa nhánh.
  - Cloudflare GitHub app chỉ được cấp quyền vào repo này.
- Tài khoản: 2FA (passkey/TOTP) cho GitHub, Cloudflare, Resend. Resend key loại Sending-only, giới hạn domain.

## 5. Kiểm tra cuối
- `npm run lint && npm run check && npm run test && npm run build`. `npx wrangler deploy --dry-run`.
- `wrangler dev` trên bản build:
  - `curl -I` vào `/`, `/og/home-vi.png`, `/api/contact`, `/.well-known/security.txt` để kiểm header.
  - POST có `Origin` lạ phải trả 403.
- Trình duyệt: trang chủ không có lỗi CSP; Turnstile và cảnh 3D vẫn chạy.

## 6. Thay đổi so với lúc lập plan
- T3: response thiếu `hostname` cũng tính là sai (bị từ chối) khi có `expectedHostname`.
- T4: `FORBIDDEN` không cần key i18n mới, vì form đã hiện `contact.serverError` cho mọi lỗi khác.
- Kiểm tra trình duyệt trên bản build + `wrangler dev` (khóa test): Turnstile ra "Thành công", 2 cảnh 3D chạy, console không có lỗi CSP. Chưa thử được player TikTok vì chưa có link video thật (COOP/CORP không ảnh hưởng iframe nhúng).
- Việc dashboard ghi ở `docs/deploy.md` bước 5.
