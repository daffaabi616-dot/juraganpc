import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Bell, Box, Package, Receipt, UserRound } from 'lucide-react';
import { getSession, serverApi } from '@/lib/api';
import { dateTimeId, idr, statusLabel, statusStyle } from '@/lib/format';
import { LogoutButton } from '@/components/logout-button';
import { BuildActions } from '@/components/build-actions';
import { ChangePasswordForm } from '@/components/change-password-form';

export const metadata: Metadata = { title: 'Akun Saya — JuraganPC' };

interface Build {
  id: string;
  name: string;
  total: number;
  itemIds: string[];
  createdAt: string;
}

interface Order {
  id: string;
  code: string;
  total: number;
  status: string;
  method: string;
  channel: string;
  createdAt: string;
  courier?: string;
  tracking?: string;
  note?: string;
  items: { id: string; name: string; price: number; qty: number }[];
  statusHistory?: { status: string; at: string; by?: string; note?: string }[];
}

export default async function AkunPage() {
  const user = await getSession();
  if (!user) redirect('/login?next=/akun');
  if (user.role !== 'customer') redirect('/admin');
  const [builds, orders] = await Promise.all([
    serverApi<Build[]>('/builds'),
    serverApi<Order[]>('/orders'),
  ]);
  const totalSpent = (orders ?? [])
    .filter((o) => o.status !== 'batal')
    .reduce((sum, o) => sum + o.total, 0);
  const notices = (orders ?? [])
    .flatMap((order) =>
      order.statusHistory?.length
        ? order.statusHistory.map((event) => ({ code: order.code, id: order.id, status: event.status, at: event.at }))
        : [{ code: order.code, id: order.id, status: order.status, at: order.createdAt }],
    )
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  return (
    <div className="container-x py-10">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 text-xl font-black text-[#190c01]">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="chip">Customer</div>
            <h1 className="mt-1 text-2xl font-black tracking-tight">{user.name}</h1>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LogoutButton />
        </div>
      </div>

      <div className="mb-7 grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Rakitan tersimpan', value: String(builds?.length ?? 0), icon: Box },
          { label: 'Pesanan', value: String(orders?.length ?? 0), icon: Package },
          { label: 'Total belanja', value: idr(totalSpent), icon: Receipt },
        ].map((stat) => (
          <div key={stat.label} className="panel flex items-center gap-4 p-5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-orange-500/10 text-orange-400">
              <stat.icon size={19} />
            </span>
            <div>
              <div className="text-[10px] uppercase tracking-widest text-slate-500">{stat.label}</div>
              <div className="text-lg font-black">{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      <section className="panel mb-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-black"><Bell size={16} className="text-orange-400" /> Notifikasi</h2>
          <span className="text-[10px] text-slate-500">{notices.length} terbaru</span>
        </div>
        <div className="divide-y divide-white/5">
          {notices.map((notice, index) => (
            <div key={`${notice.id}-${index}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-[11px] hover:bg-white/[0.02]">
              <div>
                <span className="font-bold text-slate-200">{notice.code}</span>
                <span className={`ml-2 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${statusStyle(notice.status)}`}>
                  {statusLabel(notice.status)}
                </span>
              </div>
              <span className="text-[10px] text-slate-500">{dateTimeId(notice.at)}</span>
            </div>
          ))}
          {!notices.length ? <div className="px-5 py-8 text-center text-xs text-slate-500">Belum ada notifikasi pesanan.</div> : null}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black"><Box size={16} className="text-orange-400" /> Rakitan tersimpan</h2>
            <Link href="/rakit" className="text-[11px] font-bold text-orange-400">Rakit baru</Link>
          </div>
          <div className="divide-y divide-white/5">
            {(builds ?? []).map((build) => (
              <div key={build.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{build.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {build.itemIds.length} komponen · {dateTimeId(build.createdAt)}
                  </div>
                  <BuildActions buildId={build.id} name={build.name} />
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-black text-orange-400">{idr(build.total)}</div>
                  <Link href="/rakit" className="text-[10px] text-slate-500 hover:text-white">Buka simulator</Link>
                </div>
              </div>
            ))}
            {!builds?.length ? (
              <div className="px-5 py-12 text-center text-xs text-slate-500">
                Belum ada rakitan tersimpan. Simpan dari halaman simulator.
              </div>
            ) : null}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black"><Receipt size={16} className="text-orange-400" /> Riwayat pesanan</h2>
            <span className="text-[11px] text-slate-500">{orders?.length ?? 0} pesanan</span>
          </div>
          <div className="divide-y divide-white/5">
            {(orders ?? []).map((order) => (
              <details key={order.id} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{order.code}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${statusStyle(order.status)}`}>
                        {statusLabel(order.status)}
                      </span>
                      <a
                        href={`/svc/orders/${order.code}/invoice`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] font-bold text-slate-400 underline decoration-dotted hover:text-orange-300"
                      >
                        Invoice PDF
                      </a>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {dateTimeId(order.createdAt)} · {order.method === 'cash' ? 'Tunai' : 'Midtrans'} · {order.items.length} item
                    </div>
                  </div>
                  <div className="shrink-0 text-sm font-black text-orange-400">{idr(order.total)}</div>
                </summary>
                <div className="mt-3 grid gap-3 rounded-lg bg-black/20 p-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-[11px] text-slate-400">
                        <span>{item.name} × {item.qty}</span>
                        <span>{idr(item.price * item.qty)}</span>
                      </div>
                    ))}
                    {order.courier || order.tracking ? (
                      <div className="border-t border-white/10 pt-2 text-[11px] text-sky-200">
                        Kurir: {order.courier ?? '—'} · Resi: {order.tracking ?? '—'}
                      </div>
                    ) : null}
                  </div>
                  <div className="space-y-1.5 border-t border-white/10 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                    <div className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Riwayat status</div>
                    {(order.statusHistory ?? []).map((event, index) => (
                      <div key={`${event.status}-${index}`} className="text-[10px] leading-snug text-slate-400">
                        <span className="font-bold text-slate-200">{statusLabel(event.status)}</span>
                        <span> · {dateTimeId(event.at)}</span>
                        {event.note ? <div className="text-slate-500">{event.note}</div> : null}
                      </div>
                    ))}
                    {!order.statusHistory?.length ? <div className="text-[10px] text-slate-500">Belum ada riwayat.</div> : null}
                  </div>
                </div>
              </details>
            ))}
            {!orders?.length ? (
              <div className="px-5 py-12 text-center text-xs text-slate-500">
                Belum ada pesanan. <Link href="/rakit" className="text-orange-400">Mulai rakit</Link>.
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="flex items-center gap-3 text-sm">
            <UserRound size={18} className="text-orange-400" />
            <div>
              <div className="font-bold">Data akun</div>
              <div className="text-[11px] text-slate-500">
                Masuk lewat {user.email.includes('demo.juraganpc.id') ? 'akun demo' : 'email / Google'} · peran {user.role}
              </div>
            </div>
          </div>
          <div className="mt-4 border-t border-white/10 pt-4">
            <div className="mb-3 text-xs font-black">Ubah kata sandi</div>
            <ChangePasswordForm />
          </div>
        </div>
        <div className="panel p-5">
          <div className="text-sm font-black">Alamat & pengiriman</div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            Alamat pengiriman diisi saat checkout. Riwayat kurir dan resi tampil di detail setiap pesanan.
          </p>
        </div>
      </section>
    </div>
  );
}
