import type { CategoryMeta } from './types.ts';

export const CATEGORIES: CategoryMeta[] = [
  { key: 'cpu', label: 'Prosesor (CPU)', short: 'CPU', group: 'inti' },
  { key: 'motherboard', label: 'Motherboard', short: 'Motherboard', group: 'inti', socketAware: true },
  { key: 'ram', label: 'Memori RAM', short: 'RAM', group: 'inti' },
  { key: 'gpu', label: 'Kartu Grafis (VGA)', short: 'VGA', group: 'inti' },
  { key: 'ssd1', label: 'SSD Utama', short: 'SSD 1', group: 'penyimpanan' },
  { key: 'ssd2', label: 'SSD Kedua (opsional)', short: 'SSD 2', group: 'penyimpanan' },
  { key: 'psu', label: 'Power Supply (PSU)', short: 'PSU', group: 'inti' },
  { key: 'case', label: 'Casing', short: 'Casing', group: 'casing' },
  { key: 'watercooling', label: 'Watercooling / AIO', short: 'AIO', group: 'pendingin' },
  { key: 'aircooling', label: 'Air Cooling', short: 'Air Cooler', group: 'pendingin' },
  { key: 'fan1', label: 'Cooler Fan 1', short: 'Fan 1', group: 'pendingin' },
  { key: 'fan2', label: 'Cooler Fan 2', short: 'Fan 2', group: 'pendingin' },
  { key: 'fan3', label: 'Cooler Fan 3', short: 'Fan 3', group: 'pendingin' },
  { key: 'mouse', label: 'Mouse', short: 'Mouse', group: 'periferal' },
  { key: 'mousepad', label: 'Mousepad', short: 'Mousepad', group: 'periferal' },
  { key: 'keyboard', label: 'Keyboard', short: 'Keyboard', group: 'periferal' },
  { key: 'headset', label: 'Headset', short: 'Headset', group: 'periferal' },
  { key: 'monitor', label: 'Monitor', short: 'Monitor', group: 'display' },
];

export const CORE_CATEGORIES: CategoryMeta['key'][] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'ssd1',
  'psu',
  'case',
  'aircooling',
];

export function categoryLabel(key: string): string {
  return CATEGORIES.find((c) => c.key === key)?.label ?? key;
}
