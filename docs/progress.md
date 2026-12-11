# Tiến độ

| Giai đoạn | Trạng thái |
|---|---|
| 1. Yêu cầu & nghiệp vụ | Đã chốt (2026-12-11) |
| 2. Kiến trúc & tech stack | Đã chốt (2026-12-11) |
| 3. Conventions | Đã chốt (2026-12-11) |
| 4. Giao diện mẫu | Đã chốt (2026-12-12) |
| 5. Code | Đang làm (lập backlog) |

## Backlog
> Người dùng duyệt thứ tự 2026-12-12. Mỗi phần làm xong trong khoảng một phiên, theo vòng Plan mode → duyệt → sub-agent → kiểm tra → cập nhật tài liệu. Plan lưu ở `docs/plans/NN-*.md`.

| # | Phần việc | Chức năng | Mockup | Phụ thuộc | Trạng thái | Plan |
|---|---|---|---|---|---|---|
| 01 | Khởi tạo project: Astro 7 + TS strict + Tailwind 4 + React + adapter Cloudflare, `wrangler.jsonc`, Prettier/ESLint/Vitest, `.editorconfig`, git init, scripts `lint/check/test/build` | nền tảng | - | - | Đã xong (2026-12-12) | [plan](plans/01-khoi-tao-project.md) |
| 02 | Design system & layout: tokens `@theme` từ `mockups/styles.css`, font Fontsource (subset vi), `BaseLayout` (SEO head, hreflang, script chống nháy theme), Header (nav, VI/EN, nút tắt đèn + View Transition), Footer, `Btn`/`Chip`/`Eyebrow` | F09, F10 | M1 | 01 | Đã xong (2026-12-12) | [plan](plans/02-design-system-layout.md) |
| 03 | Pipeline deploy sớm: repo GitHub public, Cloudflare Workers Builds, preview theo branch, trỏ `dungtienne.id.vn` (cần người dùng thao tác tài khoản) | hạ tầng | - | 02 | Đã chuẩn bị (2026-12-12), chờ người dùng làm `docs/deploy.md` | [plan](plans/03-pipeline-deploy.md) |
| 04 | i18n + content model: `i18n/ui.ts` + utils (có test), `content.config.ts` (schema projects đầy đủ theo ui-design, data JSON), dữ liệu mẫu 3 sản phẩm + profile/experience/skills/services/videos/socials | F09, nền tảng | - | 02 | Đã xong (2026-12-12) | [plan](plans/04-content-model.md) |
| 05 | Trang chủ (1): Giới thiệu Debugger + Kinh nghiệm Git graph | F02 | M1 | 04 | Đã xong (2026-12-12) | [plan](plans/05-debugger-gitgraph.md) |
| 06 | Trang chủ (2): Sản phẩm (SoftwareBox) + Dịch vụ (ServicePipeline, điền sẵn form) + TikTok (PhoneCard facade, chưa có 3D) + nút tải CV | F03, F04, F06, F11 | M1 | 04 | Đã xong (2026-12-12) | [plan](plans/06-products-services-tiktok.md) |
| 07 | Hero 3D căn phòng: `scripts/three/room.ts`, lazy-load, chỉ render khi hiển thị, card nội dung, bản nhẹ mobile, reduced-motion | F01 | M1 | 05, 06 | Đã xong (2026-12-12) | [plan](plans/07-hero-3d-room.md) |
| 08 | Mê cung 3D + BFS/DFS/A* ở section TikTok (`maze.ts`) + player TikTok khi bấm video | F04 | M1 | 07 | Đã xong (2026-12-12) | [plan](plans/08-maze-tiktok-player.md) |
| 09 | Trang chi tiết sản phẩm (M2) + demo DocRedactor + disclaimer; trang 404 (M3) | F03 | M2, M3 | 04 | Đã xong (2026-12-12) | [plan](plans/09-product-detail-404.md) |
| 10 | Form liên hệ: island `ContactForm` + schema Zod dùng chung + Turnstile + `/api/contact` (Resend, honeypot, bảng mã lỗi) + test đủ nhánh lỗi (cần tài khoản Resend, verify tên miền) | F05 | M1 | 03, 06 | Đã xong (2026-12-12); chờ người dùng điền khóa thật (`docs/deploy.md` bước 4) để gửi mail thật | [plan](plans/10-contact-form-api.md) |
| 11 | SEO & chất lượng: sitemap, robots, ảnh Open Graph, kiểm tra a11y + Lighthouse mobile, Cloudflare Web Analytics | phi chức năng | - | 09, 10 | Chưa làm | |
| 12 | Nhập nội dung thật + bản tiếng Anh: tên, công ty, mốc thời gian, CV PDF, link MXH, ảnh chụp sản phẩm, video nổi bật (người dùng cung cấp; có thể gửi dần từ sớm) | tất cả | - | 04 | Chưa làm | |

**Sau MVP:** F07 Blog Markdown (DSA/SQL), F08 thống kê Leetcode.

## Đề xuất cải tiến
- Khi `eslint-plugin-jsx-a11y` hỗ trợ ESLint 10: gỡ `overrides` trong package.json.
- Cân nhắc nâng `@astrojs/cloudflare` 15 (cf CLI) sau MVP – cần ADR.

