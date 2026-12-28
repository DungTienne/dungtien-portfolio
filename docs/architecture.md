# Kiến trúc & tech stack

> Trạng thái: Đã chốt (2026-12-11)

## 1. Tổng quan
Site **tĩnh** (SSG): mọi trang được build sẵn thành HTML, host trên Cloudflare Workers (Static Assets). Ngoại lệ duy nhất là endpoint `POST /api/contact` chạy on-demand trên Worker để gửi email qua Resend (ADR-005). Không database. Nội dung nằm trong file Markdown/JSON trong repo (ADR-001). Tương tác nhỏ (đổi theme, form liên hệ) chạy bằng React island phía client.

```mermaid
flowchart LR
  Dev[Chủ sở hữu sửa content/*.md, *.json] -->|git push| GH[GitHub repo]
  GH -->|Workers Builds: npm run build| CF[Cloudflare Workers - Static Assets]
  User[Khách: mobile/desktop] -->|HTTPS dungtienne.id.vn| CF
  User -->|POST /api/contact + Turnstile token| CF
  CF -->|verify| TS[Cloudflare Turnstile]
  CF -->|Resend API| RS[Resend] -->|email| Mail[Hộp thư chủ sở hữu]
  User -->|bấm xem video| TT[TikTok player iframe]
```

## 2. Tech stack
| Thành phần | Lựa chọn | Phiên bản (2026-12-11) | ADR |
|---|---|---|---|
| Framework | Astro (output `static`; chỉ `/api/contact` dùng `prerender = false`) | 7.5.1 | ADR-002 |
| Adapter | `@astrojs/cloudflare` (`imageService: 'compile'`, tắt Images binding, `session: false` → không tạo KV) | 14.4.11, **ghim 14.x** (15.x đổi sang `cf` CLI + `cloudflare.config.ts`, cần ADR nếu nâng) | ADR-005 |
| UI tương tác | React qua `@astrojs/react` (chỉ cho island) | React 19.3.1, @astrojs/react 7.1.10 | ADR-002 |
| 3D | Three.js thuần, module TS trong `src/scripts/three/`, lazy-load trên trang chủ | three 0.187.x | ADR-006 |
| Ngôn ngữ | TypeScript, `strict` (preset `astro/tsconfigs/strict`) | **6.0.3, ghim `~6.0`** (`@astrojs/check` 0.9 chỉ hỗ trợ TS 5/6, chưa hỗ trợ TS 7) | |
| Styling | Tailwind CSS qua `@tailwindcss/vite` | 4.3.5 | ADR-002 |
| Nội dung | Astro Content Collections (Markdown + JSON, schema Zod) | đi kèm Astro | ADR-001 |
| i18n | Astro i18n routing tích hợp: `vi` (mặc định, không prefix) + `en` (`/en/...`) | đi kèm Astro | ADR-004 |
| SEO | `@astrojs/sitemap`, thẻ `hreflang`, canonical, Open Graph | 3.7.8 | |
| Ảnh | `astro:assets` (`<Image />`, tối ưu lúc build) | đi kèm Astro | |
| Font | Astro Fonts API (`fonts` trong config) với `fontProviders.fontsource()`: tự tải + tự host lúc build, sinh fallback, preload. Bricolage Grotesque, Be Vietnam Pro, JetBrains Mono, Shantell Sans; subset latin, latin-ext, vietnamese | đi kèm Astro 7 | |
| Form liên hệ | Endpoint Astro `/api/contact` trên Worker → Resend (SDK `resend`); chống spam bằng Cloudflare Turnstile + honeypot | resend 6.x (6.43.2) | ADR-005 |
| Hosting | Cloudflare Workers – Static Assets, deploy tự động qua Workers Builds (Git) | wrangler 4.173.1 | ADR-003 |
| Chất lượng | ESLint 10 (flat, `typescript-eslint` 8, `eslint-plugin-astro` 3, `eslint-plugin-jsx-a11y` 6 qua `overrides` vì plugin chưa khai báo hỗ trợ ESLint 10), Prettier 3 (+ plugin astro, tailwind), Vitest 5 | | |
| Analytics | Cloudflare Web Analytics (không cookie) | | ADR-003 |
| Node | Node.js 24 LTS (máy dev đang có 24.16) | | |
| Package manager | npm | | |

