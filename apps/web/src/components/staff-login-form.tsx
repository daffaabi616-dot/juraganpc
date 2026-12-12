'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ShieldCheck, Wrench } from 'lucide-react';

export function StaffLoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function demo(role: 'staff' | 'owner') {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Login demo gagal.');
      router.push(next || '/admin');
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Login gagal.');
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="panel p-6">
        {message ? (
          <div className="mb-4 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-200">
            {message}
          </div>
        ) : null}
        <p className="mb-4 text-xs leading-relaxed text-slate-400">
          Masuk sebagai staff atau owner dengan akun demo.
        </p>
        <div className="space-y-2.5">
          <button
            disabled={busy}
            onClick={() => demo('staff')}
            className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-sky-500/40 hover:bg-sky-500/5 disabled:opacity-50"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-500/10 text-sky-400">
              <Wrench size={17} />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-bold">Staff</span>
              <span className="block text-[11px] text-slate-500">POS kasir, pesanan, stok</span>
            </span>
            <ArrowRight size={14} className="text-slate-500" />
          </button>
          <button
            disabled={busy}
            onClick={() => demo('owner')}
            className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-sky-500/40 hover:bg-sky-500/5 disabled:opacity-50"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-500/10 text-sky-400">
              <ShieldCheck size={17} />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-bold">Owner</span>
              <span className="block text-[11px] text-slate-500">Semua menu dan laporan</span>
            </span>
            <ArrowRight size={14} className="text-slate-500" />
          </button>
        </div>
      </div>
      <p className="mt-4 text-center text-[10px] text-slate-500">
        Halaman ini hanya untuk staff dan owner.
      </p>
    </div>
  );
}