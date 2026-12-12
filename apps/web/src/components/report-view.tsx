import Link from 'next/link';
import { CheckCircle2, CircleDashed, Clock3, RefreshCw } from 'lucide-react';
import report from '@/data/report.json';

type Status = 'implemented' | 'partial' | 'planned';

const statusMeta: Record<Status, { label: string; className: string }> = {
  implemented: { label: 'Selesai', className: 'text-lime-300 bg-lime-500/10 border-lime-500/25' },
  partial: { label: 'Sebagian', className: 'text-amber-300 bg-amber-500/10 border-amber-500/25' },
  planned: { label: 'Rencana', className: 'text-slate-400 bg-white/5 border-white/10' },
};

function Bar({ value, total }: { value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-300" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ReportView() {
  const { summary } = report;
  const overall = Math.round((summary.implemented / summary.total) * 1000) / 10;
  const roles = [
    { key: 'customer' as const, title: 'Customer', modules: report.customerModules, total: summary.customer },
    { key: 'owner-staff' as const, title: 'Owner & Staff', modules: report.staffModules, total: summary.staff },
  ];

  return (
    <div className="space-y-6">
      <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-500/15 text-orange-400">
            <RefreshCw size={18} />
          </span>
          <div>
            <div className="text-sm font-black">Laporan otomatis</div>
            <div className="text-[11px] text-slate-500">
              Diperbarui {report.generatedAtLabel} · dibuat ulang saat dev/build dan saat sumber berubah
            </div>
          </div>
        </div>
        <span className="chip chip-brand">{overall}% selesai</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total fitur', value: summary.total, note: `${summary.customer} customer · ${summary.staff} owner/staff` },
          { label: 'Selesai', value: summary.implemented, note: `${overall}% dari total` },
          { label: 'Sebagian', value: summary.partial, note: 'butuh kunci atau lanjutan' },
          { label: 'Belum', value: summary.planned, note: 'ada di rencana' },
        ].map((card) => (
          <div key={card.label} className="panel p-4">
            <div className="text-[10px] uppercase tracking-widest text-slate-500">{card.label}</div>
            <div className="mt-1 text-2xl font-black">{card.value}</div>
            <div className="mt-1 text-[10px] text-slate-500">{card.note}</div>
          </div>
        ))}
      </div>

      <div className="panel p-5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold">Progres keseluruhan</span>
          <span className="text-slate-400">{summary.implemented} / {summary.total}</span>
        </div>
        <div className="mt-3"><Bar value={summary.implemented} total={summary.total} /></div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-[10px]">
          <div className="flex items-center gap-1.5 text-lime-300"><CheckCircle2 size={12} /> {summary.implemented} selesai</div>
          <div className="flex items-center gap-1.5 text-amber-300"><Clock3 size={12} /> {summary.partial} sebagian</div>
          <div className="flex items-center gap-1.5 text-slate-400"><CircleDashed size={12} /> {summary.planned} rencana</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {roles.map((role) => {
          const done = role.modules.reduce((s, m) => s + m.implemented, 0);
          return (
            <div key={role.key} className="panel p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black">{role.title}</h2>
                <span className="text-[10px] text-slate-500">{done}/{role.total} selesai</span>
              </div>
              <div className="mt-4 space-y-3">
                {role.modules.map((module) => (
                  <div key={module.module}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-300">{module.module}</span>
                      <span className="text-slate-500">{module.implemented}/{module.total}</span>
                    </div>
                    <Bar value={module.implemented} total={module.total} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel p-5">
        <h2 className="text-sm font-black">Katalog dan preset</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Komponen', value: report.catalog.components },
            { label: 'Merek', value: report.catalog.brands },
            { label: 'Kategori', value: report.catalog.categories },
            { label: 'Preset', value: report.catalog.presets.length },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
              <div className="text-[10px] uppercase tracking-widest text-slate-500">{item.label}</div>
              <div className="text-lg font-black text-orange-400">{item.value}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {report.catalog.presets.map((preset) => (
            <Link key={preset.slug} href={`/rakit?preset=${preset.slug}`} className="chip hover:border-orange-500/40">
              {preset.name} · {preset.totalLabel}
            </Link>
          ))}
        </div>
      </div>

      {roles.map((role) => (
        <section key={role.key} className="panel overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="text-sm font-black">Daftar fitur {role.title}</h2>
            <p className="mt-1 text-[10px] text-slate-500">Klik modul untuk melihat rincian status.</p>
          </div>
          <div className="divide-y divide-white/5">
            {role.modules.map((module) => {
              const rows = report.features.filter((f) => f.role === role.key && f.module === module.module);
              return (
                <details key={module.module} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3">
                    <span className="flex-1 text-xs font-bold">{module.module}</span>
                    <span className="text-[10px] text-slate-500">{module.implemented}/{module.total}</span>
                    <span className="text-[10px] text-slate-600 group-open:rotate-90 transition">▶</span>
                  </summary>
                  <div className="grid gap-1.5 px-5 pb-4 sm:grid-cols-2">
                    {rows.map((feature) => {
                      const meta = statusMeta[feature.status as Status] ?? statusMeta.planned;
                      return (
                        <div key={feature.id} className="flex items-start gap-2 text-[11px]">
                          <span className={`mt-0.5 rounded border px-1.5 py-0.5 text-[8px] font-bold uppercase ${meta.className}`}>
                            {meta.label}
                          </span>
                          <span className="leading-snug text-slate-300">{feature.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      ))}

      <div className="panel p-5 text-[11px] leading-relaxed text-slate-400">
        <p className="font-bold text-slate-200">Catatan integrasi</p>
        <p className="mt-1">
          Kunci Supabase, Resend, Midtrans, dan Google sudah ada di <code className="rounded bg-white/10 px-1">.env</code>.
          Dua langkah tersisa: jalankan <code className="rounded bg-white/10 px-1">supabase/migrations/20261101_init.sql</code>{' '}
          di SQL Editor agar tabel <code className="rounded bg-white/10 px-1">app_state</code> aktif, dan verifikasi domain
          pengirim di Resend agar OTP serta email transaksi sampai ke pelanggan. Tanpa Supabase, data disimpan di JSON lokal.
        </p>
        <p className="mt-2">
          Ubah status di <code className="rounded bg-white/10 px-1">packages/catalog/src/features.ts</code> lalu
          laporan dan halaman ini ikut berubah.
        </p>
      </div>
    </div>
  );
}