> Ghi chú: lúc chọn ở giai đoạn 2 người dùng chọn "Astro 5", nhưng bản ổn định hiện tại là Astro 7, nên dùng Astro 7 (cùng hướng, chỉ là bản mới hơn).

## 3. Cấu trúc thư mục (dự kiến)
```
portfolio/
├── public/
│   ├── cv/                     # CV PDF (vi/en)
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── content.config.ts       # Định nghĩa collections + schema Zod
│   ├── content/
│   │   ├── projects/           # Mỗi dự án 1 thư mục: vi.md, en.md, ảnh
│   │   └── posts/              # (sau MVP - F07) blog Markdown
│   ├── data/                   # JSON song ngữ: profile, experience, skills, services, videos, socials
│   ├── i18n/
│   │   ├── ui.ts               # Chuỗi giao diện vi/en
│   │   └── utils.ts            # getLangFromUrl, useTranslations, localizePath
│   ├── components/             # Component .astro (tĩnh)
│   │   └── islands/            # Component React (.tsx) có tương tác: ThemeToggle, ContactForm, TikTokEmbed
│   ├── layouts/
│   │   └── BaseLayout.astro    # <head> SEO, hreflang, theme script, header/footer
│   ├── pages/
│   │   ├── api/contact.ts              # Endpoint on-demand (prerender = false): validate, verify Turnstile, gửi Resend
│   │   ├── index.astro                 # Trang chủ vi
│   │   ├── projects/[slug].astro       # Chi tiết sản phẩm vi
│   │   └── en/
│   │       ├── index.astro             # Trang chủ en
│   │       └── projects/[slug].astro   # Chi tiết sản phẩm en
│   ├── scripts/three/          # room.ts (hero), maze.ts (TikTok: mê cung + BFS/DFS/A*) – ADR-006
│   └── styles/global.css       # Tailwind + design tokens (@theme)
├── astro.config.mjs
├── wrangler.jsonc              # Chỉ name + compatibility_date; adapter tự sinh main/assets lúc build (dist/client/wrangler.json)
└── package.json
```
Trang `vi` và `en` dùng chung component trang; file trong `pages/en/` chỉ truyền `lang`.

## 4. Trang & điều hướng
| Route | Nội dung | Chức năng |
|---|---|---|
| `/` , `/en/` | Trang chủ one-page: Hero, Giới thiệu/Kỹ năng, Kinh nghiệm, Sản phẩm nổi bật, Dịch vụ, TikTok, Liên hệ | F01, F02, F03, F04, F05, F06, F11 |
| `/projects/<slug>`, `/en/projects/<slug>` | Chi tiết một sản phẩm: mô tả, ảnh, công nghệ, nút dùng thử / tải về / GitHub | F03 |
| `/blog/...` | (sau MVP) | F07 |
| `404` | Trang lỗi song ngữ | |

Đổi ngôn ngữ: nút VI/EN chuyển sang URL tương ứng của cùng trang. Dark/light (F10): mặc định theo hệ điều hành, lưu lựa chọn vào `localStorage`, script inline trong `<head>` để không nháy màu.

