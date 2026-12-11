# Plan 02: Design system & layout

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #02 · Chức năng: F09 (song ngữ – phần khung), F10 (dark/light) · Mockup: `mockups/home.html` (header, footer), `mockups/styles.css` (tokens)
> Chế độ chạy: Tuần tự

## Context
Phần 01 đã có project Astro 7 trống (trang "Đang xây dựng" ở `/` và `/en/`). Mọi phần sau (05-10) đều cần cùng một nền: design tokens khớp mockup, font tiếng Việt, layout có SEO + hreflang, header/footer, đổi theme, đổi ngôn ngữ. Phần này dựng nền đó để các section chỉ việc ghép vào. Xong phần này: hai trang `/` và `/en/` có header/footer giống mockup, đổi sáng/tối không nháy, đổi VI/EN đúng URL, có thẻ SEO đầy đủ.

## 1. Mục tiêu
Design system (tokens Tailwind 4 + font) và `BaseLayout` + Header + Footer + các primitive (Button, Chip, Eyebrow) dùng chung, đúng mockup ở cả light/dark, vi/en, mobile/desktop.

## 2. Bối cảnh đã phân tích
- Code có sẵn: `src/lib/site.ts` → `getSiteUrl()` (tái dùng cho canonical/hreflang/OG); `astro.config.mjs` đã có i18n vi (không prefix) + en; `src/styles/global.css` chỉ `@import 'tailwindcss'`.
- Nguồn giá trị: `mockups/styles.css` (tokens light + `.dark`, đã kiểm tra tương phản), `docs/ui-design.md` mục 2-4 (header, chip, btn, eyebrow), `mockups/home.html` (markup header/footer, script chống nháy theme, View Transition khi đổi theme).
- Astro 7 có **Fonts API ổn định** (`fonts` trong config, `fontProviders.fontsource()`, component `<Font />`): tự tải và tự host font lúc build, sinh font fallback, preload → đúng quyết định "tự host qua Fontsource", không cần thêm package.
- Skill: `astro` (Fonts API, layout, i18n helpers `astro:i18n`), `tailwind-design-system` (`@theme`, `@custom-variant dark`, token semantic).

## 3. Quyết định nghiệp vụ (người dùng đã trả lời 2026-12-12)
| # | Câu hỏi | Người dùng chọn |
|---|---|---|
| 1 | Trình duyệt tiếng Anh mở `/` | **Hiện dải gợi ý nhỏ** "This page is also available in English →", không tự chuyển trang; có nút đóng, nhớ lựa chọn (localStorage). Chỉ hiện trên trang vi khi `navigator.languages` không có `vi`. |
| 2 | Logo header | **Tên đầy đủ + dấu chấm cam** (giống mockup). Tạm dùng "Họ Tên" trong một hằng số, phần 04 chuyển sang đọc từ `profile.json`. |

## 4. Quyết định kỹ thuật (trong khuôn khổ đã chốt)
- **Tokens** (`src/styles/global.css`): `@theme` khai báo màu semantic đúng tên mockup (`--color-bg`, `surface`, `ink`, `muted`, `line`, `accent`, `accent-text`, `on-accent`, `olive`, `blue`, `mustard`), font (`--font-display/body/mono/hand` trỏ tới biến CSS do Fonts API sinh), `--radius-*: 0`, `--shadow-hard`, ease/duration. Dark: `@custom-variant dark (&:where(.dark, .dark *))` + khối `.dark { --color-…: … }` ghi đè giá trị (nên markup hiếm khi cần `dark:`). Base: body nền/chữ, `:focus-visible`, `::selection`, `prefers-reduced-motion`, `@view-transition { navigation: auto; }`.
- **Font**: `fonts` trong `astro.config.mjs` với `fontProviders.fontsource()`: Bricolage Grotesque (500/700/800), Be Vietnam Pro (400/500/600/700), JetBrains Mono (400/700), Shantell Sans (500/700); subsets `latin`, `latin-ext`, `vietnamese`; fallback hợp lý. `<Font cssVariable=… preload />` chỉ preload display + body.
- **i18n tối thiểu (kéo sớm từ phần 04, vì conventions cấm hard-code chuỗi)**: `src/i18n/ui.ts` (key cho header, footer, theme, gợi ý ngôn ngữ, skip link; kiểu đảm bảo vi/en đủ key), `src/i18n/utils.ts`: `getLangFromUrl`, `useTranslations`, `localizePath`, `getAlternatePath` (đổi URL hiện tại sang ngôn ngữ kia). Phần 04 chỉ bổ sung key/nội dung, không đổi API.
- **`BaseLayout.astro`** props: `title`, `description`, `lang`, `ogImage?`, `noindex?`. `<head>`: charset, viewport, title, description, canonical (`getSiteUrl()` + path), `hreflang` vi / en / x-default (= vi), Open Graph + Twitter card, favicon, `theme-color` cho cả 2 scheme, `<Font />`, **script inline chống nháy** (đọc `localStorage.theme` → `prefers-color-scheme`, gắn `.dark` trước khi vẽ). `<body>`: skip link "Bỏ qua tới nội dung" → `#main`, Header, `<main id="main"><slot/></main>`, Footer, LangHint.
- **Header.astro**: logo (tên + `.` màu `accent-text`), nav anchor 6 section (`localizePath('/#gioi-thieu')`…; ẩn dưới 860px như mockup), chip VI/EN (`aria-current` cho ngôn ngữ hiện tại, `hreflang` trên link), `ThemeToggle`. Header cố định; prop `overlay` (trang chủ: trong suốt trên hero, có nền khi cuộn qua 80% màn hình bằng script nhỏ) – trang khác: nền đặc.
- **ThemeToggle**: theo architecture là React island (`src/components/islands/ThemeToggle.tsx`, `client:load`): nhãn "☾ tắt đèn / ☀ bật đèn" (i18n), `aria-pressed`, dùng `document.startViewTransition` nếu có và không reduced-motion, lưu `localStorage`, phát sự kiện `themechange` trên `window` (cảnh 3D phần 07/08 sẽ nghe).
- **LangHint**: script nhỏ trong `.astro` (không cần React): chỉ render trên trang vi; điều kiện ở mục 3.
- **Footer.astro**: "© {năm} {tên} · {host}" + dòng mono "// làm bằng Astro + Three.js, host trên Cloudflare" (i18n).
- **Primitives** `src/components/ui/`: `Button.astro` (`variant: 'solid' | 'ghost'`, render `<a>` khi có `href`, ngược lại `<button>`), `Chip.astro` (`pressed?`), `Eyebrow.astro`. Style bằng utility Tailwind + token, không `@apply` (trừ base).
- **Trang demo tạm**: `/` và `/en/` dùng `BaseLayout`, hiển thị một khối nhỏ dùng Eyebrow + tiêu đề + 2 Button để soát design system (sẽ bị thay ở phần 05). Không làm trang "styleguide" riêng.

