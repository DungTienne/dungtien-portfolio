# Thiết kế giao diện

> Trạng thái: Đã chốt (2026-12-12)
> Mockup: mở `mockups/index.html` bằng trình duyệt.

## 0. Nguồn cảm hứng, research & định hướng
### Nguồn cảm hứng (người dùng cung cấp, 2026-12-11)
- App/website tham khảo: chưa có.
- Thương hiệu (logo, màu, font): chưa có — cần đề xuất từ đầu.
- Từ khóa phong cách: **sáng tạo, nhiều animation đẹp mắt, thu hút**.
- Điều không muốn: **dấu hiệu "AI slop"** — gradient (đặc biệt tím-xanh), card có border trái màu nhấn, và các mẫu đại trà tương tự.
- Theme mặc định: theo cài đặt hệ điều hành.
- Thiết bị chính: điện thoại (khách từ TikTok) + desktop (khách hàng doanh nghiệp).

### Research (2 sub-agent Haiku, 2026-12-11; phiên chính đã kiểm tra lại phần font)
**Xu hướng (mang tính định hướng, nguồn chủ yếu là blog):**
- Còn mới: typography kiểu tạp chí (headline cực lớn, kết hợp serif + grotesk), layout dạng gallery để sản phẩm tự nói, chi tiết vẽ tay/texture, một khoảnh khắc 3D/tương tác duy nhất ở hero (không trải khắp site).
- Đã nhàm / dễ thành AI slop: glassmorphism, bento grid kính + icon, hero giữa + 3 card tính năng, neon trên nền tối, gradient tím-xanh, accent `indigo-500`, card border trái, icon trong vòng tròn, Inter cho mọi thứ, pill badge, emoji bullet, CTA chung chung "Let's build", **mọi section cùng fade-up một kiểu easing**.
- Animation hợp site tĩnh: CSS scroll-driven animations (`animation-timeline: view()`, cần `@supports` + fallback), GSAP + ScrollTrigger (nay miễn phí cả thương mại – https://webflow.com/blog/gsap-becomes-free) cho text reveal/pin, View Transitions cho chuyển trang/đổi theme. Con trỏ từ tính, marquee: chỉ desktop. Smooth scroll (Lenis) có báo cáo lỗi trên mobile → không dùng hoặc tắt trên cảm ứng.
- `prefers-reduced-motion`: đặt rõ trạng thái cuối hiển thị, không chỉ `animation: none` (dễ kẹt opacity 0) – https://web.dev/articles/prefers-reduced-motion
- Font có subset tiếng Việt (đã kiểm tra qua api.fontsource.org): Be Vietnam Pro, Fraunces, Space Grotesk, Bricolage Grotesque, Manrope, JetBrains Mono, Unbounded, Familjen Grotesk, Big Shoulders Display, Archivo, Lexend, Geist Mono. **Không có tiếng Việt:** Syne, Instrument Serif. Line-height body ≥ 1.5 vì dấu tiếng Việt.

**Portfolio tham khảo:**
- Marc Lou (https://marclou.com) – card sản phẩm có hook 1 câu + tag trạng thái/kết quả thật; nhúng video mới nhất + số follower.
- Bruno Simon (https://bruno-simon.com) – hero tương tác như game, rất nhớ, nhưng chôn nội dung và nặng trên mobile.
- Rauno Freiberg (https://rauno.me) – vi tương tác tinh tế (nút copy email hiện "Copied").
- Brittany Chiang (https://brittanychiang.com) – rõ ràng nhưng chính là kiểu "template" cần tránh.
- Khoảng trống: hầu như không site nào có mục dịch vụ freelance mạnh → cơ hội làm khác.

**Pattern áp dụng:** card sản phẩm có hook + trạng thái thật (Đang phát triển / Bản miễn phí / Open source) dẫn tới trang chi tiết; dải TikTok có video thật + số follower; một CTA thuê rõ ràng, liên hệ luôn dễ thấy; số liệu cụ thể thay vì badge mơ hồ; một vi tương tác đặc trưng; một khoảnh khắc "wow" ở hero, phần còn lại phục vụ nội dung.

### Các định hướng đã trình bày (xem `mockups/directions.html`)
- **A. Thuật toán sống**: nền giấy kẻ ô #F2EFE8, mực #16150F, cam tín hiệu #FF4F1A; Bricolage Grotesque + JetBrains Mono; mỗi section một mini-visualizer DSA (bubble sort, BFS, linked list, stack), chú thích kiểu code comment. **Đề xuất.**
- **B. Tạp chí**: kem #EFE6D8, mực, xanh rêu #1F4D3A, mù tạt #E2B33C; Fraunces italic + Be Vietnam Pro; mask reveal, marquee, con dấu xoay.
- **C. Sân chơi**: than #0E0E0C, chanh #E4FF3A, hồng #FF6B9A; Unbounded + Geist Mono; neo-brutalism, sticker kéo thả, terminal.

> Phản hồi người dùng (2026-12-11): cả 3 hướng 2D "không có gì đặc sắc"; muốn **3D / thứ gì nổi bật, càng sáng tạo càng tốt**.

### Vòng 2: prototype 3D (Three.js 0.187, xem `mockups/index.html`)
- **3D-A Hạt biến hình** (`3d-a-particles.html`): 8.000 hạt (mobile 4.000) ghép thành chữ, cuộn thì biến hình thành cây nhị phân → cửa sổ ứng dụng → điện thoại → phong bì; chuột đẩy hạt tản ra.
- **3D-B Thành phố sắp xếp** (`3d-b-sorting-city.html`): lưới nhà isometric, mỗi hàng là một mảng đang chạy bubble/insertion/selection/quick sort thật; tô cam phần tử đang so sánh; rê chuột tạo sóng; sắp xong thành con dốc rồi tự xáo trộn lại.
- **3D-C Góc làm việc** (`3d-c-desk.html`): căn phòng isometric dựng hoàn toàn bằng code; màn hình gõ code (kinh nghiệm), điện thoại cuộn feed TikTok, 3 hộp phần mềm trên kệ (sản phẩm), bảng trắng (dịch vụ), máy bay giấy (liên hệ); bấm vào → camera zoom + thẻ nội dung; dark mode = tắt đèn trần, bật đèn bàn.
- Ghi chú kỹ thuật: Three.js thêm ~150 KB gzip, chỉ tải trên trang chủ; cần ADR khi chốt; mobile/reduced-motion cần bản nhẹ hoặc ảnh tĩnh.

### Định hướng đã chọn (người dùng chọn 2026-12-11)
**3D-C "Góc làm việc" làm hero trang chủ + mê cung 3D chạy thuật toán tìm đường ở section TikTok** (ban đầu là 3D-B "Thành phố sắp xếp", đổi ngày 2026-12-12 theo yêu cầu người dùng).
- Lý do: C kể trọn câu chuyện engineer + creator + builder trong một khung hình (mỗi đồ vật = một section); B gắn trực tiếp với kênh dạy thuật toán.
- Nguyên tắc chống "chôn nội dung" (bài học Bruno Simon): dưới hero 3D luôn có bản cuộn 2D đầy đủ mọi section; có link "Bỏ qua phần 3D"; mobile dùng bản nhẹ; reduced-motion: cảnh đứng yên.
- Mỗi section một kiểu chuyển động riêng (không fade-up đồng loạt): Giới thiệu là **debugger** chạy từng dòng `me.ts` theo cuộn (sticky), Kinh nghiệm là **git graph** tự vẽ từ commit cũ lên mới, hộp phần mềm xoay theo chuột, Dịch vụ là **pipeline CI/CD** chạy từng job theo cấu hình khách chọn, TikTok là **mê cung** sinh bằng DFS rồi tìm đường, máy bay giấy bay khi gửi form.

## 1. Danh sách màn hình (đã xác nhận 2026-12-11)
| Màn hình | File mockup | Chức năng (Fxx) | Trạng thái mockup |
|---|---|---|---|
| M1 Trang chủ one-page: Hero 3D → Giới thiệu (debugger) → Kinh nghiệm (git graph) → Sản phẩm → Dịch vụ → TikTok → Liên hệ | `mockups/home.html` | F01-F06, F09-F11 | Người dùng duyệt 2026-12-12 |
| M2 Chi tiết sản phẩm | `mockups/project.html` | F03 | Đã duyệt 2026-12-12 |
| M3 404 | `mockups/404.html` | - | Đã duyệt 2026-12-12 |

Biến thể: dark/light, mobile/desktop, vi/en; form liên hệ: đang gửi / thành công / lỗi.

## 2. Design tokens
Nguồn: `mockups/styles.css` (CSS variables, light + `.dark`). Code thật (`src/styles/global.css` `@theme`) phải dùng cùng giá trị.

| Token | Light | Dark | Dùng cho / tương phản với nền |
|---|---|---|---|
| `--color-bg` | #EFE7D8 | #151417 | nền trang |
| `--color-surface` | #F8F3EA | #1F1D22 | card, form |
| `--color-ink` | #1D1B16 | #EEE7D9 | chữ chính, viền (14:1) |
| `--color-muted` | #625B4C | #A39B8B | chữ phụ (5.5:1 / 6.7:1) |
| `--color-accent` | #E2552F | #F06A43 | khối, trang trí, chữ ≥ 24px (light chỉ 3.07:1 → **không dùng cho chữ nhỏ**) |
| `--color-accent-text` | #B23C17 | #F58460 | chữ nhỏ màu nhấn (4.8:1 / 7.3:1) |
| `--color-olive` / `--color-blue` / `--color-mustard` | #5E6838 / #2F5D8A / #D9A93B | #A3B06B / #7FA6CF / #E3B54A | màu riêng từng sản phẩm, đèn |
| Font | Bricolage Grotesque (display), Be Vietnam Pro (body), JetBrains Mono (nhãn, code comment), Shantell Sans (chữ viết tay bảng trắng) | | tất cả có subset tiếng Việt (đã kiểm tra; Caveat **không** có nên đã loại) |
| Bo góc | 0 (góc vuông) | | |
| Viền / bóng | 1.5px mực; bóng cứng `4px 4px 0` mực, không blur | | |
| Spacing | bội số 4: 4/8/12/16/24/32/48/64/96/128 | | |
| Motion | ease-out `cubic-bezier(.2,.8,.2,1)`; 150/350/700ms | | |

## 3. Layout & điều hướng
- Header cố định: logo (tên) · nav anchor 6 section (ẩn dưới 860px) · VI/EN · nút "tắt đèn" (theme, dùng View Transition). Header có nền khi cuộn qua hero.
- Hero 100svh: canvas 3D toàn khung, chữ + CTA bên trái (desktop) / trên (mobile); bấm đồ vật → camera zoom + card nội dung có "Đọc thêm ↓" tới section.
- Section: padding dọc 128px, container 1160px, phân cách bằng đường kẻ mảnh. Breakpoint chính: 860px.

## 4. Component dùng lại
| Component | Mô tả | Xuất hiện ở |
|---|---|---|
| `LangHint` | Dải cuối màn hình trên trang vi khi trình duyệt không có tiếng Việt: "This page is also available in English →" + nút Dismiss (nhớ lựa chọn) | mọi trang vi |
| `Btn` (đặc / ghost) | Mono font, góc vuông, hover nhấc lên + bóng cứng + nền cam | khắp nơi |
| `Chip` (aria-pressed) | Nút nhỏ toggle: VI/EN, theme, chọn thuật toán | header, TikTok |
| `Eyebrow` | Nhãn mono "0X · Tên section" màu accent-text | đầu section |
| `DebuggerIntro` | Section sticky ~420vh: file `me.ts` 7 dòng, dòng đang chạy sáng lên theo tiến độ cuộn, bảng Variables (6 biến gần nhất; ẩn trên mobile), Toolbox = keycap kỹ năng "gõ" ở bước 6; câu giới thiệu lớn đổi theo bước; nút step over / lùi | Giới thiệu |
| `Keycap` | Kỹ năng dạng phím bấm (trong Toolbox) | Giới thiệu |
| `GitGraph` | Danh sách commit (button) + SVG 3 lane: main (mực), tiktok (cam), side-projects (xanh); đường vẽ từ dưới lên theo cuộn; bấm commit mở "diff" (+ học được, − đánh đổi) | Kinh nghiệm |
| `SoftwareBox` | Hộp phần mềm 3D CSS (mặt trước màu sản phẩm, in ảnh chụp đầu tiên, + gáy), xoay theo chuột | Sản phẩm |
| `ServicePipeline` | Trái: form cấu hình (4 loại dịch vụ dạng radio card + quy mô Nhỏ/Vừa/Lớn kèm gợi ý). Phải: khung workflow tối `deliver-<loại>.yml`: 5 job (trao-doi → bao-gia → build → demo → ban-giao) chuyển trạng thái chờ/đang chạy/✓, log in từng dòng, cuối hiện thời gian dự kiến, sản phẩm bàn giao, việc đã từng làm + nút "Gửi brief này" điền sẵn form liên hệ. Tự chạy lần đầu khi cuộn tới. Không hiện giá | Dịch vụ |
| `PhoneCard` | Facade bài TikTok 9:16 (2:3 khi có ảnh bìa `cover`), bấm mới tải player; bài ảnh mở trên TikTok | TikTok |
| `Segmented` | Radio dạng nhóm nút (Nhu cầu) | Form liên hệ |
| `RoomScene`, `MazePathfinder` | Island Three.js. Mê cung: lưới 21×21 (mobile 15×15), DFS sinh mê cung + mở thêm vài tường, chọn BFS/DFS/A* (mặc định A*), ô đang xét/đã xét/đường đi tô màu, bi lăn theo đường, bấm ô trống để đặt đích (cờ), rảnh 4 giây tự chọn đích ngẫu nhiên, hiện số ô đã xét + độ dài đường | Hero, TikTok |
| `BigSoftwareBox` | Hộp phần mềm CSS 3D 6 mặt, mặt trước in ảnh chụp đầu tiên, xoay chậm để lộ mặt sau (thông số) | M2 hero |
| `ProductDemo` | Khối demo riêng từng sản phẩm (tùy chọn, component riêng theo slug). Veil: tia quét che dữ liệu nhạy cảm | M2 |
| `FeatureList` / `SpecTable` / `Changelog` | Danh sách đánh số; bảng thông số "mặt sau hộp"; phiên bản (bản mới nhất viền cam) | M2 |
| `CustomCTA` | Khối mực đậm "Công ty bạn cần một bản riêng?" → liên hệ (nối sản phẩm với dịch vụ freelance) | M2 |
| `Disclaimer` | Ô viền đứt hiển thị trường `disclaimer` (vd. NomSub) | M2 |
| `BinarySearch404` | Mảng route thật của site, chạy binary search với đường dẫn sai → `return -1` | M3 |

## 5. Quyết định UX
- 3D không chiếm cuộn trang (không zoom bằng lăn chuột); kéo ngang chỉ xoay nhẹ ±0.5 rad. Esc đóng card.
- Canvas 3D chỉ render khi đang trong màn hình (IntersectionObserver).
- Form: lỗi hiện dưới ô, viền đổi màu; nút "Đang gửi…" bị khóa; thành công: máy bay giấy bay đi + thông báo; lỗi: gợi ý gửi email trực tiếp.
- Email có nút sao chép (hiện "đã sao chép ✓").
- Số liệu (follower, lượt xem) là dữ liệu mẫu, cập nhật tay trong JSON.

## 6. Lệch so với mockup khi code
| Màn hình | Khác biệt | Lý do | Ngày |
|---|---|---|---|

> 2026-12-12: người dùng thấy Giới thiệu (text + keycap) và Kinh nghiệm (linked list) chưa đặc sắc → đổi sang Debugger và Git graph.
> M2: màu riêng sản phẩm qua biến `--c` (lấy từ content `color`). Content collection `projects` cần thêm trường: `color`, `version`, `size`, `os`, `price`, `features[]`, `specs[]`, `releases[]`, `screenshots[]`, `demo?` (tên component). Cập nhật schema khi code F03.

> 2026-12-12 (sau khi chốt giai đoạn 4): người dùng yêu cầu làm lại Dịch vụ (quá đơn giản → pipeline cấu hình) và đổi thuật toán TikTok (sorting city → mê cung + A*). Mockup `home.html` đã cập nhật; thời gian dự kiến trong pipeline là số liệu tham khảo, người dùng cần xác nhận khi nhập nội dung (phần 12).


## Ghi chú triển khai
- Phần 05: các section tương tác (Debugger, Git graph) render sẵn trạng thái cuối trong HTML (không JS / reduced-motion vẫn đọc đủ), script chỉ bật chế độ cuộn. Git graph vẽ xong khi đỉnh đồ thị đi từ 90% → 25% viewport (khác mockup, để commit mới nhất được vẽ khi còn trên màn hình).
- Hero desktop (sửa sau deploy, 2026-12-12, người dùng báo lệch trái + nút chồng nhau ở màn 1920×790). Tiêu đề hero đổi "Chào" → "Xin chào"; `<title>` trang chủ = "{tên} · {chức danh}" (bỏ key `site.title`): căn phòng 3D được dịch theo pixel sao cho lề trái chữ, khoảng giữa chữ–phòng và lề phải phòng chia đều phần trống (biến CSS `--hero-side` trên section hero, tối thiểu 24px; người dùng yêu cầu lề hai bên đều nhau và khoảng giữa không quá xa). Chip phòng và thẻ thông tin cũng canh theo lề này, zoom tự thu nhỏ để vừa vùng bên phải chữ, khi mở thẻ thì vật thể nằm giữa vùng bên trái thẻ; cỡ tiêu đề hero giới hạn thêm theo chiều cao (`min(7vw, 10svh)`); hàng chip phòng chuyển xuống góc **dưới phải** trên desktop (mockup để dưới trái) để không chồng lên nút CTA ở màn thấp. Mobile giữ nguyên.
