# Plan 01: Khởi tạo project

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #01 · Chức năng: nền tảng · Mockup: -
> Chế độ chạy: Tuần tự

## Context
Giai đoạn 1-4 đã chốt (requirements, architecture, conventions, ui-design + mockups). Thư mục hiện chỉ có `docs/`, `mockups/`, `CLAUDE.md`, skills (`.claude/skills`, `.agents/skills`, `skills-lock.json`); chưa có code, chưa git. Phần 01 dựng bộ khung project đúng stack đã chốt để các phần sau (02-12) chỉ việc thêm tính năng. Xong phần này: `npm run dev` chạy được trang trống, `lint/check/test/build` đều pass, build ra được bản cho Cloudflare.

## 1. Mục tiêu
Project Astro 7 chạy được, đủ công cụ chất lượng (TS strict, ESLint, Prettier, Vitest), có adapter Cloudflare + `wrangler.jsonc` để phần 03 chỉ còn nối GitHub/Cloudflare. Repo git khởi tạo với commit đầu tiên.

## 2. Bối cảnh đã phân tích
- Không có code cũ để tái dùng. Tài liệu bắt buộc theo: `docs/architecture.md` (mục 2, 3, 7), `docs/conventions.md` (mục 4, 7, 8).
- Kiểm tra tương thích (npm, 2026-12-12):
  - `astro` 7.5.x cần Node ≥ 22.23.4 → máy có Node 24.16 ✔.
  - `@astrojs/cloudflare` 14.4.x peer `astro ^7.5.0` ✔; `@astrojs/react` 7.1.x hỗ trợ React 19 ✔.
  - **`@astrojs/check` chỉ hỗ trợ TypeScript ^5 || ^6** → ghim **TypeScript 6.0.x**, không dùng TS 7 (bản mới nhất). Ghi vào architecture.
- Skill: `astro` (CLI, adapter, cấu trúc), `tailwind-design-system` (chỉ dùng tới ở phần 02).

## 3. Quyết định nghiệp vụ
Không có (phần việc thuần kỹ thuật).

## 4. Quyết định kỹ thuật (trong khuôn khổ đã chốt)
- Scaffold bằng `npm create astro@latest` template `minimal`, TS strict, `--no-install --no-git` vào thư mục tạm trong scratchpad rồi chép vào repo (thư mục repo không trống nên tránh để CLI từ chối/ghi đè). Không đụng `docs/`, `mockups/`, `CLAUDE.md`, skills.
- `astro.config.mjs`: `output: 'static'`, `site` từ `PUBLIC_SITE_URL` (mặc định `https://dungtienne.id.vn`), integrations `react()`, `sitemap()`, adapter `cloudflare()`, Tailwind qua `@tailwindcss/vite`. Cấu hình `i18n` (`defaultLocale: 'vi'`, `locales: ['vi','en']`, `prefixDefaultLocale: false`) đặt ngay từ đầu theo ADR-004.
- `src/styles/global.css` chỉ `@import "tailwindcss";` (tokens để phần 02).
- `src/pages/index.astro` trang tạm "Đang xây dựng" + `src/pages/en/index.astro` (để kiểm tra i18n routing và build).
- `wrangler.jsonc`: name `portfolio`, `compatibility_date` hiện tại, `assets.directory` theo output của adapter (xác nhận theo docs adapter khi làm; ghi đúng vào architecture).
- Scripts `package.json`: `dev`, `build`, `preview`, `check` (`astro check`), `lint` (`eslint .` + `prettier --check .`), `format` (`prettier --write .`), `test` (`vitest run`).
- ESLint flat config: `typescript-eslint`, `eslint-plugin-astro`, `eslint-plugin-jsx-a11y`; bỏ qua `mockups/`, `dist/`, `.astro/`, `.wrangler/`, `.claude/`, `.agents/`.
- Prettier: `prettier-plugin-astro`, `prettier-plugin-tailwindcss`; 2 space, nháy đơn, có `;`, `printWidth` 100. `.prettierignore` loại `mockups/`, `docs/` (giữ nguyên định dạng tài liệu viết tay), lockfile, build output.
- `.editorconfig` (UTF-8, LF, final newline) + `.gitattributes` `* text=auto eol=lf` (Windows).
- `.gitignore`: `node_modules`, `dist`, `.astro`, `.wrangler`, `.env*` (trừ `.env.example`), `.dev.vars` (trừ `.dev.vars.example`).
- `.env.example` / `.dev.vars.example` liệt kê đủ biến ở architecture mục 7 (giá trị rỗng).
- Vitest: `vitest.config.ts` dùng `getViteConfig` của Astro; 1 test mẫu `src/lib/site.test.ts` cho hàm `getSiteUrl()` (`src/lib/site.ts`, đọc `PUBLIC_SITE_URL`, bỏ `/` cuối) — để pipeline test có thật, hàm này phần 02 dùng cho canonical.
- `package.json` `engines.node: ">=22.23.4"`; `.nvmrc` = `24`.
- Git: `git init -b main`, commit đầu `chore: scaffold Astro project with tooling` (Conventional Commits). Chưa push (phần 03).

