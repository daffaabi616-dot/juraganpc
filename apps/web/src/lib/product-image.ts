/**
 * Foto kategori komponen asli (bukan hasil AI).
 * Sumber dan lisensi: apps/web/public/img/products/IMAGE-CREDITS.md
 * Ganti `<kategori>.jpg` dengan foto resmi toko untuk tampilan per produk.
 */
const FILES: Record<string, string> = {
  cpu: 'cpu',
  motherboard: 'motherboard',
  ram: 'ram',
  gpu: 'gpu',
  ssd1: 'ssd',
  ssd2: 'ssd',
  psu: 'psu',
  case: 'case',
  watercooling: 'watercooling',
  aircooling: 'aircooling',
  fan1: 'fan',
  fan2: 'fan',
  fan3: 'fan',
  mouse: 'mouse',
  mousepad: 'mousepad',
  keyboard: 'keyboard',
  headset: 'headset',
  monitor: 'monitor',
};

export function productImage(category: string, override?: string): string {
  if (override) return override;
  return `/img/products/${FILES[category] ?? 'pc'}.jpg`;
}
