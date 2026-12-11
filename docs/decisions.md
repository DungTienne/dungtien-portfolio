# Nhật ký quyết định (ADR)

Mỗi quyết định quan trọng ghi thành một mục. Không xóa mục cũ: khi đổi ý, tạo ADR mới và đánh dấu ADR cũ là "Bị thay thế".

## Mục lục
| ADR | Tiêu đề | Trạng thái | Ngày |
|| ADR-001 | Phạm vi MVP và cách quản lý nội dung | Đã chấp nhận | 2026-12-11 |
| ADR-002 | Framework: Astro + Tailwind, React island | Đã chấp nhận | 2026-12-11 |
| ADR-003 | Hosting: Cloudflare (Workers Static Assets) | Đã chấp nhận | 2026-12-11 |
| ADR-004 | i18n: vi mặc định không prefix, en dưới /en | Đã chấp nhận | 2026-12-11 |
| ADR-005 | Form liên hệ: Cloudflare Worker + Resend | Đã chấp nhận | 2026-12-11 |
| ADR-006 | Thêm Three.js cho hero 3D và section TikTok | Đã chấp nhận | 2026-12-12 |

---

## ADR-001: Phạm vi MVP và cách quản lý nội dung
- **Ngày:** 2026-12-11
- **Trạng thái:** Đã chấp nhận
- **Bối cảnh:** Dự án cá nhân, một người làm, nội dung ít thay đổi.
- **Các phương án:** 1) file Markdown/JSON trong repo; 2) trang admin riêng; 3) headless CMS.
- **Quyết định:** Nội dung lưu trong file Markdown/JSON trong repo; không có admin, đăng nhập, thanh toán online. Blog để sau MVP.
- **Lý do:** Rẻ, đơn giản, không cần backend/database; chủ sở hữu là dev nên sửa file rồi push là đủ.
- **Hệ quả:** Kiến trúc phải hỗ trợ content từ file và có sẵn chỗ cho blog Markdown sau này.

## ADR-002: Framework Astro + Tailwind, React island
- **Ngày:** 2026-12-11
- **Trạng thái:** Đã chấp nhận (người dùng chọn)
- **Bối cảnh:** Site nội dung tĩnh, SEO và tốc độ mobile quan trọng, song ngữ, sẽ có blog Markdown. Một dev, mạnh .NET, khá quen TS/React.
- **Các phương án:**
  1. Astro: HTML tĩnh, nhanh, content collections, i18n sẵn / phải học Astro.
  2. Next.js static export: hệ sinh thái lớn / nặng hơn mức cần.
  3. Blazor: đúng sở trường / WASM tải chậm, SEO kém; SSR thì tốn server.
- **Quyết định:** Astro (bản ổn định hiện tại 7.x) + Tailwind 4; React chỉ dùng cho island có tương tác.
- **Lý do:** Đúng loại bài toán site nội dung; chi phí 0; portfolio không viết bằng .NET cũng củng cố thông điệp "không chỉ làm .NET".
- **Hệ quả:** Phần lớn component viết bằng `.astro`; chỉ dùng React khi cần state phía client.

## ADR-003: Hosting Cloudflare
- **Ngày:** 2026-12-11
- **Trạng thái:** Đã chấp nhận (người dùng chọn)
- **Bối cảnh:** Site có mục đích thương mại (nhận freelance, giới thiệu phần mềm có thể bán). Khách chủ yếu ở Việt Nam.
- **Các phương án:**
  1. Vercel Hobby: DX tốt nhất / điều khoản chỉ cho phi thương mại, 100 GB băng thông.
  2. Cloudflare: free cho phép thương mại, băng thông không giới hạn, có PoP tại Hà Nội/TP.HCM / dashboard rối hơn.
- **Quyết định:** Cloudflare, dùng Workers Static Assets (hướng Cloudflare khuyến nghị cho dự án mới; kiểm tra lại docs khi deploy lần đầu), Workers Builds nối GitHub. Analytics: Cloudflare Web Analytics.
- **Lý do:** Tránh vùng xám điều khoản thương mại, chi phí 0, nhanh tại Việt Nam.
- **Hệ quả:** Cần `wrangler.jsonc`; site tĩnh nên đổi host sau này dễ.

## ADR-004: i18n routing
- **Ngày:** 2026-12-11
- **Trạng thái:** Đã chấp nhận (người dùng chọn)
- **Các phương án:**
  1. vi ở `/`, en ở `/en/`: URL tiếng Việt gọn, không cần redirect ở trang gốc.
  2. `/vi/` và `/en/`, `/` redirect: đối xứng nhưng site tĩnh phải redirect bằng meta refresh hoặc rule riêng.
- **Quyết định:** Phương án 1, dùng Astro i18n (`defaultLocale: 'vi'`, `prefixDefaultLocale: false`), kèm `hreflang`.
- **Lý do:** Khách chính là người Việt; link chia sẻ trên TikTok ngắn gọn.

## ADR-005: Form liên hệ Cloudflare Worker + Resend
- **Ngày:** 2026-12-11
- **Trạng thái:** Đã chấp nhận (người dùng chọn, thay cho đề xuất Web3Forms)
- **Các phương án:**
  1. Web3Forms: free 250 email/tháng, không backend / phụ thuộc dịch vụ form bên thứ ba.
  2. Formspree: free 50 email/tháng.
  3. Cloudflare Worker + Resend: toàn quyền kiểm soát (nội dung email, reply-to, chống spam), email gửi từ tên miền riêng / phải viết và bảo trì 1 endpoint.
