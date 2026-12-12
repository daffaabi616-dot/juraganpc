import type { Category, Component, Preset } from './types.ts';
import { COMPONENTS } from './data.ts';

type Pick = [Category, string];

const PRESET_PICKS: { meta: Omit<Preset, 'items'>; picks: Pick[] }[] = [
  {
    meta: {
      slug: 'low-end',
      name: 'Low End Starter',
      tier: 'low',
      tagline: 'Masuk dunia gaming 1080p tanpa boros',
      description:
        'Rakitan hemat untuk esports dan kerja ringan. Semua komponen saling cocok dan sudah dicek kebutuhan daya.',
      image: '/img/tier-low.jpg',
    },
    picks: [
      ['cpu', 'Ryzen 5 5600'],
      ['motherboard', 'B550M DS3H'],
      ['ram', 'Fury Beast 16GB DDR4'],
      ['gpu', 'Radeon RX 7600'],
      ['ssd1', 'NV3 1TB'],
      ['psu', 'MWE 650 V2'],
      ['case', 'Air 903 Max'],
      ['aircooling', 'Hyper 212'],
    ],
  },
  {
    meta: {
      slug: 'mid-end',
      name: 'Mid End Sweet Spot',
      tier: 'mid',
      tagline: '1080p tinggi dan 1440p nyaman',
      description:
        'Pilihan paling seimbang di 2026. Platform AM5, DDR5, dan VGA 16GB untuk game modern serta editing.',
      image: '/img/tier-mid.jpg',
    },
    picks: [
      ['cpu', 'Ryzen 5 7600'],
      ['motherboard', 'B650M Gaming Plus'],
      ['ram', 'Vengeance 32GB DDR5'],
      ['gpu', 'RTX 5060 Ti 16GB'],
      ['ssd1', 'SN850X 1TB'],
      ['psu', 'RM850e'],
      ['case', 'H6 Flow'],
      ['aircooling', 'Peerless Assassin 120 SE'],
    ],
  },
  {
    meta: {
      slug: 'high-end',
      name: 'High End Performance',
      tier: 'high',
      tagline: '1440p kompetitif dan 4K siap',
      description:
        'Ryzen 7 9800X3D dan RTX 5070 Ti. Untuk streamer, kreator, dan gamer yang tidak mau kompromi.',
      image: '/img/tier-high.jpg',
    },
    picks: [
      ['cpu', 'Ryzen 7 9800X3D'],
      ['motherboard', 'TUF Gaming B850M-Plus'],
      ['ram', 'Trident Z5 Neo 32GB'],
      ['gpu', 'RTX 5070 Ti 16GB'],
      ['ssd1', '990 Pro 2TB'],
      ['psu', 'Focus GX-850'],
      ['case', 'O11 Dynamic EVO'],
      ['watercooling', 'Liquid Freezer III 360'],
    ],
  },
  {
    meta: {
      slug: 'sultan',
      name: 'Sultan Ultimate',
      tier: 'sultan',
      tagline: 'Tanpa batas, semua terbaik',
      description:
        'RTX 5090, Ryzen 9 9950X3D, DDR5 64GB, dan storage 4TB. Dirancang untuk 4K 240Hz dan render berat.',
      image: '/img/tier-sultan.jpg',
    },
    picks: [
      ['cpu', 'Ryzen 9 9950X3D'],
      ['motherboard', 'MPG X870E Carbon'],
      ['ram', 'Trident Z5 RGB 64GB'],
      ['gpu', 'RTX 5090'],
      ['ssd1', '990 Pro 4TB'],
      ['psu', 'HX1200i'],
      ['case', 'O11D EVO XL'],
      ['watercooling', 'iCUE H150i'],
    ],
  },
];

function resolve(category: Category, model: string): Component {
  const found = COMPONENTS.find(
    (c) => c.category === category && c.model.toLowerCase().includes(model.toLowerCase()),
  );
  if (!found) throw new Error(`Preset component not found: ${category} / ${model}`);
  return found;
}

export const PRESETS: Preset[] = PRESET_PICKS.map(({ meta, picks }) => ({
  ...meta,
  items: picks.map(([category, model]) => ({ category, id: resolve(category, model).id })),
}));

export function presetItems(preset: Preset): Component[] {
  return preset.items
    .map((it) => COMPONENTS.find((c) => c.id === it.id))
    .filter((c): c is Component => Boolean(c));
}
