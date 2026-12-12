'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';

export function AdminNotifier() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setInterval> | null = null;
    let source: EventSource | null = null;

    async function load() {
      try {
        const res = await fetch('/svc/orders', { cache: 'no-store' });
        if (!res.ok) return;
        const rows = (await res.json()) as { status: string; archived?: boolean }[];
        if (alive) setCount(rows.filter((o) => o.status === 'menunggu' && !o.archived).length);
      } catch {
        // abaikan
      }
    }

    function startPolling() {
      if (timer) return;
      void load();
      timer = setInterval(load, 20_000);
    }

    function stopPolling() {
      if (!timer) return;
      clearInterval(timer);
      timer = null;
    }

    // Polling langsung jalan sebagai cadangan; berhenti setelah stream mengirim angka.
    startPolling();
    try {
      source = new EventSource('/svc/notifications/stream');
      source.addEventListener('pending', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { count?: number };
          if (!alive || typeof data.count !== 'number') return;
          setCount(data.count);
          stopPolling();
        } catch {
          // abaikan data rusak
        }
      });
      source.onerror = () => {
        source?.close();
        source = null;
        if (alive) startPolling();
      };
    } catch {
      startPolling();
    }

    return () => {
      alive = false;
      stopPolling();
      source?.close();
    };
  }, []);

  return (
    <Link
      href="/admin/pesanan?status=menunggu"
      className="relative grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 hover:border-sky-500/40 hover:text-sky-300"
      aria-label={`${count} pesanan menunggu`}
    >
      <Bell size={16} />
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-orange-500 px-1 text-[9px] font-black text-[#190c01]">
          {count}
        </span>
      ) : null}
    </Link>
  );
}