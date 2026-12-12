import type { Metadata } from 'next';
import { RegisterForm } from '@/components/register-form';

export const metadata: Metadata = { title: 'Daftar — JuraganPC' };

export default async function DaftarPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="relative flex min-h-[78vh] items-center justify-center py-12">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(132,204,22,0.16),_transparent_55%)]" />
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-lime-500 to-emerald-400 text-xl font-black text-[#0a1a0a] shadow-lg shadow-lime-500/25">
            J
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight">Buat akun baru</h1>
          <p className="mt-2 text-sm text-slate-400">Daftar untuk menyimpan rakitan dan checkout lebih cepat.</p>
        </div>
        <RegisterForm next={sp.next} />
      </div>
    </div>
  );
}