'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, Mail } from 'lucide-react';

export function LoginForm({ next, error }: { next?: string; error?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(error ? 'Login gagal.' : null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { message?: string; user?: { role: string } };
      if (!res.ok) throw new Error(data.message ?? 'Email atau kata sandi salah.');
      router.push(next || (data.user?.role === 'customer' ? '/akun' : '/admin'));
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

        <div className="space-y-3">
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
          <div>
            <div className="flex items-center justify-between">
              <label className="label" htmlFor="password">Kata sandi</label>
              <a href="/lupa-sandi" className="text-[10px] font-bold text-orange-400 hover:text-orange-300">
                Lupa kata sandi?
              </a>
            </div>
            <input
              id="password"
              type="password"
              maxLength={100}
              autoComplete="current-password"
              className="field"
              placeholder="Kata sandi akun Anda"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && email.includes('@') && password) submit(); }}
            />
          </div>
          <button
            onClick={submit}
            disabled={busy || !email.includes('@') || password.length < 6}
            className="btn btn-primary mt-1 w-full disabled:opacity-40"
          >
            <LogIn size={15} /> {busy ? 'Memeriksa...' : 'Masuk'}
          </button>
        </div>

        <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-600">
          <span className="h-px flex-1 bg-white/10" /> atau <span className="h-px flex-1 bg-white/10" />
        </div>
        <a href="/svc/auth/google" className="btn btn-ghost w-full">
          Masuk dengan Google
        </a>
      </div>
      <p className="mt-4 text-center text-[10px] text-slate-500">
        Belum punya akun? <a href="/daftar" className="text-orange-400">Daftar di sini</a>.
      </p>
    </div>
  );
}