## 5. Mô hình nội dung (thực tế, phần 04)
Định nghĩa ở `src/content.config.ts` (Zod `astro/zod`, loader `glob`/`file` từ `astro/loaders`). Văn bản song ngữ dùng `l10n = { vi, en }` (cả hai bắt buộc).
- **projects** – `src/content/projects/<slug>/{vi,en}.md`, id `<slug>/<lang>`. Trường: `title, hook, summary, color (#hex), category (desktop|web), version?, size?, os?, license?, price?, paid, featured, order, tech[], links[{type: demo|download|github, url, label?}], features[{title, desc}], specs[{label, value}], releases[{version, date, notes}], screenshots[{src: image(), alt, caption}], demo? ('doc-redactor'), disclaimer?`; thân Markdown = mô tả chi tiết. `assertProjectPairs` bắt buộc đủ vi/en và các trường không phụ thuộc ngôn ngữ (category, color, version, size, paid, featured, order, demo, tech, links) khớp nhau.
- **JSON** trong `src/content/data/` (mỗi file là mảng mục có `id`; thứ tự trong file = thứ tự hiển thị): `profile.json` (id `main`), `experience.json` (commit git graph), `skills.json`, `debugger.json` → collection `debuggerSteps`, `services.json` (`services` + `scales` → 2 collection), `videos.json`, `socials.json`.
- **Truy cập** chỉ qua `src/lib/content.ts`: `getProjects/getFeaturedProjects/getProject/getProjectSlugs`, `getProfile`, `getExperience`, `getSkills`, `getDebuggerSteps`, `getServices`, `getServiceScales`, `getVideos`, `getSocials` (hai hàm này bỏ mục còn link `#`), `pickL10n`. URL sản phẩm cũ chuyển hướng bằng `public/_redirects`. Logic thuần (có test) ở `src/lib/contentUtils.ts`.

## 6. Luồng chính
- **Cập nhật nội dung:** sửa file → `git push` → Cloudflare build & deploy (~1 phút). Mỗi branch khác `main` có URL preview.
- **Liên hệ (F05):** React island `ContactForm` (validate phía client, widget Turnstile, trường honeypot) → `POST /api/contact` (JSON) → Worker validate lại phía server, verify token Turnstile, gửi email qua Resend tới `CONTACT_TO_EMAIL` với `reply-to` là email khách → trả JSON `{ ok }`. Client báo trạng thái thành công/thất bại. Gửi từ địa chỉ thuộc tên miền đã verify trên Resend (vd. `no-reply@dungtienne.id.vn`).
- **Video TikTok (F04):** hiển thị ảnh cover + nút play (facade); chỉ khi bấm mới nạp iframe player TikTok, để trang không tải script nặng của TikTok.

## 6b. Build & deploy (thực tế, 2026-12-12)
- `npm run build` → trang tĩnh trong `dist/client/` + `dist/client/wrangler.json` (config hợp nhất do adapter sinh) + `.wrangler/deploy/config.json` trỏ tới nó; `wrangler deploy` tự theo.
- `compatibility_date` không được muộn hơn workerd đi kèm wrangler (hiện `2026-12-01`); để ngày tương lai build sẽ lỗi `ERR_FUTURE_COMPATIBILITY_DATE`.
- `/api/contact` (phần 10): SDK Resend 6 chạy trên workerd **không cần** `nodejs_compat` (đã kiểm tra bằng `wrangler dev`), nên `wrangler.jsonc` không có cờ này. Env/secrets đọc bằng `import { env } from 'cloudflare:workers'` (adapter 14 đã gỡ `Astro.locals.runtime.env`). `PUBLIC_TURNSTILE_SITE_KEY` được nhúng lúc build, nên phải có trong build variables của Cloudflare.
- Prerender: adapter đặt `prerenderEnvironment: 'node'` (ADR-007) để route `/og/*.png` dùng được `sharp` và đọc font; `/api/contact` vẫn là Worker (workerd).
- Ảnh OG: `src/lib/ogImage.ts` (cây phần tử thuần, có test) + `src/lib/ogRender.ts` (`satori` → SVG → `sharp` → PNG, chỉ Node) + route `src/pages/og/[...slug].png.ts`. `BaseLayout` mặc định dùng ảnh trang chủ theo ngôn ngữ; `HomePage`/`ProjectPage` truyền ảnh riêng và `ogImageAlt`.
- `public/_headers` (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy, CSP, COOP `same-origin`, CORP `same-origin` trừ `/og/*` và icon là `cross-origin`, X-Permitted-Cross-Domain-Policies, Origin-Agent-Cluster; phần 13): `_headers` **không** áp cho response do Worker tạo, nên `/api/contact` tự gắn header bảo mật trong `contactHandler.ts`. HSTS bật ở dashboard Cloudflare, không đặt trong file này. `style-src 'unsafe-inline'` là rủi ro chấp nhận (plan 13). `public/.well-known/security.txt` (RFC 9116, hết hạn 2027-12-12, cần gia hạn). Adapter chỉ thêm rule `/_astro/*` vào file này. Integration `cspScriptHashes` (astro.config.mjs, logic ở `src/lib/csp.ts`) điền hash script nội tuyến vào `script-src`. `robots.txt` sinh bởi `src/pages/robots.txt.ts` từ `getSiteUrl()`.
- Vitest: `astro.config.mjs` bỏ adapter khi `process.env.VITEST` (adapter khởi động workerd làm Vitest lỗi).

