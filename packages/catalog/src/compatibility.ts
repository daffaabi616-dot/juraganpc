import type { Component, Quote, QuoteIssue } from './types.ts';
import { CATEGORIES } from './categories.ts';

export function idr(value: number): string {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID');
}

export function wattEstimate(items: Component[]): number {
  let watt = 0;
  for (const item of items) {
    if (item.category === 'cpu') watt += Number(item.specs.tdp ?? 95);
    else if (item.category === 'gpu') watt += Number(item.specs.tdp ?? 200);
    else if (['motherboard', 'ram', 'ssd1', 'ssd2', 'watercooling', 'aircooling', 'fan1', 'fan2', 'fan3'].includes(item.category)) watt += 12;
  }
  return Math.ceil(watt * 1.3 / 50) * 50;
}

export function quote(items: Component[], qty: Record<string, number> = {}): Quote {
  const issues: QuoteIssue[] = [];
  const byCat = new Map<string, Component>();
  for (const item of items) byCat.set(item.category, item);
  const cpu = byCat.get('cpu');
  const mobo = byCat.get('motherboard');
  const ram = byCat.get('ram');
  const gpu = byCat.get('gpu');
  const psu = byCat.get('psu');
  const pcCase = byCat.get('case');
  const cooler = byCat.get('aircooling') ?? byCat.get('watercooling');

  if (cpu && cpu.brand !== 'AMD' && cpu.brand !== 'Intel') {
    issues.push({ level: 'error', message: 'CPU hanya tersedia dari AMD atau Intel.' });
  }
  if (gpu && gpu.brand !== 'NVIDIA' && gpu.brand !== 'AMD') {
    issues.push({ level: 'error', message: 'VGA hanya tersedia dari NVIDIA atau AMD.' });
  }
  if (cpu && mobo && cpu.specs.socket !== mobo.specs.socket) {
    issues.push({
      level: 'error',
      message: `Socket tidak cocok: ${cpu.model} memakai ${cpu.specs.socket}, motherboard memakai ${mobo.specs.socket}.`,
    });
  }
  if (mobo && ram && mobo.specs.ramType !== ram.specs.ramType) {
    issues.push({
      level: 'error',
      message: `RAM tidak cocok: motherboard butuh ${mobo.specs.ramType}, RAM yang dipilih ${ram.specs.ramType}.`,
    });
  }
  if (mobo && pcCase) {
    const caseMax = String(pcCase.specs.formFactor);
    const board = String(mobo.specs.formFactor);
    if (board === 'ATX' && caseMax !== 'ATX') {
      issues.push({ level: 'error', message: 'Motherboard ATX tidak muat di casing mATX.' });
    }
  }
  if (cpu && cooler) {
    const sockets = (cooler.specs.sockets as string[]) ?? [];
    if (!sockets.includes(String(cpu.specs.socket))) {
      issues.push({ level: 'error', message: `Cooler tidak mendukung socket ${cpu.specs.socket}.` });
    }
  }
  const estimatedWatt = wattEstimate(items);
  if (psu) {
    const psuWatt = Number(psu.specs.wattage);
    if (psuWatt < estimatedWatt) {
      issues.push({
        level: 'warning',
        message: `PSU ${psuWatt}W lebih kecil dari kebutuhan aman ${estimatedWatt}W.`,
      });
    } else if (psuWatt > estimatedWatt * 2.2) {
      issues.push({ level: 'warning', message: `PSU ${psuWatt}W jauh lebih besar dari kebutuhan ${estimatedWatt}W.` });
    }
  }
  if (!psu) issues.push({ level: 'warning', message: 'PSU belum dipilih. Rakit belum bisa dihidupkan.' });
  if (!mobo && cpu) issues.push({ level: 'warning', message: 'Pilih motherboard yang cocok dengan socket CPU.' });
  if (!ram && mobo) issues.push({ level: 'warning', message: 'Pilih RAM sesuai tipe memori motherboard.' });
  if (!cooler && cpu && Number(cpu.specs.tdp) > 65) {
    issues.push({ level: 'warning', message: 'CPU di atas 65W sebaiknya memakai cooler tambahan.' });
  }

  const lines = items.map((item) => {
    const n = qty[item.id] ?? 1;
    return { category: item.category, item, qty: n, subtotal: item.price * n };
  });
  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  return { total, estimatedWatt, issues, lines };
}

export function compatibleWith(category: string, candidate: Component, selected: Component[]): boolean {
  const byCat = new Map(selected.map((s) => [s.category, s]));
  const cpu = byCat.get('cpu');
  const mobo = byCat.get('motherboard');
  if (category === 'motherboard' && cpu) return candidate.specs.socket === cpu.specs.socket;
  if (category === 'ram' && mobo) return candidate.specs.ramType === mobo.specs.ramType;
  if (category === 'aircooling' || category === 'watercooling') {
    if (!cpu) return true;
    return ((candidate.specs.sockets as string[]) ?? []).includes(String(cpu.specs.socket));
  }
  return true;
}

export function categoryName(key: string): string {
  return CATEGORIES.find((c) => c.key === key)?.label ?? key;
}
