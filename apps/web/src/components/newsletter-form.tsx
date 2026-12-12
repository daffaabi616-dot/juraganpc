'use client';

import { useState } from 'react';
import { Mail } from 'lucide-react';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal mendaftar.');
      setMessage(data.message ?? 'Email terdaftar.');
      setEmail('');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Gagal mendaftar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">Berita harga</div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Mail size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Anda"
            aria-label="Email newsletter"
            className="field !py-2 !pl-8 !text-xs"
          />
        </div>
        <button
          onClick={submit}
          disabled={busy || !email.includes('@')}
          className="btn btn-ghost !py-2 !text-xs disabled:opacity-40"
        >
          {busy ? '...' : 'Ikut'}
        </button>
      </div>
      {message ? <div className="mt-2 text-[10px] text-slate-400">{message}</div> : null}
    </div>
  );
}