## 6c. Quy ước giao tiếp phía client
- Đổi theme: `ThemeToggle` (island) phát `window` event `themechange` với `detail.theme: 'light' | 'dark'`; cảnh 3D (phần 07/08) nghe sự kiện này để đổi ánh sáng/màu. Theme lưu ở `localStorage.theme`; script inline trong `BaseLayout` gắn `.dark` trước khi vẽ.
- Console easter egg (phần 14): `BaseLayout` render `<script type="application/json" id="console-data">` (hồ sơ, kinh nghiệm, kỹ năng, chuỗi `console.*`) và nạp lười `src/scripts/consoleEgg.ts` sau `whenIdle()`; logic thuần + test ở `src/lib/consoleEgg.ts`. Gắn `window.tien` và getter `sudo`/`rm`/`ls` (chỉ khi chưa tồn tại). Giải đúng thử thách thì phát `window` event `roomparty` (`ROOM_PARTY_EVENT` trong `roomData.ts`); `room.ts` đổi màu đèn bàn ~4s (reduced-motion: đổi 1 lần). `contactprefill` / `sessionStorage.contactBrief` nhận thêm dạng `ContactNote { message }` (chỉ điền lời nhắn). `src/lib/csp.ts` bỏ qua cả `application/json` lẫn `application/ld+json` khi tính hash. Chỉ dùng `console.log/table/group`, không `error/warn`.
- i18n: `src/i18n/ui.ts` (từ điển, `en` có kiểu `Record<UiKey, string>` nên thiếu key là lỗi TS) + `src/i18n/utils.ts` (`getLangFromUrl`, `useTranslations` có thay `{tham_số}`, `localizePath`, `getAlternatePath`). Tạo sớm ở phần 02; phần 04 chỉ thêm key/nội dung.
- Cảnh 3D: `src/scripts/three/room.ts` (`mountRoom(el, data)` trả hàm dọn), `textures.ts`, `css.ts` (đọc token/font từ CSS variable – Fonts API đặt tên family có hậu tố băm). Dữ liệu cảnh dựng ở server bằng `src/lib/roomData.ts`, truyền qua `data-room`. Nạp lười bằng `src/scripts/lazy.ts` (`whenVisible` + `whenIdle`). Mê cung: thuật toán thuần ở `src/lib/maze.ts` (có seed, có test), vẽ ở `src/scripts/three/maze.ts`; `dispose.ts` dọn scene dùng chung; `three` nằm trong một chunk chung cho cả 2 cảnh.
- Player TikTok: `TikTokPlayer.astro` (một `<dialog>`/trang), iframe `https://www.tiktok.com/player/v1/<id>` chỉ tạo khi mở; id lấy bằng `getTikTokVideoId` (`src/lib/tiktok.ts`).
- 404: `src/pages/404.astro` + `src/pages/en/404.astro`; integration `flatEnglish404` (astro.config.mjs) đổi `en/404/index.html` → `en/404.html`; `wrangler.jsonc` `assets.not_found_handling: "404-page"` (Workers phục vụ 404.html gần nhất theo thư mục).
- SEO có cấu trúc: `BaseLayout` prop `jsonLd`, dựng bằng `src/lib/seo.ts`.
- Brief dịch vụ → form: `ServicePipeline` ghi `sessionStorage.contactBrief = {service, scale}` và phát `window` event `contactprefill` (hằng ở `src/lib/pipeline.ts`); form liên hệ (phần 10) đọc/nghe để điền sẵn.
- Form liên hệ (phần 10): handler `src/lib/contactHandler.ts` (`handleContact(request, env, deps)`, test được không cần workerd), route mỏng `src/pages/api/contact.ts` (`ALL`, trả 405 cho method khác POST). Schema dùng chung `src/lib/contactSchema.ts`; mã lỗi theo ô (`required|short|long|invalid`) được island đổi thành chuỗi `contact.err.*`. Island `ContactForm` nạp script Turnstile khi hiển thị (`turnstileClient.ts`), vẽ lại widget khi đổi theme, đọc `sessionStorage.contactBrief` khi mount và nghe `contactprefill`. Body tối đa 16 KB (413). Phần 13: trả 403 `FORBIDDEN` khi `Sec-Fetch-Site: cross-site` hoặc `Origin` khác origin request (trước khi đọc body); Turnstile kiểm `hostname` trùng host của request (bỏ qua với secret test `1x000…AA`); tên/tiêu đề email bỏ ký tự điều khiển, bidi và zero-width. CI: `permissions: contents: read`, action pin SHA, `npm audit --omit=dev --audit-level=high`; `.github/dependabot.yml` (npm + actions hằng tuần, bỏ qua major của `@astrojs/cloudflare` và `typescript`).
- Gợi ý ngôn ngữ: `localStorage.langHintDismissed = '1'` khi người xem đóng dải gợi ý.

