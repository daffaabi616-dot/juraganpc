import type { Category, Component } from './types.ts';
import { CATEGORIES } from './categories.ts';
import { COMPONENTS } from './data.ts';

export function brandsFor(category: Category, components: Component[] = COMPONENTS): string[] {
  return [...new Set(components.filter((c) => c.category === category).map((c) => c.brand))].sort();
}

export const ALL_BRANDS = [...new Set(COMPONENTS.map((c) => c.brand))].sort();
export const BRANDS = ALL_BRANDS;

export const BRAND_LIMITS = CATEGORIES.map((cat) => ({
  category: cat.key,
  label: cat.label,
  brands: brandsFor(cat.key),
  count: brandsFor(cat.key).length,
}));

export const MAX_BRANDS_PER_CATEGORY = 20;

export function brandCountOk(category: Category): boolean {
  return brandsFor(category).length <= MAX_BRANDS_PER_CATEGORY;
}
