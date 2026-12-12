export type Lang = 'id' | 'en';

export const LANG_COOKIE = 'jp_lang';

export const TEXT = {
  id: {
    nav: { home: 'Beranda', catalog: 'Katalog', build: 'Rakit PC', info: 'Informasi' },
    search: 'Cari komponen...',
    login: 'Masuk',
    account: 'Akun Saya',
    menu: 'Navigasi utama',
    footerBlurb:
      'Toko komputer dan perakit PC di Indonesia. Simulasikan rakitan impian Anda dengan harga 2026, komponen asli, dan cek kompatibilitas otomatis.',
    shop: 'Toko',
    help: 'Bantuan',
    catalogLink: 'Katalog komponen',
    buildLink: 'Simulasi rakit',
    presetLink: 'Rekomendasi preset',
    wishlist: 'Wishlist',
    whatsapp: 'WhatsApp toko',
    loginLink: 'Masuk akun',
    copyright: '© 2026 JuraganPC. Harga katalog adalah data demo pasar Indonesia 2026.',
    warranty: 'Garansi resmi',
    shipping: 'Kirim nasional',
    payment: 'Tunai & Midtrans',
  },
  en: {
    nav: { home: 'Home', catalog: 'Catalog', build: 'Build PC', info: 'Guides' },
    search: 'Search parts...',
    login: 'Sign in',
    account: 'My account',
    menu: 'Main navigation',
    footerBlurb:
      'Computer store and PC builder in Indonesia. Plan your dream build with 2026 prices, genuine parts, and automatic compatibility checks.',
    shop: 'Shop',
    help: 'Help',
    catalogLink: 'Parts catalog',
    buildLink: 'Build simulator',
    presetLink: 'Preset picks',
    wishlist: 'Wishlist',
    whatsapp: 'Store WhatsApp',
    loginLink: 'Sign in',
    copyright: '© 2026 JuraganPC. Catalog prices are demo data for the Indonesian market in 2026.',
    warranty: 'Official warranty',
    shipping: 'Nationwide shipping',
    payment: 'Cash & Midtrans',
  },
} as const;