'use client';

import { useState } from 'react';
import { KeyRound, Mail, ShieldCheck } from 'lucide-react';

type Step = 'email' | 'reset' | 'done';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<Step>('email');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function requestOtp() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/auth/password/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { sent?: boolean; message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal mengirim kode.');
      setStep('reset');
      setMessage('Kode dikirim ke email Anda.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Gagal mengirim kode.');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/auth/password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, password }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal menyimpan kata sandi.');
      setMessage(null);
      setStep('done');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Gagal menyimpan kata sandi.');
    } finally {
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

        {step === 'email' ? (
          <div className="space-y-3">
            <div>
              <label className="label" htmlFor="email">Email akun</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="email"
                  type="email"
                  className="field !pl-9"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <button
              onClick={requestOtp}
              disabled={busy || !email.includes('@')}
              className="btn btn-primary mt-1 w-full disabled:opacity-40"
            >
              <KeyRound size={15} /> {busy ? 'Mengirim...' : 'Kirim kode verifikasi'}
            </button>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Kode berlaku 5 menit. Dikirim lewat email (Resend).
            </p>
          </div>
        ) : step === 'reset' ? (
          <div className="space-y-3">
            <div className="text-xs text-slate-400">
              Kode dikirim ke <span className="font-bold text-slate-200">{email}</span>
            </div>
            <div>
              <label className="label" htmlFor="otp">Kode 6 digit</label>
              <input
                id="otp"
                inputMode="numeric"
                maxLength={6}
                className="field text-center !text-xl !tracking-[0.4em]"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            <div>
              <label className="label" htmlFor="password">Kata sandi baru</label>
              <input
                id="password"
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
              onClick={resetPassword}
              disabled={busy || code.length !== 6 || password.length < 6}
              className="btn btn-primary w-full disabled:opacity-40"
            >
              <ShieldCheck size={15} /> {busy ? 'Menyimpan...' : 'Simpan kata sandi baru'}
            </button>
            <button
              onClick={() => { setStep('email'); setMessage(null); setCode(''); setPassword(''); }}
              className="w-full text-center text-[11px] text-slate-500 hover:text-white"
            >
              Ganti email
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-lime-500/15 text-lime-300">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="text-sm font-black">Kata sandi tersimpan</div>
              <p className="mt-1 text-xs text-slate-400">Masuk dengan kata sandi baru Anda.</p>
            </div>
            <a href="/login" className="btn btn-primary w-full">Ke halaman masuk</a>
          </div>
        )}
      </div>
      <p className="mt-4 text-center text-[10px] text-slate-500">
        Ingat kata sandi? <a href="/login" className="text-orange-400">Masuk</a>.
      </p>
    </div>
  );
}