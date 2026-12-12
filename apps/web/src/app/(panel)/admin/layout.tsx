import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Cpu } from 'lucide-react';
import { getSession } from '@/lib/api';
import { AdminNav } from '@/components/admin-nav';
import { LogoutButton } from '@/components/logout-button';
import { AdminNotifier } from '@/components/admin-notifier';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  if (!user) redirect('/panel/login');
  if (user.role === 'customer') redirect('/login');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-sky-500/20 bg-[#071426]/90 backdrop-blur-xl">
        <div className="container-x flex h-16 items-center justify-between gap-3">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-400 text-[#04121f] shadow-lg shadow-sky-500/20">
              <Cpu size={19} strokeWidth={2.5} />
            </span>
            <span className="text-[15px] font-black tracking-tight">
              Juragan<span className="text-sky-400">PC</span> <span className="text-slate-400">Panel</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-sky-300">
                {user.role === 'owner' ? 'Owner' : 'Staff'}
              </span>
              <span className="text-[11px] text-slate-400">{user.name}</span>
            </div>
            <AdminNotifier />
            <LogoutButton compact />
          </div>
        </div>
      </header>

      <div className="border-b border-white/10 bg-[#061021]/60">
        <div className="container-x py-2">
          <AdminNav role={user.role === 'owner' ? 'owner' : 'staff'} />
        </div>
      </div>

      <div className="container-x py-6">
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}