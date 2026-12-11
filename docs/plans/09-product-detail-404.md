# Plan 09: Trang chi tiết sản phẩm (M2) + trang 404 (M3)

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #09 · Chức năng: F03 · Mockup: `mockups/project.html`, `mockups/404.html`
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md)

## 1. Mục tiêu
`/projects/<slug>` và `/en/projects/<slug>` cho 3 sản phẩm theo M2 (hộp 3D lớn, demo riêng DocRedactor, tính năng, ảnh, thông số, changelog, CTA làm bản riêng, sản phẩm khác, disclaimer). Trang 404 vi/en theo M3 (binary search trên route thật → `return -1`).

## 2. Bối cảnh
- Có sẵn: `getProjects/getProject/getProjectSlugs` + `assertProjectPairs` (giờ bắt đầu chặn build), `SoftwareBox` trên trang chủ đã trỏ tới route này, `BaseLayout` (header nền đặc khi không `overlay`), primitives, `SectionHead`.

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Màu riêng sản phẩm | Biến CSS `--c` = `color` của sản phẩm trên `<main>`; chỉ dùng cho mảng màu lớn (mặt hộp, dải nhãn), chữ nhỏ vẫn dùng token đảm bảo tương phản | Màu sản phẩm chưa kiểm tra tương phản với chữ nhỏ |
| 2 | Nút hành động | Từ `links[]`: download → nút đặc, demo → nút đặc "Dùng thử", github → nút ghost; URL `#` (chưa có) → nút hiện trạng thái "Sắp có" (`aria-disabled`, không phải link) | Không để link chết |
| 3 | Ảnh chụp màn hình | Filmstrip chỉ render khi `screenshots` không rỗng (ảnh qua `astro:assets` `<Image>`) | Hiện chưa có ảnh |
| 4 | Demo | Component theo `demo`: `DocRedactorDemo.astro` (tia quét che dữ liệu, script nhỏ, reduced-motion → trạng thái đã che); sản phẩm khác không có khối demo | Như ui-design `ProductDemo` |
| 5 | Mô tả chi tiết | Thân Markdown (`render(entry)`) hiển thị trong khối "Giới thiệu" với style văn bản | Nội dung dài người dùng tự viết |
| 6 | SEO | `title` = "<Tên> – <summary>", description = `hook`, hreflang cặp vi/en; JSON-LD `SoftwareApplication` (name, description, operatingSystem, applicationCategory, offers giá 0 nếu miễn phí) | Tăng khả năng hiển thị trên Google |
| 7 | 404 song ngữ | `src/pages/404.astro` (vi) + `src/pages/en/404.astro`; Workers Static Assets `not_found_handling: "404-page"` phục vụ `404.html` gần nhất theo thư mục → `/en/*` nhận bản en. `noindex`. Danh sách route cho binary search lấy từ route thật (trang chủ, các section anchor, slug sản phẩm), sắp xếp | Đúng M3, không hard-code route |
| 8 | Breadcrumb | "Trang chủ / Sản phẩm / <Tên>" + JSON-LD `BreadcrumbList` | Điều hướng + SEO |

## 4. File
- `src/pages/projects/[slug].astro`, `src/pages/en/projects/[slug].astro` (chỉ `getStaticPaths` + truyền props), `src/components/pages/ProjectPage.astro`, `src/components/project/{BigSoftwareBox,ProjectActions,FeatureList,Screenshots,SpecTable,Changelog,CustomCTA,OtherProjects,Disclaimer,DocRedactorDemo,Breadcrumb}.astro`, `src/lib/seo.ts` (dựng JSON-LD thuần + test), `src/lib/binarySearch.ts` (các bước tìm kiếm thuần + test), `src/pages/404.astro`, `src/pages/en/404.astro`, `src/components/pages/NotFoundPage.astro`, `wrangler.jsonc` (`assets.not_found_handling` nếu adapter cho phép gộp – kiểm tra bằng `wrangler deploy --dry-run` và file `dist/client/wrangler.json`), `ui.ts`.

## 5. Kiểm tra
- `npm run lint && npm run check && npm run test && npm run build` (6 trang sản phẩm + 2 trang 404 + 2 trang chủ).
- agent-browser: 3 sản phẩm × vi/en, light/dark, desktop/mobile so với M2; hộp xoay, demo quét, nút "Sắp có"; hộp trên trang chủ dẫn đúng trang; 404: `/khong-ton-tai` và `/en/nope` (qua `npm run preview` hoặc `wrangler dev` nếu dev server không phục vụ 404 tùy biến) chạy binary search; console sạch.

## 6. Thay đổi so với lúc duyệt
- 404 tiếng Anh: Astro xuất `en/404/index.html` nên Workers không thấy → integration nhỏ `flatEnglish404` trong `astro.config.mjs` (hook `astro:build:done`) chuyển thành `en/404.html`; sitemap lọc bỏ trang 404. `wrangler.jsonc` thêm `assets.not_found_handling: "404-page"` (gộp đúng với cấu hình adapter). Đã thử bằng `wrangler dev`: `/xyz` → 404 vi, `/en/xyz` → 404 en.
- `BaseLayout` thêm prop `jsonLd?: JsonLd[]` (mỗi mục một thẻ, escape `<`/`>`/`&`). JSON-LD `SoftwareApplication` + `BreadcrumbList`; miễn phí → offer giá 0 VND.
- `--c` đặt trên div bọc trong `<main>` (layout giữ `<main>`); chỉ tô mặt hộp, hộp nhỏ ở "Sản phẩm khác", số tính năng.
- Danh sách section chuyển về `HOME_SECTIONS` (`src/lib/siteRoutes.ts`), Header + 404 dùng chung. Thêm lib: `seo.ts`, `binarySearch.ts`, `siteRoutes.ts`, `redactor.ts` (đều có test); `isPlaceholderUrl`, `formatReleaseDate`.
- Demo DocRedactor: tài liệu mẫu trong `ui.ts` với đánh dấu `[[...]]`; bỏ con số "0,4 giây" của mockup (chưa có số đo thật).
- Kiểm tra trình duyệt: doc-redactor vi light (toàn trang), dubflow en light, doc-redactor dark, buc-tuong mobile, 404 vi/en qua `wrangler dev`; console sạch.
