'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react';

type Step = 'email' | 'code' | 'password';

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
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
      const res = await fetch('/svc/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { sent?: boolean; message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal mengirim kode.');
      setStep('code');
      setMessage('Kode dikirim ke email Anda.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Gagal mengirim kode.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/auth/otp/verify-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Kode salah.');
      setStep('password');
      setMessage('Email terverifikasi. Buat kata sandi Anda.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Verifikasi gagal.');
    } finally {
      setBusy(false);
    }
  }

  async function createAccount() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, password }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Pendaftaran gagal.');
      router.push(next || '/akun');
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Pendaftaran gagal.');
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="panel p-6">
        <div className="mb-4 flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-500">
          {(['email', 'code', 'password'] as Step[]).map((s, i) => {
            const index = ['email', 'code', 'password'].indexOf(step);
            return (
              <span key={s} className="flex items-center gap-2">
                <span className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-black ${
                  i <= index ? 'bg-lime-500/20 text-lime-300' : 'bg-white/5 text-slate-600'
                }`}>
                  {i + 1}
                </span>
                {s === 'email' ? 'Email' : s === 'code' ? 'Verifikasi' : 'Sandi'}
                {i < 2 ? <span className="h-px w-4 bg-white/10" /> : null}
              </span>
            );
          })}
        </div>

        {message ? (
          <div className="mb-4 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-200">
            {message}
          </div>
        ) : null}

        {step === 'email' ? (
          <div className="space-y-3">
            <div>
              <label className="label" htmlFor="name">Nama lengkap</label>
              <div className="relative">
                <UserRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="name"
                  className="field !pl-9"
                  placeholder="Nama Anda"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="email">Email</label>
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
              disabled={busy || !email.includes('@') || !name.trim()}
              className="btn btn-primary mt-1 w-full disabled:opacity-40"
            >
              <KeyRound size={15} /> {busy ? 'Mengirim...' : 'Kirim kode verifikasi'}
            </button>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Kode verifikasi dikirim ke email (Resend) dan berlaku 5 menit.
            </p>
          </div>
        ) : step === 'code' ? (
          <div>
            <div className="mb-3 text-xs text-slate-400">
              Kode dikirim ke <span className="font-bold text-slate-200">{email}</span>
            </div>
            <label className="label" htmlFor="otp">Kode 6 digit</label>
            <input
              id="otp"
              inputMode="numeric"
              maxLength={6}
              className="field text-center !text-xl !tracking-[0.4em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            <button
              onClick={verifyOtp}
              disabled={busy || code.length !== 6}
              className="btn btn-primary mt-3 w-full disabled:opacity-40"
            >
              <ShieldCheck size={15} /> {busy ? 'Memeriksa...' : 'Verifikasi email'}
            </button>
            <button
              onClick={() => { setStep('email'); setMessage(null); }}
              className="mt-2 w-full text-center text-[11px] text-slate-500 hover:text-white"
            >
              Ganti email
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-lime-500/20 bg-lime-500/5 px-3 py-2 text-[11px] text-lime-200">
              Email <span className="font-bold">{email}</span> sudah terverifikasi.
            </div>
            <div>
              <label className="label" htmlFor="password">Buat kata sandi</label>
              <input
                id="password"
                type="password"
                maxLength={100}
                autoComplete="new-password"
                className="field"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && password.length >= 6) createAccount(); }}
              />
            </div>
            <button
              onClick={createAccount}
              disabled={busy || password.length < 6}
              className="btn btn-primary w-full disabled:opacity-40"
            >
              {busy ? 'Menyimpan...' : 'Daftar & Masuk'}
            </button>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Setelah mendaftar, masuk memakai email dan kata sandi ini.
            </p>
          </div>
        )}

        <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-600">
          <span className="h-px flex-1 bg-white/10" /> atau <span className="h-px flex-1 bg-white/10" />
        </div>
        <a href="/svc/auth/google" className="btn btn-ghost w-full">
          Daftar dengan Google
        </a>
      </div>
      <p className="mt-4 text-center text-[10px] text-slate-500">
        Sudah punya akun? <a href="/login" className="text-orange-400">Masuk</a>.
      </p>
    </div>
  );
}