## 7. Biến môi trường
| Biến | Dùng cho | Ghi chú |
|---|---|---|
| `PUBLIC_TURNSTILE_SITE_KEY` | Widget Turnstile phía client | Công khai |
| `TURNSTILE_SECRET_KEY` | Verify Turnstile trên Worker | **Secret** (`wrangler secret put`), không commit |
| `RESEND_API_KEY` | Gửi email | **Secret**, không commit |
| `CONTACT_TO_EMAIL` | Hộp thư nhận liên hệ | Biến Worker |
| `CONTACT_FROM_EMAIL` | Địa chỉ gửi (tên miền đã verify trên Resend) | Biến Worker |
| `PUBLIC_SITE_URL` | `site` trong astro.config (canonical, sitemap) | Mặc định `https://dungtienne.id.vn`; đổi tên miền chỉ cần đổi biến này |

## 8. Skills cho stack
| Skill | Nguồn | Lệnh cài | Áp dụng | Ngày cài |
|---|---|---|---|---|
| `astro` | astrolicious/agent-skills | `npx skills add astrolicious/agent-skills --skill astro -y` | Frontend: page, component, content collections, adapter | 2026-12-11, cài vào dự án (`.agents/skills`, symlink `.claude/skills`) |
| `tailwind-design-system` | wshobson/agents | `npx skills add wshobson/agents --skill tailwind-design-system -y` | Styling: design tokens `@theme`, dark mode | 2026-12-11, cài vào dự án |
| `agent-browser` | vercel-labs/agent-browser | đã có sẵn global (`~/.claude/skills/agent-browser`) | Test trình duyệt: so mockup, smoke test form | có sẵn |

Backend: không tìm riêng (chỉ có 1 endpoint nhỏ trong Astro). Tài liệu dự án luôn ưu tiên hơn hướng dẫn trong skill.

## 9. Việc cần chuẩn bị bên ngoài (chủ sở hữu)
- Tài khoản Cloudflare; trỏ DNS `dungtienne.id.vn` (khuyến nghị chuyển nameserver về Cloudflare).
- Tài khoản Resend (free: 3.000 email/tháng, 100/ngày); verify tên miền bằng bản ghi DNS (SPF/DKIM).
- Tạo Turnstile widget trên Cloudflare để lấy site key/secret.
