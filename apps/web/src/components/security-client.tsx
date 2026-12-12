'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ShieldCheck, Store, UserPlus, Users } from 'lucide-react';
import { dateTimeId, idr } from '@/lib/format';

interface Staff {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  twoFactorEnabled: boolean;
}
interface Audit {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}
export interface Settings {
  logoUrl: string;
  location: string;
  storeName: string;
  tagline: string;
  whatsapp: string;
  bankAccount: string;
  taxPercent: number;
  shippingFlat: number;
  monthlyTarget: number;
  openHours: string;
  currency: string;
  receiptFooter: string;
  reportSchedule: 'off' | 'daily' | 'weekly';
  reportEmail: string;
  retentionDays: number;
}

interface IntegrationStatus {
  midtrans: boolean;
  resend: boolean;
  supabase: boolean;
  google: boolean;
}

export function SecurityClient({
  role,
  staff,
  audit,
  settings,
}: {
  role: string;
  staff: Staff[];
  audit: Audit[];
  settings: Settings | null;
}) {
  const router = useRouter();
  const owner = role === 'owner';
  const [form, setForm] = useState<Settings | null>(settings);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 2FA
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauth, setOtpauth] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [twoFactorOn, setTwoFactorOn] = useState(false);

  // Staff baru
  const [newStaff, setNewStaff] = useState({ name: '', email: '', role: 'staff' });
  const [rows, setRows] = useState(staff);
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);

  useEffect(() => {
    if (!owner) return;
    fetch('/svc/settings/integrations')
      .then((res) => res.json())
      .then((data) => setIntegrations(data))
      .catch(() => setIntegrations(null));
  }, [owner]);

  useEffect(() => {
    setRows(staff);
  }, [staff]);

  async function saveSettings() {
    if (!form) return;
    setError(null);
    try {
      const res = await fetch('/svc/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal menyimpan.');
      setSaved('Pengaturan toko tersimpan.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
    }
  }

  async function start2fa() {
    setError(null);
    const res = await fetch('/svc/auth/2fa/setup', { method: 'POST' });
    const data = (await res.json()) as { secret?: string; otpauth?: string; message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Gagal memulai 2FA.');
      return;
    }
    setSecret(data.secret ?? null);
    setOtpauth(data.otpauth ?? null);
  }

  async function enable2fa() {
    setError(null);
    const res = await fetch('/svc/auth/2fa/enable', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const data = (await res.json()) as { backupCodes?: string[]; message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Kode salah.');
      return;
    }
    setBackupCodes(data.backupCodes ?? []);
    setTwoFactorOn(true);
    setSecret(null);
    setOtpauth(null);
    setCode('');
  }

  async function disable2fa() {
    setError(null);
    const res = await fetch('/svc/auth/2fa/disable', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const data = (await res.json()) as { message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Kode salah.');
      return;
    }
    setTwoFactorOn(false);
    setCode('');
    setSaved('2FA dinonaktifkan.');
  }

  async function resetPassword(row: Staff) {
    const password = window.prompt(`Kata sandi baru untuk ${row.email} (minimal 6 karakter):`);
    if (!password) return;
    const res = await fetch(`/svc/staff/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = (await res.json()) as { message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Gagal mengubah kata sandi.');
      return;
    }
    setSaved('Kata sandi staff diperbarui.');
  }

  async function addStaff() {
    setError(null);
    const res = await fetch('/svc/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newStaff),
    });
    const data = (await res.json()) as Staff & { message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Gagal menambah staff.');
      return;
    }
    setRows((prev) => [...prev, { ...data, active: true, twoFactorEnabled: false }]);
    setNewStaff({ name: '', email: '', role: 'staff' });
    setSaved('Staff baru ditambahkan.');
    router.refresh();
  }

  async function cleanOldData() {
    if (!window.confirm(`Hapus audit, newsletter, dan riwayat harga yang lebih lama dari ${form?.retentionDays ?? 365} hari?`)) return;
    const res = await fetch('/svc/settings/retention', { method: 'POST' });
    const data = (await res.json()) as { removed?: { audit: number; newsletter: number; priceHistory: number }; message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Gagal membersihkan data.');
      return;
    }
    setSaved(`Data lama dibersihkan: ${data.removed?.audit ?? 0} audit, ${data.removed?.newsletter ?? 0} newsletter, ${data.removed?.priceHistory ?? 0} riwayat harga.`);
    router.refresh();
  }

  async function toggleStaff(row: Staff, active: boolean) {
    const res = await fetch(`/svc/staff/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active }),
    });
    if (!res.ok) return;
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, active } : r)));
    router.refresh();
  }

  async function changeRole(row: Staff, nextRole: string) {
    const res = await fetch(`/svc/staff/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: nextRole }),
    });
    if (!res.ok) return;
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, role: nextRole } : r)));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {saved ? (
        <div className="rounded-xl border border-lime-500/25 bg-lime-500/10 px-4 py-2 text-xs text-lime-200">
          <Check size={12} className="mr-1 inline" /> {saved}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">{error}</div>
      ) : null}

      <section className="panel p-5">
        <h2 className="flex items-center gap-2 text-sm font-black"><Store size={16} className="text-orange-400" /> Profil toko</h2>
        {form ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([
              ['logoUrl', 'URL logo'],
              ['location', 'Lokasi toko'],
              ['storeName', 'Nama toko'],
              ['tagline', 'Tagline'],
              ['whatsapp', 'Nomor WhatsApp'],
              ['bankAccount', 'Rekening'],
              ['openHours', 'Jam operasional'],
              ['currency', 'Mata uang'],
              ['receiptFooter', 'Template struk / footer'],
            ] as const).map(([key, label]) => (
              <div key={key} className={key === 'receiptFooter' ? 'sm:col-span-2' : ''}>
                <label className="label" htmlFor={`setting-${key}`}>{label}</label>
                <input
                  id={`setting-${key}`}
                  className="field !py-2 !text-xs"
                  value={form[key]}
                  disabled={!owner}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              </div>
            ))}
            <div>
              <label className="label" htmlFor="setting-report">Jadwal email laporan</label>
              <select
                id="setting-report"
                className="field !py-2 !text-xs"
                value={form.reportSchedule}
                disabled={!owner}
                onChange={(e) => setForm({ ...form, reportSchedule: e.target.value as Settings['reportSchedule'] })}
              >
                <option value="off">Mati</option>
                <option value="daily">Setiap hari</option>
                <option value="weekly">Setiap minggu</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="setting-report-email">Email laporan</label>
              <input
                id="setting-report-email"
                type="email"
                className="field !py-2 !text-xs"
                value={form.reportEmail}
                disabled={!owner}
                onChange={(e) => setForm({ ...form, reportEmail: e.target.value })}
              />
              <div className="mt-1 text-[10px] text-slate-500">Kosongkan untuk email owner.</div>
            </div>
            <div>
              <label className="label" htmlFor="setting-retention">Retensi data (hari)</label>
              <input
                id="setting-retention"
                type="number"
                min={1}
                className="field !py-2 !text-xs"
                value={form.retentionDays}
                disabled={!owner}
                onChange={(e) => setForm({ ...form, retentionDays: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label" htmlFor="setting-tax">Pajak (%)</label>
              <input
                id="setting-tax"
                type="number"
                className="field !py-2 !text-xs"
                value={form.taxPercent}
                disabled={!owner}
                onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label" htmlFor="setting-shipping">Ongkir tetap</label>
              <input
                id="setting-shipping"
                type="number"
                className="field !py-2 !text-xs"
                value={form.shippingFlat}
                disabled={!owner}
                onChange={(e) => setForm({ ...form, shippingFlat: Number(e.target.value) })}
              />
              <div className="mt-1 text-[10px] text-slate-500">{idr(form.shippingFlat)}</div>
            </div>
            <div>
              <label className="label" htmlFor="setting-target">Target omzet bulanan</label>
              <input
                id="setting-target"
                type="number"
                className="field !py-2 !text-xs"
                value={form.monthlyTarget}
                disabled={!owner}
                onChange={(e) => setForm({ ...form, monthlyTarget: Number(e.target.value) })}
              />
              <div className="mt-1 text-[10px] text-slate-500">{idr(form.monthlyTarget)}</div>
            </div>
            <div className="sm:col-span-2">
              <button onClick={saveSettings} disabled={!owner} className="btn btn-primary !py-2 !text-xs disabled:opacity-40">
                Simpan pengaturan
              </button>
            </div>
            {owner ? (
              <div className="sm:col-span-2 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                <a href="/svc/settings/backup" download className="btn btn-ghost !py-2 !text-xs">Unduh cadangan data (JSON)</a>
                <button onClick={cleanOldData} className="btn btn-ghost !py-2 !text-xs">Bersihkan data lama</button>
                <span className="text-[10px] text-slate-500">Cadangan menyimpan seluruh data toko. Pembersihan memakai batas retensi.</span>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-500">API belum berjalan.</p>
        )}
      </section>

      <section className="panel p-5">
        <h2 className="flex items-center gap-2 text-sm font-black"><ShieldCheck size={16} className="text-lime-300" /> Autentikasi dua faktor (2FA)</h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Kode 6 digit dari Google Authenticator, Authy, atau aplikasi TOTP lain. Staff dan owner wajib memasukkan kode saat login bila 2FA aktif.
        </p>
        {twoFactorOn ? (
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <div>
              <label className="label" htmlFor="disable-code">Kode 2FA untuk mematikan</label>
              <input id="disable-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} className="field !w-40 !py-2 !text-xs" inputMode="numeric" />
            </div>
            <button onClick={disable2fa} className="btn btn-ghost !py-2 !text-xs">Matikan 2FA</button>
          </div>
        ) : secret ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-white/10 bg-black/25 p-3">
              <div className="text-[10px] uppercase tracking-widest text-slate-500">Kunci rahasia</div>
              <div className="mt-1 select-all break-all font-mono text-sm text-orange-300">{secret}</div>
              {otpauth ? <div className="mt-2 break-all text-[10px] text-slate-500">{otpauth}</div> : null}
            </div>
            <div className="flex items-end gap-2">
              <div>
                <label className="label" htmlFor="enable-code">Kode 6 digit</label>
                <input id="enable-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} className="field !w-40 !py-2 !text-xs" inputMode="numeric" />
              </div>
              <button onClick={enable2fa} className="btn btn-primary !py-2 !text-xs">Aktifkan 2FA</button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button onClick={start2fa} className="btn btn-ghost !py-2 !text-xs">Siapkan 2FA</button>
            {backupCodes?.length ? (
              <div className="text-[11px] text-lime-300">Kode cadangan: <span className="font-mono">{backupCodes.join(' · ')}</span></div>
            ) : null}
          </div>
        )}
      </section>

      <section className="panel p-5">
        <h2 className="text-sm font-black">Status integrasi</h2>
        <p className="mt-1 text-[11px] text-slate-500">Kunci diatur melalui .env. Tanda hijau berarti siap dipakai.</p>
        {integrations ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {([
              ['Midtrans', integrations.midtrans],
              ['Resend (email)', integrations.resend],
              ['Supabase', integrations.supabase],
              ['Google OAuth', integrations.google],
            ] as const).map(([label, ok]) => (
              <div key={label} className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[11px]">
                <span>{label}</span>
                <span className={ok ? 'text-lime-300' : 'text-slate-500'}>{ok ? 'Siap' : 'Belum diatur'}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-500">Status belum bisa dimuat.</p>
        )}
      </section>

      <section className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-black"><Users size={16} className="text-orange-400" /> Staff & akses</h2>
          <span className="text-[10px] text-slate-500">{rows.length} akun</span>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>Nama</th><th>Email</th><th>Peran</th><th>2FA</th><th>Aktif</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="text-xs font-bold">{row.name}</td>
                  <td className="text-[11px] text-slate-400">{row.email}</td>
                  <td>
                    <select
                      value={row.role}
                      disabled={!owner}
                      onChange={(e) => changeRole(row, e.target.value)}
                      className="field !w-auto !py-1 !text-[10px]"
                      aria-label={`Peran ${row.name}`}
                    >
                      <option value="staff">Staff</option>
                      <option value="owner">Owner</option>
                    </select>
                  </td>
                  <td className="text-[10px]">{row.twoFactorEnabled ? 'Aktif' : '—'}</td>
                  <td className="text-[10px]">{row.active ? 'Aktif' : 'Nonaktif'}</td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => resetPassword(row)}
                      disabled={!owner}
                      className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-bold text-slate-300 hover:border-orange-500/40 disabled:opacity-30"
                    >
                      Reset sandi
                    </button>
                    <button
                      onClick={() => toggleStaff(row, !row.active)}
                      disabled={!owner}
                      className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-bold text-slate-300 hover:border-orange-500/40 disabled:opacity-30"
                    >
                      {row.active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {owner ? (
          <div className="grid gap-2 border-t border-white/10 p-4 sm:grid-cols-[1fr_1.3fr_auto_auto]">
            <input placeholder="Nama staff" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} className="field !py-2 !text-xs" />
            <input placeholder="email@toko.id" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="field !py-2 !text-xs" />
            <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="field !w-auto !py-2 !text-xs">
              <option value="staff">Staff</option>
              <option value="owner">Owner</option>
            </select>
            <button onClick={addStaff} className="btn btn-primary !py-2 !text-xs"><UserPlus size={13} /> Tambah</button>
          </div>
        ) : null}
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-white/10 px-5 py-4 text-sm font-black">Audit log</div>
        <div className="max-h-72 divide-y divide-white/5 overflow-y-auto">
          {audit.map((entry) => (
            <div key={entry.id} className="flex items-start justify-between gap-3 px-5 py-2.5 text-[11px]">
              <div>
                <span className="font-bold text-slate-200">{entry.actor}</span>
                <span className="ml-2 text-slate-400">{entry.action}</span>
                <div className="text-[10px] text-slate-500">{entry.detail}</div>
              </div>
              <span className="shrink-0 text-[10px] text-slate-600">{dateTimeId(entry.at)}</span>
            </div>
          ))}
          {!audit.length ? <div className="px-5 py-10 text-center text-[11px] text-slate-500">Belum ada aktivitas.</div> : null}
        </div>
      </section>
    </div>
  );
}
