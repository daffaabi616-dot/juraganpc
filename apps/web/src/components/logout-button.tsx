'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch('/svc/auth/logout', { method: 'POST' });
        router.push('/');
        router.refresh();
      }}
      className={`inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-rose-300 ${compact ? '' : 'btn btn-ghost !py-2'}`}
    >
      <LogOut size={14} /> Keluar
    </button>
  );
}
