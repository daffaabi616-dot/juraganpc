'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Boxes, KeyRound, Layers, LayoutDashboard, ReceiptText, ScanBarcode, ShoppingBasket, Users } from 'lucide-react';

const items = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/pos', label: 'POS Kasir', icon: ScanBarcode },
  { href: '/admin/pesanan', label: 'Pesanan', icon: ReceiptText },
  { href: '/admin/inventaris', label: 'Inventaris', icon: Boxes },
  { href: '/admin/preset', label: 'Preset', icon: Layers },
  { href: '/admin/pembelian', label: 'Pembelian', icon: ShoppingBasket },
  { href: '/admin/pelanggan', label: 'Pelanggan', icon: Users },
  { href: '/admin/laporan', label: 'Laporan', icon: BarChart3 },
  { href: '/admin/keamanan', label: 'Keamanan', icon: KeyRound },
];

export function AdminNav({ role = 'owner' }: { role?: 'staff' | 'owner' }) {
  const pathname = usePathname();
  const allowed =
    role === 'owner'
      ? items
      : items.filter((i) => ['/admin', '/admin/pos', '/admin/pesanan', '/admin/inventaris', '/admin/pelanggan'].includes(i.href));
  return (
    <nav className="flex gap-1 overflow-x-auto" aria-label="Navigasi panel">
      {allowed.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold transition ${
              active ? 'bg-sky-500/15 text-sky-300' : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <item.icon size={16} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
