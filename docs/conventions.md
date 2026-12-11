# Conventions

> Trạng thái: Đã chốt (2026-12-11)
> Viết bằng ví dụ cụ thể. Khi phân vân, làm theo pattern của code hiện có. Tài liệu này ưu tiên hơn hướng dẫn trong skill `astro` / `tailwind-design-system`.

## 1. Đặt tên
| Đối tượng | Quy ước | Ví dụ đúng | Ví dụ sai |
|---|---|---|---|
| Component `.astro` / `.tsx` | PascalCase | `ProjectCard.astro`, `ContactForm.tsx` | `project-card.astro` |
| File TS thường (util, lib) | camelCase | `localizePath.ts`, `contactSchema.ts` | `LocalizePath.ts`, `contact_schema.ts` |
| Route trong `src/pages` | kebab-case (theo URL) | `projects/[slug].astro` | `Projects/[Slug].astro` |
| Slug dự án / thư mục content | kebab-case, tiếng Anh, không dấu | `buc-tuong-storytelling`, `doc-redactor` | `Bức Tường`, `docRedactor` |
| Biến / hàm | camelCase, hàm bắt đầu bằng động từ | `getFeaturedProjects()`, `isPaid` | `featured_projects()`, `paid_flag` |
| Hằng số cấu hình | UPPER_SNAKE_CASE | `DEFAULT_LANG` | `defaultLang` (khi là hằng toàn cục) |
| Type / interface | PascalCase, không tiền tố `I` | `Project`, `Lang` | `IProject` |
| Key JSON trong `src/data` | camelCase | `"jobTitle"` | `"job_title"` |
| Key chuỗi UI trong `i18n/ui.ts` | `khuVuc.ten` (dot, camelCase) | `'nav.projects'`, `'contact.submit'` | `'NavProjects'` |
| API endpoint | `/api/<danh-tu>` kebab-case | `/api/contact` | `/api/sendContactEmail` |
| Biến môi trường | UPPER_SNAKE_CASE, công khai thì có tiền tố `PUBLIC_` | `PUBLIC_TURNSTILE_SITE_KEY` | `turnstileKey` |

## 2. Tổ chức code
Theo cấu trúc trong `docs/architecture.md` mục 3. Quy tắc thêm:

- **Ưu tiên `.astro`.** Chỉ viết React (`src/components/islands/*.tsx`) khi có state phía client (form, toggle, facade video). Hydrate bằng `client:visible` mặc định; `client:load` chỉ khi cần ngay lúc tải (ThemeToggle ở header).
- **Không đặt logic trong markup.** Lọc/sắp xếp nội dung để trong `src/lib/` (vd. `src/lib/projects.ts`), page chỉ gọi hàm.
  ```astro
  ---
  // Đúng
  const projects = await getFeaturedProjects(lang);
  ---
  ```
  ```astro
  ---
  // Sai: logic lọc nằm rải rác trong page
  const projects = (await getCollection('projects')).filter(p => p.id.endsWith(lang) && p.data.featured).sort(...);
  ---
  ```
- **Trang vi và en dùng chung component trang** (`src/components/pages/HomePage.astro`); file trong `src/pages/` và `src/pages/en/` chỉ truyền `lang`.
- **Không hard-code chuỗi giao diện.** Mọi chữ hiển thị lấy từ `i18n/ui.ts` (qua `useTranslations(lang)`) hoặc từ content/data. `ui.ts` khai báo kiểu sao cho thiếu key ở một ngôn ngữ là lỗi TypeScript.
  ```astro
  <button>{t('contact.submit')}</button>   <!-- Đúng -->
  <button>Gửi</button>                      <!-- Sai -->
  ```
- **Link nội bộ luôn qua `localizePath(path, lang)`**, không ghép chuỗi tay.
- **Không hard-code tên miền**: dùng `Astro.site` / `PUBLIC_SITE_URL`.
- **Validate dùng Zod** (`astro/zod`): schema content trong `content.config.ts`; schema form liên hệ ở `src/lib/contactSchema.ts`, dùng chung cho client và `/api/contact`.

## 3. Styling (Tailwind 4)
- Design tokens khai báo một chỗ: `@theme` trong `src/styles/global.css` (giá trị lấy từ `mockups/styles.css` ở giai đoạn 4).
- **Chỉ dùng màu semantic**, không dùng màu thô trong markup:
  ```html
  <div class="bg-surface text-foreground border-border">   <!-- Đúng -->
  <div class="bg-white text-gray-900 border-gray-200">     <!-- Sai -->
  ```
- Dark mode: class `.dark` trên `<html>` + `@custom-variant dark`. Token đổi giá trị trong `.dark { ... }`, nên hiếm khi cần viết `dark:` trong markup.
- Mobile-first: class gốc cho mobile, thêm `md:` / `lg:` cho màn lớn.
- Không dùng `@apply` trừ style nền tảng (vd. nội dung Markdown `.prose`). Lặp lại nhiều thì tách component.
- Thứ tự class do `prettier-plugin-tailwindcss` tự sắp xếp.

