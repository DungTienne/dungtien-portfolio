export const LANGS = ['vi', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'vi';

const vi = {
  'site.title': 'Portfolio',
  'site.description': 'Portfolio của một Software Engineer, TikTok creator và freelancer.',
  'a11y.skipToContent': 'Bỏ qua tới nội dung',
  'nav.label': 'Điều hướng chính',
  'nav.about': 'Giới thiệu',
  'nav.experience': 'Kinh nghiệm',
  'nav.products': 'Sản phẩm',
  'nav.services': 'Dịch vụ',
  'nav.tiktok': 'TikTok',
  'nav.contact': 'Liên hệ',
  'nav.home': 'Về đầu trang',
  'lang.vi': 'Tiếng Việt',
  'lang.en': 'English',
  'lang.switchLabel': 'Ngôn ngữ',
  'theme.toggleLabel': 'Đổi giao diện sáng/tối',
  'theme.toDark': '☾ tắt đèn',
  'theme.toLight': '☀ bật đèn',
  // The hint is only shown on the vi page to visitors without Vietnamese, so it is written in English.
  'langHint.label': 'Language suggestion',
  'langHint.link': 'This page is also available in English →',
  'langHint.dismiss': 'Dismiss',
  'footer.copyright': '© {year} {name} · {host}',
  'footer.builtWith': '// làm bằng Astro + Three.js, host trên Cloudflare',
  'demo.eyebrow': '// design system',
  'demo.title': 'Nền tảng giao diện đã sẵn sàng',
  'demo.lead': 'Trang tạm để soát màu, font tiếng Việt, nút bấm và bố cục. Sẽ được thay ở phần 05.',
  'demo.primary': 'Thuê mình →',
  'demo.secondary': 'Xem sản phẩm',
} as const;

export type UiKey = keyof typeof vi;

// `Record<UiKey, string>` makes a missing or extra key in `en` a TypeScript error.
const en: Record<UiKey, string> = {
  'site.title': 'Portfolio',
  'site.description': 'Portfolio of a Software Engineer, TikTok creator and freelancer.',
  'a11y.skipToContent': 'Skip to content',
  'nav.label': 'Main navigation',
  'nav.about': 'About',
  'nav.experience': 'Experience',
  'nav.products': 'Products',
  'nav.services': 'Services',
  'nav.tiktok': 'TikTok',
  'nav.contact': 'Contact',
  'nav.home': 'Back to top',
  'lang.vi': 'Tiếng Việt',
  'lang.en': 'English',
  'lang.switchLabel': 'Language',
  'theme.toggleLabel': 'Toggle light/dark theme',
  'theme.toDark': '☾ lights off',
  'theme.toLight': '☀ lights on',
  'langHint.label': 'Language suggestion',
  'langHint.link': 'This page is also available in English →',
  'langHint.dismiss': 'Dismiss',
  'footer.copyright': '© {year} {name} · {host}',
  'footer.builtWith': '// built with Astro + Three.js, hosted on Cloudflare',
  'demo.eyebrow': '// design system',
  'demo.title': 'The interface foundation is ready',
  'demo.lead':
    'A temporary page to check colors, Vietnamese fonts, buttons and layout. Replaced in part 05.',
  'demo.primary': 'Hire me →',
  'demo.secondary': 'See products',
};

export const ui: Record<Lang, Record<UiKey, string>> = { vi, en };
