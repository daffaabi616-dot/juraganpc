export function idr(value: number): string {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID');
}

export function shortIdr(value: number): string {
  if (value >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toFixed(1)} M`;
  if (value >= 1_000_000) return `Rp ${(value / 1_000_000).toFixed(1)} jt`;
  if (value >= 1_000) return `Rp ${(value / 1_000).toFixed(0)} rb`;
  return idr(value);
}

export function dateId(value: string): string {
  return new Date(value).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function dateTimeId(value: string): string {
  return new Date(value).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS = ['menunggu', 'dibayar', 'diproses', 'dikirim', 'selesai', 'retur', 'batal', 'direfund'] as const;

export function statusStyle(status: string): string {
  switch (status) {
    case 'menunggu':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'dibayar':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'diproses':
      return 'bg-violet-500/15 text-violet-300 border-violet-500/30';
    case 'dikirim':
      return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
    case 'selesai':
      return 'bg-lime-500/15 text-lime-300 border-lime-500/30';
    case 'batal':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'direfund':
      return 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30';
    case 'retur':
      return 'bg-orange-500/15 text-orange-300 border-orange-500/30';
    default:
      return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  }
}

export function statusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function tierLabel(tier: string): string {
  return (
    {
      low: 'Low End',
      mid: 'Mid End',
      high: 'High End',
      sultan: 'Sultan',
      sparepart: 'Sparepart',
    }[tier] ?? tier
  );
}
