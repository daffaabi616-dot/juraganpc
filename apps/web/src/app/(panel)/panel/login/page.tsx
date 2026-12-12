import type { Metadata } from 'next';
import { StaffLoginForm } from '@/components/staff-login-form';

export const metadata: Metadata = { title: 'Masuk Panel — JuraganPC' };

export default async function StaffLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="relative flex min-h-screen items-center justify-center px-5 py-12">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.18),_transparent_55%)]" />
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-400 text-lg font-black text-[#04121f] shadow-lg shadow-sky-500/25">
            JP
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-tight">Panel Operasional</h1>
          <p className="mt-2 text-sm text-slate-400">Khusus staff dan owner toko JuraganPC.</p>
        </div>
        <StaffLoginForm next={sp.next ?? '/admin'} />
      </div>
    </div>
  );
}