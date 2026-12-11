# Plan 11: SEO & chất lượng

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #11 · Chức năng: yêu cầu phi chức năng (SEO, mobile, bảo mật) · Mockup: -
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md)

## 1. Mục tiêu
Site sẵn sàng lên production về SEO, hiệu năng, a11y, bảo mật cơ bản: robots, sitemap đúng, ảnh Open Graph cho mọi trang, header bảo mật, Lighthouse mobile tốt, không lỗi a11y tự động, xử lý `npm audit`, chuẩn bị Web Analytics.

## 2. Bối cảnh
- Đã có: sitemap (lọc 404), canonical/hreflang/OG text, JSON-LD sản phẩm, `noindex` 404, `_headers` do adapter sinh (cache `/_astro/*`).
- `npm audit`: 5 moderate, đều ở chuỗi build-time `svgo → css-select → css-what` (qua `astro`), không chạy ở runtime site.

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Ảnh OG | Tạo ảnh 1200×630 lúc build cho trang chủ vi/en và từng sản phẩm, phong cách site (nền kem, chữ Bricolage, khối màu sản phẩm, viền mực, bóng cứng). Dùng `satori` + `@resvg/resvg-js`… **chỉ nếu** chạy được trong build static; nếu không, vẽ SVG tay rồi chuyển PNG bằng `sharp` (đã có qua Astro). Endpoint tĩnh `src/pages/og/[...slug].png.ts` (prerender) | Chia sẻ link có preview đẹp (NFR SEO) |
| 2 | robots.txt | `src/pages/robots.txt.ts` sinh từ `getSiteUrl()`: cho phép tất cả, chặn `/api/`, trỏ sitemap-index | Không hard-code domain |
| 3 | Header bảo mật | `public/_headers`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` tắt camera/mic/geolocation, `X-Frame-Options: DENY`, CSP chặt vừa đủ (self + challenges.cloudflare.com cho Turnstile + tiktok.com cho iframe player + static.cloudflareinsights.com cho Analytics; `style-src 'self' 'unsafe-inline'` vì Astro inline style). Phải gộp đúng với `_headers` adapter sinh | Bảo mật cơ bản, không phá tính năng |
| 4 | `npm audit` | Thử `overrides` nâng `css-what`/`css-select`/`svgo` lên bản đã vá nếu có và build vẫn pass; nếu chưa có bản vá: ghi nhận là rủi ro build-time chấp nhận được (không vào bundle) | Không hạ Astro về v5 như `audit fix --force` đề xuất |
| 5 | Web Analytics | Bật qua dashboard Cloudflare (proxy tự chèn) – không thêm script vào code; ghi rõ bước trong `docs/deploy.md` (đã có) | Không cookie, không cần banner |
| 6 | Kiểm tra chất lượng | Lighthouse mobile (`npx lighthouse` trên `wrangler dev`/preview build) cho `/`, `/en/`, 1 trang sản phẩm, 404: mục tiêu Performance ≥ 85, Accessibility/Best Practices/SEO ≥ 95; axe (`@axe-core/cli` qua npx, không thêm dependency) không lỗi nghiêm trọng. Sửa những gì phát hiện | NFR mobile + SEO |
| 7 | Favicon/manifest | Thêm `apple-touch-icon` PNG 180 và `site.webmanifest` tối giản (tên, màu theme) | Hiển thị tốt khi lưu lên màn hình điện thoại |

## 4. File
- `src/pages/og/[...slug].png.ts` (+ `src/lib/ogImage.ts` dựng SVG/markup thuần, test), `src/pages/robots.txt.ts`, `public/_headers`, `public/apple-touch-icon.png`, `public/site.webmanifest`, cập nhật `BaseLayout.astro` (ogImage mặc định theo trang), `HomePage.astro`/`ProjectPage.astro` (truyền ogImage), `package.json` (overrides / thư viện OG nếu dùng).

## 5. Kiểm tra
- `npm run lint && npm run check && npm run test && npm run build`; `npx wrangler deploy --dry-run`.
- Mở `/og/*.png` xem ảnh; `robots.txt`; header trả về qua `wrangler dev` (curl -I); Lighthouse + axe theo mục tiêu; agent-browser: Turnstile, player TikTok, 3D vẫn chạy với CSP (console không có lỗi CSP).

## 6. Thay đổi so với lúc duyệt
- Ảnh OG: `sharp` + SVG tay thất bại (chữ tiếng Việt không nạp được font), dùng `satori` + `sharp` (không cần `@resvg`). Font từ `@fontsource/*` (.woff), vì cache Fonts API chỉ có woff2 theo subset. Mỗi subset đăng ký như một family riêng (fallback glyph của Satori chỉ đúng giữa các tên khác nhau).
- Route OG cần Node: đặt `prerenderEnvironment: 'node'` cho adapter (ADR-007), HTML tạo ra không đổi.
- CSP: thêm integration `cspScriptHashes` (hash script nội tuyến) thay vì `'unsafe-inline'` cho script. Zod `jitless` trong `contactSchema.ts` để thăm dò `Function()` không bị CSP chặn.
- `npm audit`: overrides `css-select ^7.0.0`, `css-what ^8.1.0` (cả hai đã có bản vá); build/test không đổi, 0 lỗ hổng.
- Manifest có thêm `icon-192.png`, `icon-512.png`; ảnh sinh một lần từ `favicon.svg` (hiện là logo Astro mặc định, cần sinh lại khi đổi favicon).
- Sửa tương phản (không đổi token): chữ phụ hộp sản phẩm (bỏ `opacity`), `--wf-dim` của pipeline, ô bị loại ở 404 (viền nét đứt thay vì mờ).
- Lighthouse chạy trên `/404` (HTTP 200) vì Lighthouse từ chối trang trả 404; SEO 66 ở 404 là do `noindex` chủ ý.
- Phiên chính: thay favicon mặc định của Astro bằng biểu tượng theo nhận diện (khối mực, viền cam, chữ cái đầu + chấm cam) và sinh lại 3 PNG. Chữ "H" theo tên tạm → đổi theo chữ cái đầu tên thật ở phần 12.
- Còn lại: Performance trang chủ 83-88 (TBT do cảnh 3D nạp lười), có thể tối ưu sau MVP.
