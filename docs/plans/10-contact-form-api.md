# Plan 10: Form liên hệ + `/api/contact`

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #10 · Chức năng: F05 · Mockup: `mockups/home.html` (`#lien-he` cột phải: form, Turnstile, các trạng thái, máy bay giấy) · ADR-005
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md)

## 1. Mục tiêu
Form liên hệ thật trên trang chủ (vi/en) thay khung giữ chỗ: tên, email, "Bạn cần gì?" (thuê làm / hỏi phần mềm / khác), lời nhắn, Turnstile, honeypot; gửi tới `/api/contact` (Worker on-demand) → kiểm tra → gửi email qua Resend. Điền sẵn từ brief của ServicePipeline (phần 06).

## 2. Bối cảnh
- Đã chốt: ADR-005, conventions mục 5-6 (format JSON, mã lỗi, log), `src/lib/contactSchema.ts` dùng chung client/server, biến môi trường (architecture mục 7), hằng `CONTACT_BRIEF_KEY`/`CONTACT_PREFILL_EVENT`/`parseContactBrief` (`src/lib/pipeline.ts`).
- Chưa có khóa thật (người dùng làm theo `docs/deploy.md` bước 4).

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Giới hạn trường | name 2-80, email chuẩn ≤ 254, need ∈ {hire, software, other}, message 10-4000, lang ∈ {vi,en}; cắt khoảng trắng | Chặn spam/nội dung rỗng, đủ dài cho brief |
| 2 | Chạy thử khi chưa có khóa | `.dev.vars.example` + `.env.example` ghi sẵn **khóa test chính thức của Turnstile** (luôn pass); thiếu `RESEND_API_KEY` khi dev → API trả `SEND_FAILED` + log rõ | Test được giao diện mà không cần tài khoản |
| 3 | Nội dung email | Gửi tới `CONTACT_TO_EMAIL`, `reply_to` = email khách, tiêu đề "[Portfolio] <nhu cầu> – <tên>", nội dung text thuần (escape, không HTML từ người dùng) | Trả lời trực tiếp, an toàn |
| 4 | Brief từ pipeline | Khi có `contactBrief`: chọn "Thuê làm dự án", điền lời nhắn mẫu "Dịch vụ: <tên dịch vụ> · Quy mô: <nhỏ/vừa/lớn>\n" (theo ngôn ngữ trang) nếu ô trống; xoá `sessionStorage` sau khi điền | Đúng luồng phần 06 |
| 5 | Chống spam bổ sung | Turnstile + honeypot `website` (điền → trả 200 giả) + giới hạn kích thước body 16 KB (413 → `VALIDATION_ERROR`) + chỉ nhận `application/json` | Không cần hạ tầng rate-limit riêng ở MVP |
| 6 | Trạng thái giao diện | Theo mockup: lỗi từng ô (hiện khi rời ô/khi gửi, `aria-describedby`, focus ô lỗi đầu tiên), đang gửi (nút disabled + chữ "đang gửi…"), thành công (máy bay giấy bay, thông báo `role=status`, form reset), lỗi máy chủ (thông báo + giữ nội dung) | Mockup đã duyệt |
| 7 | Không JS | Form vẫn hiển thị nhưng nút gửi thay bằng hướng dẫn gửi email (mailto) trong `<noscript>`; Turnstile cần JS | Không để form "chết" im lặng |
| 8 | Component | `ContactForm.tsx` React island (`client:visible`), Turnstile nạp script `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` khi form vào màn hình | Có state; theo architecture |

## 4. File
- `src/lib/contactSchema.ts` (+ test), `src/lib/contactEmail.ts` (dựng tiêu đề/nội dung email thuần, + test), `src/lib/turnstile.ts` (verify token qua fetch, + test), `src/pages/api/contact.ts` (`export const prerender = false`, handler POST + 405 cho method khác, + test handler với mock fetch/Resend), `src/components/islands/ContactForm.tsx` (+ css nếu cần), cập nhật `ContactInfo.astro` (thay khung giữ chỗ), `ui.ts`, `.dev.vars.example`, `.env.example`, `package.json` (`resend@^6`).
- Đọc env ở Worker theo cách adapter Cloudflare 14 hỗ trợ (`cloudflare:workers` `env` hoặc `Astro.locals.runtime.env`) – kiểm tra tài liệu adapter đã cài.

## 5. Kiểm tra
- `npm run lint && npm run check && npm run test && npm run build`; `npx wrangler deploy --dry-run` (có Worker cho `/api/contact`, trang tĩnh vẫn là asset).
- `wrangler dev` với `.dev.vars` tạm (khóa test Turnstile, không có Resend key) + agent-browser: lỗi validate từng ô, brief từ pipeline điền sẵn, gửi → nhận `SEND_FAILED` hiển thị đúng; honeypot → 200 giả; curl GET → 405, body sai → 400, token sai (khóa test "luôn fail") → 403. Xoá `.dev.vars` tạm sau khi test (file nằm trong .gitignore).

## 6. Thay đổi so với lúc duyệt
- Logic handler đặt ở `src/lib/contactHandler.ts` (hàm `handleContact(request, env, deps)`), không đặt test cạnh `src/pages/api/contact.ts` vì file `.ts` trong `src/pages` thành route. `src/pages/api/contact.ts` chỉ nối `cloudflare:workers` `env`, `fetch` và `Resend` vào handler.
- Thêm `src/lib/contactForm.ts` (+ test): mã lỗi ô → khoá chuỗi, đọc lỗi từ API, dựng lời nhắn từ brief. Thêm `src/components/islands/turnstileClient.ts` (nạp script Turnstile), `ContactForm.css`, `src/cloudflare-workers.d.ts` (khai báo kiểu `env` của `cloudflare:workers`).
- Đọc env: `import { env } from 'cloudflare:workers'` (adapter 14: `Astro.locals.runtime.env` đã bị gỡ, adapter ném lỗi nếu dùng). `PUBLIC_TURNSTILE_SITE_KEY` đọc qua `import.meta.env` lúc build.
- Không cần `nodejs_compat`: SDK Resend 6 chạy được trên workerd (kiểm tra bằng `wrangler dev` với khóa giả, Resend trả `validation_error`). Không thêm cờ.
- Mã trạng thái bổ sung: body quá 16 KB → HTTP 413 kèm `VALIDATION_ERROR`; sai content-type / JSON hỏng → 400 `VALIDATION_ERROR`; không liên lạc được Turnstile hoặc thiếu `TURNSTILE_SECRET_KEY` → 500 `INTERNAL_ERROR`; thiếu cấu hình email hoặc Resend lỗi → 502 `SEND_FAILED`.
- Khi đổi theme, widget Turnstile được vẽ lại (không đổi theme tại chỗ được), nên token đã giải bị mất.
