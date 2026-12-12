'use client';

import { useState } from 'react';
import { KeyRound } from 'lucide-react';

export function ChangePasswordForm() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/auth/password/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current, password }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal mengubah kata sandi.');
      setOk(true);
      setMessage(data.message ?? 'Kata sandi diperbarui.');
      setCurrent('');
      setPassword('');
    } catch (e) {
      setOk(false);
      setMessage(e instanceof Error ? e.message : 'Gagal mengubah kata sandi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {message ? (
        <div className={`rounded-lg border px-3 py-2 text-[11px] ${ok ? 'border-lime-500/25 bg-lime-500/10 text-lime-200' : 'border-amber-500/25 bg-amber-500/10 text-amber-200'}`}>
          {message}
        </div>
      ) : null}
      <div>
        <label className="label" htmlFor="current">Kata sandi saat ini</label>
        <input
          id="current"
          type="password"
          maxLength={100}
          autoComplete="current-password"
          className="field"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </div>
      <div>
        <label className="label" htmlFor="new-password">Kata sandi baru</label>
        <input
          id="new-password"
          type="password"
          maxLength={100}
          autoComplete="new-password"
          className="field"
          placeholder="6 sampai 100 karakter"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <button
        onClick={submit}
        disabled={busy || current.length < 1 || password.length < 6}
        className="btn btn-primary w-full disabled:opacity-40"
      >
        <KeyRound size={15} /> {busy ? 'Menyimpan...' : 'Ubah kata sandi'}
      </button>
      <p className="text-[10px] text-slate-500">
        Lupa sandi lama? <a href="/lupa-sandi" className="text-orange-400">Atur ulang lewat email</a>.
      </p>
    </div>
  );
}