## 4. Format & lint
- **Prettier**: `prettier-plugin-astro` + `prettier-plugin-tailwindcss`; 2 space, dấu nháy đơn, có dấu chấm phẩy, `printWidth` 100.
- **ESLint** (flat config `eslint.config.js`): `typescript-eslint`, `eslint-plugin-astro`, `eslint-plugin-jsx-a11y`.
- **TypeScript**: preset `astro/tsconfigs/strict`; cấm `any` (dùng `unknown` rồi thu hẹp kiểu).
- `.editorconfig`: UTF-8, LF, newline cuối file.
- Lệnh kiểm tra trước khi coi là xong: `npm run lint`, `npm run check` (`astro check`), `npm run test`, `npm run build`.

## 5. Xử lý lỗi & logging
- Nội dung sai schema → build fail (mong muốn; không bắt lỗi để "cho qua").
- Trong `/api/contact`: không để lỗi ném ra ngoài; bắt và trả JSON theo mục 6. Log bằng `console.error('[contact] <mô tả>', { code, status })` (hiện trong Workers Logs).
- **Không log dữ liệu cá nhân** của khách (tên, email, nội dung tin nhắn) và không log secret.
- Phía client: hiển thị thông báo lỗi thân thiện theo ngôn ngữ trang (từ `ui.ts`), không hiện thông báo kỹ thuật.

## 6. API (`/api/contact`)
Request: `POST`, `Content-Type: application/json`
```json
{ "name": "Nguyễn Văn A", "email": "a@example.com", "need": "hire", "message": "...", "lang": "vi", "turnstileToken": "...", "website": "" }
```
(`need`: `hire` | `software` | `other`; `website` là honeypot, phải rỗng.)

Thành công — `200`:
```json
{ "ok": true }
```
Lỗi:
```json
{ "ok": false, "error": { "code": "VALIDATION_ERROR", "fields": { "email": "invalid" } } }
```
| HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body sai schema (kèm `fields`) |
| 403 | `CAPTCHA_FAILED` | Token Turnstile không hợp lệ |
| 200 | (giả `ok: true`) | Honeypot có giá trị → bỏ qua im lặng, không gửi mail |
| 405 | `METHOD_NOT_ALLOWED` | Không phải POST |
| 502 | `SEND_FAILED` | Resend trả lỗi |
| 500 | `INTERNAL_ERROR` | Lỗi khác |

## 7. Test
- **Vitest** cho logic: `src/lib/**`, `src/i18n/utils.ts`, schema form, và handler `/api/contact` (mock `fetch` của Turnstile và client Resend).
- File test đặt cạnh file nguồn: `contactSchema.test.ts`.
- **Bắt buộc test**: mọi hàm trong `src/lib` và `src/i18n`; mọi nhánh mã lỗi ở mục 6.
- Không viết unit test cho component trình bày thuần. Kiểm tra giao diện bằng `agent-browser`: so với mockup ở mobile (375px) và desktop (1280px), cả dark/light, cả vi/en; smoke test gửi form.
- Không đặt mức coverage cứng.

## 8. Git
- (Đã xác nhận 2026-12-11) `main` luôn deploy được (production). Mỗi phần việc trên branch `feat/<ten-ngan>` / `fix/<ten-ngan>` → Cloudflare tạo URL preview → xem ổn thì merge vào `main`.
- Commit message: **Conventional Commits**, tiếng Anh, ngắn:
  - Đúng: `feat(projects): add project detail page`, `fix(contact): handle Resend timeout`, `content: add doc-redactor project`
  - Sai: `update`, `sửa lỗi`, `WIP`
  - Loại dùng: `feat`, `fix`, `content` (chỉ sửa nội dung), `style`, `refactor`, `test`, `docs`, `chore`.
- Repo GitHub **public** (đã xác nhận): tuyệt đối không commit `.env`, `.dev.vars`, secret, email cá nhân chưa muốn công khai.
- Không commit `.env`, `.dev.vars`, secret. Có `.env.example` / `.dev.vars.example` liệt kê biến.

## 9. Comment & ngôn ngữ
- Tên biến/hàm/file/commit: **tiếng Anh**.
- Comment: tiếng Anh (đã xác nhận), ngắn, chỉ giải thích **vì sao** (không lặp lại code làm gì).
- Nội dung hiển thị: luôn có đủ `vi` và `en`.

## 10. Khả năng truy cập & SEO (bắt buộc)
- HTML semantic (`header`, `main`, `section` có heading, `nav`, `footer`); mỗi trang đúng một `h1`.
- Mọi ảnh có `alt` có nghĩa (ảnh trang trí: `alt=""`); dùng `<Image />` của `astro:assets`.
- Focus nhìn thấy được; điều khiển được bằng bàn phím; tương phản đạt WCAG AA ở cả dark/light.
- Mỗi trang có `title`, `description`, canonical, `hreflang` vi/en/x-default, Open Graph — đặt trong `BaseLayout` qua props, không viết tay trong page.
- Tôn trọng `prefers-reduced-motion` cho animation.