## 5. Task
### Đợt 1
- [x] **T1 - Scaffold + dependencies**
  - Việc: scaffold minimal vào scratchpad, chép vào repo; cài `@astrojs/react react react-dom @types/react @types/react-dom @astrojs/cloudflare @astrojs/sitemap tailwindcss @tailwindcss/vite`, dev: `typescript@~6.0 @astrojs/check wrangler vitest eslint typescript-eslint eslint-plugin-astro eslint-plugin-jsx-a11y prettier prettier-plugin-astro prettier-plugin-tailwindcss`.
  - File: `package.json`, `package-lock.json`, `tsconfig.json`, `astro.config.mjs`, `src/pages/index.astro`, `src/pages/en/index.astro`, `src/styles/global.css`, `public/favicon.svg`, `wrangler.jsonc`.
  - Test: `npm run build` thành công.
  - Xong khi: `npm run dev` mở được `/` và `/en/`.

### Đợt 2 (sau T1)
- [x] **T2 - Công cụ chất lượng + config repo**
  - Việc: ESLint, Prettier, Vitest, `.editorconfig`, `.gitattributes`, `.gitignore`, `.env.example`, `.dev.vars.example`, `.nvmrc`, scripts; `src/lib/site.ts` + test.
  - File: `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `vitest.config.ts`, `src/lib/site.ts`, `src/lib/site.test.ts`, các file dot ở trên.
  - Test: `npm run lint`, `npm run check`, `npm run test`, `npm run build` đều pass.

### Đợt 3 (sau T2, phiên chính làm)
- [x] **T3 - Git init + commit đầu** (kiểm tra `git status` không có secret/`node_modules`).

## 6. Kiểm tra cuối
- Lệnh: `npm run lint && npm run check && npm run test && npm run build`; `npx wrangler deploy --dry-run` (không deploy thật) để xác nhận cấu hình Cloudflare đọc được.
- Trình duyệt: `npm run dev` → agent-browser mở `/` và `/en/`, không lỗi console.
- Tài liệu cập nhật: `progress.md` (01 xong, backlog cột Plan), `architecture.md` (phiên bản thực tế đã cài, TS 6 lý do, đường dẫn assets wrangler), `CLAUDE.md` (mục "Lệnh thường dùng"), lưu plan vào `docs/plans/01-khoi-tao-project.md`.

## 7. Thay đổi so với lúc duyệt
- `@astrojs/cloudflare` ghim `^14.4` (npm mặc định đã ra 15.0.0, đổi sang `cf` CLI – ngoài phạm vi kiến trúc đã chốt).
- ESLint 10: thêm `overrides` cho `eslint-plugin-jsx-a11y` (plugin chưa khai báo peer ESLint 10); đã thử rule a11y + `no-explicit-any` vẫn hoạt động. Gỡ khi plugin hỗ trợ chính thức.
- `wrangler.jsonc` chỉ có `name` + `compatibility_date: 2026-12-01`: adapter 14 tự sinh `main`/`assets` (`dist/client`), khác ghi chú cũ `assets.directory = ./dist`.
- Vitest: bỏ adapter khi chạy test (`process.env.VITEST`), vì workerd làm Vitest lỗi.
- Phiên chính thêm: `session: false`, `imageService: 'compile'`, `imagesBindingName: false` để không tự tạo KV `SESSION` và binding `IMAGES` (site tĩnh không cần). Dry-run sau đó: "No bindings found".
- Còn lại: `npm audit` báo 5 lỗ hổng mức moderate ở dependency gián tiếp (chưa xử lý, xem lại ở phần 11).
