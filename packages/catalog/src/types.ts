export type Category =
  | 'cpu'
  | 'motherboard'
  | 'ram'
  | 'gpu'
  | 'ssd1'
  | 'ssd2'
  | 'psu'
  | 'case'
  | 'watercooling'
  | 'aircooling'
  | 'fan1'
  | 'fan2'
  | 'fan3'
  | 'mouse'
  | 'mousepad'
  | 'keyboard'
  | 'headset'
  | 'monitor';

export type Tier = 'low' | 'mid' | 'high' | 'sultan' | 'sparepart';

export interface Component {
  id: string;
  category: Category;
  brand: string;
  model: string;
  price: number;
  tier: Tier;
  stock: number;
  specs: Record<string, string | number | string[]>;
}

export interface CategoryMeta {
  key: Category;
  label: string;
  short: string;
  group: 'inti' | 'penyimpanan' | 'pendingin' | 'casing' | 'periferal' | 'display';
  socketAware?: boolean;
}

export interface Preset {
  slug: string;
  name: string;
  tier: Exclude<Tier, 'sparepart'>;
  tagline: string;
  description: string;
  image: string;
  items: { category: Category; id: string }[];
}

export interface QuoteIssue {
  level: 'error' | 'warning';
  message: string;
}

export interface Quote {
  total: number;
  estimatedWatt: number;
  issues: QuoteIssue[];
  lines: { category: Category; item: Component; qty: number; subtotal: number }[];
}

export interface Feature {
  id: string;
  role: 'customer' | 'owner-staff';
  module: string;
  name: string;
  status: 'implemented' | 'partial' | 'planned';
  note?: string;
}
