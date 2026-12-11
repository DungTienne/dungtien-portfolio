# Plan 04: i18n + content model

> Trạng thái: Đã xong (2026-12-12)
> Backlog: #04 · Chức năng: F09 + nền tảng nội dung cho F01-F06, F11 · Mockup: `mockups/home.html`, `mockups/project.html`
> Chế độ chạy: Tuần tự · Claude tự quyết theo ủy quyền (CLAUDE.md), không chờ duyệt

## 1. Mục tiêu
Toàn bộ nội dung của site nằm trong `src/content/` (Markdown + JSON song ngữ), có schema Zod kiểm tra lúc build, và các hàm đọc nội dung đã sẵn sàng cho phần 05-09. Thay hằng `OWNER_NAME` tạm bằng dữ liệu profile.

## 2. Bối cảnh
- Đã có (phần 02): `src/i18n/ui.ts`, `src/i18n/utils.ts` (`Lang`, `useTranslations`, `localizePath`, `getAlternatePath`), `src/lib/profile.ts` (`OWNER_NAME` tạm).
- Nội dung mẫu lấy từ mockup: `home.html` (debugger, git graph, sản phẩm, pipeline dịch vụ, TikTok), `project.html` (trường chi tiết sản phẩm). Danh sách trường M2 ở `docs/ui-design.md` (ghi chú cuối file).
- Skill: `astro` (Content Layer: `glob()`, `file()` loader, `image()` trong schema, `getCollection`/`getEntry`).

## 3. Quyết định (Claude tự quyết theo ủy quyền)
| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| 1 | Văn bản song ngữ trong JSON | Kiểu `L10n = { vi: string; en: string }`, cả hai bắt buộc | Thiếu bản dịch là lỗi build, không lọt ra site |
| 2 | Sản phẩm song ngữ | Mỗi sản phẩm 1 thư mục: `src/content/projects/<slug>/vi.md`, `en.md` (+ ảnh cạnh đó); trường không phụ thuộc ngôn ngữ (màu, link, phiên bản…) lặp ở cả 2 file nhưng helper kiểm tra khớp nhau | Một nơi cho mỗi sản phẩm, dễ thêm sản phẩm mới |
| 3 | Thời gian/giá trong pipeline dịch vụ | Để trong `services.json` (`scales`), số liệu tham khảo như mockup | Người dùng sửa ở một chỗ (phần 12) |
| 4 | Số follower / lượt xem | Nhập tay trong `videos.json` + `profile.json` | Không phụ thuộc API TikTok |
| 5 | Dữ liệu cá nhân chưa có (tên, công ty, link) | Giữ placeholder rõ ràng dạng `[Tên công ty]`, `Họ Tên` | Người dùng điền ở phần 12; không bịa |

## 4. Thiết kế dữ liệu (`src/content.config.ts`)
- **projects** (`glob` `**/*.md` trong `src/content/projects`): `title`, `hook`, `summary`, `color` (hex), `category` (`desktop`|`web`), `version?`, `size?`, `os?`, `license?`, `price?` (chuỗi hiển thị), `paid` (bool, mặc định false), `featured` (bool), `order` (number), `tech: string[]`, `links: {type: 'demo'|'download'|'github', url, label?}[]`, `features: {title, desc}[]`, `specs: {label, value}[]`, `releases: {version, date, notes}[]`, `screenshots: {src: image(), alt, caption}[]` (có thể rỗng), `demo?: 'doc-redactor'`, `disclaimer?`. Thân Markdown = phần mô tả chi tiết. `lang` suy từ tên file.
- **data** (`file()` loader, JSON trong `src/content/data/`): `profile.json` (name, role L10n, intro L10n, company, location, cvUrl {vi,en}, followers, tiktokHandle, email), `experience.json` (commit: hash, lane 0|1|2, from?, ref?, kind, message L10n, when, diff: {sign:'+'|'-', text L10n}[]), `skills.json` (nhóm: id, label L10n, items[]), `debugger.json` (7 bước: code line, vars, caption L10n), `services.json` (`services`: id, icon, name L10n, desc L10n, stack, artifacts L10n, example L10n; `scales`: s/m/l với hint, duration, demos, build), `videos.json` (id, topic, title L10n, views, url, cover?), `socials.json` (type, label, url, handle).
- **Helpers** `src/lib/content.ts` (dùng trong page/component, không gọi `getCollection` rải rác): `getProjects(lang)` (sắp theo `order`), `getFeaturedProjects(lang)`, `getProject(slug, lang)`, `getProjectSlugs()`, `getProfile()`, `getExperience()`, `getSkills()`, `getDebuggerSteps()`, `getServices()`, `getVideos()`, `getSocials()`; `pickL10n(value, lang)`. Tách phần logic thuần (`sortByOrder`, `projectSlugFromId`, `langFromId`, `assertProjectPairs`) vào `src/lib/contentUtils.ts` để test bằng Vitest.
- `OWNER_NAME` → `getProfile().name` (Header/Footer/BaseLayout); xoá `src/lib/profile.ts`.

## 5. Task
- [x] T1 schema + dữ liệu mẫu (3 sản phẩm × vi/en: doc-redactor, dubflow, buc-tuong; các file JSON theo mockup, dịch `en` đầy đủ).
- [x] T2 helpers + test (`contentUtils.test.ts`: sắp xếp, tách slug/lang, phát hiện sản phẩm thiếu bản vi/en hoặc lệch `color`/`links`).
- [x] T3 thay `OWNER_NAME`, `npm run check` sạch.

## 6. Kiểm tra
- `npm run lint && npm run check && npm run test && npm run build`.
- Cố ý làm hỏng một file (xoá `en` trong một mục JSON) → build báo lỗi rõ ràng → hoàn tác.
- Trình duyệt: `/` và `/en/` vẫn hiện tên từ `profile.json` ở header/footer, không lỗi console.

## 7. Thay đổi so với lúc duyệt
- `file()` loader trả mục theo thứ tự id, không theo thứ tự trong file → parser `jsonList` gán `order` = vị trí trong mảng, helper luôn `sortByOrder`. **Thứ tự trong file JSON là thứ tự hiển thị.**
- `services.json` giữ 1 file (`services` + `scales`) nhưng tách thành 2 collection `services`, `serviceScales`; thêm `getServiceScales()`, thêm `label` (Nhỏ/Vừa/Lớn) cho scale.
- `debuggerSteps`: `code` là mảng token `{text, kind}`, có `vars`, `breakpoint`, `showSkills`, `caption`, `highlight?` (refine: highlight phải nằm trong caption cả 2 ngôn ngữ). `experience.ref` có dạng `{type: 'head'|'tag', label}`.
- `assertProjectPairs` chỉ chạy khi có trang gọi helper sản phẩm (từ phần 06) – đã thử bằng trang tạm: thiếu `en.md` / lệch `color` làm build lỗi rõ ràng.
- Nội dung do Claude tự viết, **người dùng cần soát ở phần 12**: `profile.intro`, `profile.location`, toàn bộ chi tiết DubFlow và Bức Tường (dung lượng, phiên bản, ngày phát hành, tính năng, thông số), bản dịch tiếng Anh.
- Tên "Họ Tên" xuất hiện ở `profile.json` và trong code mẫu `debugger.json` → phần 05 sẽ chèn tên từ profile vào debugger để chỉ phải sửa một chỗ.
- Số follower / lượt xem lưu dạng số; định dạng theo ngôn ngữ ("1.000+", "12,4k") làm ở phần 06.