## 5. Task
### Đợt 1
- [x] **T1 - Tokens + font**
  - File: `src/styles/global.css`, `astro.config.mjs` (`fonts`).
  - Xong khi: build pass, CSS sinh ra có đủ biến light/dark, font tiếng Việt hiển thị đúng dấu.
- [x] **T2 - i18n tối thiểu** (song song được với T1: khác file)
  - File: `src/i18n/ui.ts`, `src/i18n/utils.ts`, `src/i18n/utils.test.ts`.
  - Test: `getLangFromUrl` (`/`, `/en/`, `/en/projects/x`, `/projects/x`), `localizePath` (vi không prefix, en có `/en`, giữ `#hash`), `getAlternatePath`, thiếu key vi/en là lỗi TS.

### Đợt 2 (sau đợt 1)
- [x] **T3 - BaseLayout + Header + Footer + primitives + ThemeToggle + LangHint**
  - File: `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/components/LangHint.astro`, `src/components/islands/ThemeToggle.tsx`, `src/components/ui/{Button,Chip,Eyebrow}.astro`, `src/lib/profile.ts` (hằng tên tạm), cập nhật `src/pages/index.astro`, `src/pages/en/index.astro`.
  - Test: `npm run check` không lỗi kiểu; kiểm tra trình duyệt ở mục 6.

## 6. Kiểm tra cuối
- Lệnh: `npm run lint && npm run check && npm run test && npm run build`.
- agent-browser trên `npm run dev`, 1280×800 và 390×844:
  - So header/footer với `mockups/home.html` (vị trí, font, màu, chip VI/EN, nút tắt đèn) ở light + dark.
  - Bấm "tắt đèn" → chuyển dark có View Transition, reload vẫn dark, không nháy sáng (chụp ngay sau load).
  - Bấm EN trên `/` → `/en/` và ngược lại; `<html lang>` đúng; `head` có canonical + 3 `hreflang` + OG.
  - Giả lập `navigator.languages = ['en-US']` → thấy dải gợi ý trên `/`, đóng → reload không hiện lại; không hiện trên `/en/`.
  - Tab bằng bàn phím: skip link xuất hiện đầu tiên, focus ring thấy rõ; console không lỗi.
- Tài liệu cập nhật: `progress.md`, `docs/plans/02-design-system-layout.md`, `requirements.md` (2 quyết định mục 3), `ui-design.md` (component `LangHint`, ghi chú Fonts API), `architecture.md` (Fonts API thay cho "Fontsource package", i18n tạo sớm ở 02, sự kiện `themechange`).

## 7. Thay đổi so với lúc duyệt
- Fonts API: biến CSS của font phải khác tên theme Tailwind → `--font-bricolage/--font-be-vietnam/--font-jetbrains/--font-shantell`, map sang `--font-display/body/mono/hand` bằng `@theme static` (giữ mọi token kể cả token chưa dùng như `--color-room-*` cho cảnh 3D). `styles: ['normal']` để không tải italic. Preload: display 800 + body 400, subset latin + vietnamese.
- Tokens ghi đè thang `--text-*` và `--leading-tight` (1.02) của Tailwind theo mockup; `--radius-*` = 0 (trừ sm 2px, full).
- Thêm `src/components/pages/HomePage.astro` (trang trong `pages/` chỉ truyền `lang` theo conventions) và prop `overlay` cho `BaseLayout`.
- Chưa có ảnh OG → `og:image` chỉ xuất hiện khi truyền `ogImage` (làm ở phần 11).
- Phiên chính sửa ThemeToggle: bỏ `aria-label` khác chữ hiển thị (vi phạm label-in-name), tên nút = chữ hiển thị, mô tả để ở `title`.
- Kiểm tra trình duyệt (agent-browser): header/footer khớp mockup light/dark, desktop/mobile; đổi theme có View Transition, reload không nháy; LangHint hiện với trình duyệt tiếng Anh, đóng thì nhớ, không hiện trên `/en/`; chip EN → `/en/`; Tab: skip link đầu tiên, focus rõ.
