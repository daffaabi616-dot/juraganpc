import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { CheckoutClient } from '@/components/checkout-client';
import { getSession } from '@/lib/api';

export const metadata: Metadata = { title: 'Checkout — JuraganPC' };

export default async function CheckoutPage() {
  const user = await getSession();
  if (!user) redirect('/login?next=/checkout');
  if (user.role !== 'customer') redirect('/admin');

  return (
    <div className="container-x py-10">
      <div className="mb-6">
        <div className="chip chip-brand">Langkah terakhir</div>
        <h1 className="mt-3 text-3xl font-black tracking-tight">Checkout</h1>
        <p className="mt-2 text-sm text-slate-400">
          Masuk sebagai <span className="font-bold text-slate-200">{user.name}</span>. Periksa rakitan, isi data,
          lalu pilih tunai atau Transfer.
        </p>
      </div>
      <CheckoutClient defaults={{ name: user.name, email: user.email }} />
    </div>
  );
}