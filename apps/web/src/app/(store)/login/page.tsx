import type { Metadata } from 'next';
import { LoginForm } from '@/components/login-form';

export const metadata: Metadata = { title: 'Masuk — JuraganPC' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="relative flex min-h-[78vh] items-center justify-center py-12">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(249,115,22,0.18),_transparent_55%)]" />
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 text-xl font-black text-[#190c01] shadow-lg shadow-orange-500/25">
            J
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight">Masuk ke JuraganPC</h1>
          <p className="mt-2 text-sm text-slate-400">Simpan rakitan, checkout, dan pantau pesanan Anda.</p>
        </div>
        <LoginForm next={sp.next} error={sp.error} />
      </div>
    </div>
  );
}