## Nhật ký phiên
- **2026-12-11**: Khởi tạo dự án, tạo nháp `docs/requirements.md` với chức năng đề xuất F01-F10. Đã hỏi xong 2 đợt câu hỏi: mục tiêu, ngôn ngữ, cách cập nhật nội dung, blog, nhóm khách hàng, cách phân phối phần mềm, mức nêu tên công ty, cách liên hệ. Đợt 3 đã có: 3 dự án (P1-P3), dịch vụ, TikTok, stack .NET, tên miền dungtienne.id.vn. Người dùng chốt giai đoạn 1 (thêm quy tắc: không làm nổi bật riêng .NET). Đã tạo CLAUDE.md, decisions.md (ADR-001). Giai đoạn 2: người dùng chọn Astro + Tailwind, Cloudflare, i18n vi=/ en=/en, form = Worker + Resend + Turnstile. Đã viết architecture.md, ADR-002..005, cài skill astro + tailwind-design-system vào dự án. Chốt giai đoạn 2. Giai đoạn 3: đã soạn conventions.md; người dùng chọn branch+preview, comment tiếng Anh, repo public. Chốt giai đoạn 3. Giai đoạn 4: đã có nguồn cảm hứng, research (2 Haiku), mockups/directions.html với 3 định hướng A/B/C. Người dùng thấy 3 hướng 2D chưa đặc sắc, muốn 3D → đã làm 3 prototype Three.js (3d-a/b/c). Người dùng chọn C + B. Đã ghi ADR-006 (Three.js), viết mockups/styles.css (tokens, đã kiểm tra tương phản; đổi Caveat → Shantell Sans vì Caveat không có tiếng Việt), vẽ M1 mockups/home.html (đã kiểm tra desktop + mobile bằng agent-browser). Góp ý M1: Giới thiệu + Kinh nghiệm chưa đặc sắc → đã đổi sang Debugger (me.ts chạy theo cuộn) và Git graph (kiểm tra desktop + mobile). Người dùng duyệt M1. Đã vẽ M2 project.html (DocRedactor) + M3 404.html (binary search), kiểm tra bằng agent-browser. Chốt giai đoạn 4. Lập backlog 12 phần việc (01-12). Người dùng duyệt backlog. **Xong 01**: Astro 7.5.1 + TS 6.0.3 + Tailwind 4.3.5 + React 19 + adapter Cloudflare 14, ESLint/Prettier/Vitest, lint/check/test/build pass, wrangler dry-run không binding, `/` và `/en/` chạy; git init + commit đầu. Nợ: npm audit 5 moderate (xem ở 11). Người dùng yêu cầu chỉnh mockup: Dịch vụ → pipeline cấu hình dự án, TikTok → mê cung + A* (đã cập nhật home.html, ui-design, backlog 06/08). **Bước tiếp theo:** phần 02 Design system & layout (vào Plan mode).
- **2026-12-12 (tiếp)**: Người dùng ủy quyền chạy tuần tự không chờ duyệt (ghi ở CLAUDE.md). **Xong 02** trên branch `feat/design-system` (merge vào main): tokens + Fonts API, i18n tối thiểu (ui.ts/utils + 18 test), BaseLayout (SEO, hreflang, chống nháy theme), Header/Footer/LangHint, ThemeToggle island, Button/Chip/Eyebrow. Phần 03: chuẩn bị xong (CI, wrangler preview/observability, `docs/deploy.md`); người dùng tự làm các bước tài khoản sau. **Xong 04** (content model + dữ liệu mẫu, 45 test). Nội dung DubFlow/Bức Tường/intro do Claude viết, cần người dùng soát ở phần 12. **Xong 05** (hero chữ, DebuggerIntro, GitGraph; 74 test). **Xong 06** (sản phẩm, pipeline dịch vụ, TikTok, liên hệ phần thông tin; 100 test). **Xong 07** (căn phòng 3D, three ~137 KB gzip lazy; 107 test). **Xong 08** (mê cung BFS/DFS/A*, player TikTok dialog; 216 test). **Xong 09** (trang sản phẩm M2, 404 M3 song ngữ; 240 test, 10 trang). **Bước tiếp theo:** phần 10 form liên hệ + `/api/contact`.
- **2026-12-12 (phần 10)**: **Xong 10** trên branch `feat/contact-form` (chưa commit): `contactSchema` (Zod dùng chung), `contactEmail`, `turnstile`, `contactHandler` + route `/api/contact` (đủ mã 200/200 giả/400/403/405/413/500/502), island `ContactForm` (lỗi từng ô, brief từ pipeline, Turnstile, máy bay giấy). Không cần `nodejs_compat`. Đã test `wrangler dev` (curl các mã + agent-browser: lỗi ô, brief, SEND_FAILED hiển thị đúng, thành công giả lập). Chưa gửi được mail thật vì chưa có khóa Resend/Turnstile thật. **Bước tiếp theo:** người dùng làm `docs/deploy.md` bước 4 (Turnstile + Resend) rồi thử gửi thật; phần 11 SEO & chất lượng (và dọn `npm audit`).