- **Quyết định:** Phương án 3. Endpoint `src/pages/api/contact.ts` trong chính project Astro (`prerender = false`, adapter `@astrojs/cloudflare`), mọi trang khác vẫn prerender tĩnh. Chống spam: Cloudflare Turnstile + honeypot.
- **Lý do:** Người dùng muốn tự kiểm soát; vẫn miễn phí (Resend free 3.000 email/tháng, Workers free 100k request/ngày); một codebase, một deploy.
- **Hệ quả:** Cần adapter Cloudflare, secrets (`RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`), verify tên miền trên Resend. Endpoint cần test (validate, lỗi Resend, token Turnstile sai).

## ADR-006: Thêm Three.js cho cảnh 3D
- **Ngày:** 2026-12-12
- **Trạng thái:** Đã chấp nhận (người dùng chọn định hướng 3D-C + 3D-B ở giai đoạn 4)
- **Bối cảnh:** Người dùng muốn giao diện 3D, càng sáng tạo càng tốt. Prototype đã duyệt: căn phòng isometric (hero) và thành phố chạy thuật toán sắp xếp (TikTok; sau đổi thành mê cung + A*, 2026-12-12).
- **Các phương án:**
  1. Three.js thuần (vanilla, module TS): nhẹ nhất, không kéo React vào hero / code imperative.
  2. React Three Fiber + drei: DX khai báo / thêm React runtime + nhiều KB cho hero.
  3. Spline (scene thiết kế sẵn): dựng nhanh bằng GUI / runtime nặng, khó điều khiển bằng code (thuật toán sort).
- **Quyết định:** Three.js 0.187.x thuần, viết thành module TS trong `src/scripts/three/` (`room.ts`, `maze.ts`), gắn bằng `<script>` của Astro (không qua React). Chỉ nạp trên trang chủ, sau khi trang hiển thị (dynamic import).
- **Lý do:** Cảnh dựng hoàn toàn bằng code (đã chứng minh ở prototype), cần điều khiển từng instance; nhẹ hơn R3F.
- **Hệ quả:** Trang chủ thêm ~150 KB gzip JS (lazy). Bắt buộc: render chỉ khi canvas trong màn hình, pixel ratio ≤ 1.5 trên mobile, `prefers-reduced-motion` → cảnh đứng yên, có nội dung 2D đầy đủ bên dưới. Không cần đổi các quyết định trước.


## ADR-007: Ảnh OG sinh lúc build, prerender bằng Node, CSP theo hash
- **Ngày:** 2026-12-12
- **Trạng thái:** Đã chấp nhận (Claude tự quyết theo ủy quyền, phần 11)
- **Bối cảnh:** Cần ảnh chia sẻ PNG 1200×630 cho mọi trang và header bảo mật (CSP) không phá Three.js, Turnstile, player TikTok. Adapter `@astrojs/cloudflare` 14 mặc định prerender trong workerd, nơi không có `sharp` hay `fs`.
- **Các phương án (ảnh OG):**
  1. `sharp` + SVG tay: không thêm thư viện / librsvg không nạp được font từ file, chữ tiếng Việt rơi về font hệ thống (đã thử, hỏng).
  2. `satori` (chữ thành path, không cần font lúc raster) + `sharp` (đã có qua Astro): thêm 1 thư viện thuần JS + font `.woff` từ `@fontsource`.
  3. `satori` + `@resvg/resvg-js`: thêm binary native không cần thiết.
- **Quyết định:** Phương án 2. Mỗi subset Fontsource (latin, vietnamese, latin-ext) đăng ký thành một family riêng và card dùng danh sách `font-family` (fallback theo glyph của Satori chỉ chạy đúng giữa các tên khác nhau). Route prerender `src/pages/og/[...slug].png.ts` cần Node nên đặt `cloudflare({ prerenderEnvironment: 'node' })`; HTML tạo ra không đổi (đã so sánh), `/api/contact` vẫn chạy trong workerd. CSP đặt trong `public/_headers`; script nội tuyến (Astro island, theme chống nháy) được cho phép bằng hash `sha256` do integration `cspScriptHashes` tính từ HTML cuối cùng và điền vào chỗ giữ chỗ, nên không cần `'unsafe-inline'` cho script (`style-src` vẫn có vì Astro/Tailwind dùng style nội tuyến). Zod đặt `jitless` vì CSP cấm `eval`.
- **Hệ quả:** Thêm dependency `satori`, `sharp` (cùng range với Astro), devDependency `@fontsource/bricolage-grotesque`, `@fontsource/be-vietnam-pro`. Dòng CSP dài ~1,3 KB (giới hạn Cloudflare 2000 ký tự/dòng): nếu thêm nhiều loại script nội tuyến cần xem lại. Bật Rocket Loader/Auto Minify JS của Cloudflare sẽ làm hash sai (mặc định tắt). Chữ trong ảnh OG lấy từ `profile.json` (tên, vai trò) và `ui.ts`, nên đổi nội dung thật là ảnh tự cập nhật.
