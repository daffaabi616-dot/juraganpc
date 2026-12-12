import { KeyRound } from 'lucide-react';
import { redirect } from 'next/navigation';
import { getSession, serverApi } from '@/lib/api';
import { SecurityClient, type Settings } from '@/components/security-client';

interface Staff {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  twoFactorEnabled: boolean;
}

interface Audit {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export default async function SecurityPage() {
  const user = await getSession();
  if (user?.role !== 'owner') redirect('/admin?akses=ditolak');
  const [staff, audit, settings] = await Promise.all([
    serverApi<Staff[]>('/staff'),
    serverApi<Audit[]>('/staff/audit'),
    serverApi<Settings>('/settings'),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight">
          <KeyRound size={20} className="text-orange-400" /> Pengaturan & keamanan
        </h1>
        <p className="text-xs text-slate-500">
          Profil toko, akun staff, 2FA, dan audit log. Hanya owner yang bisa mengubah pengaturan dan staff.
        </p>
      </div>
      <SecurityClient
        role={user?.role ?? 'staff'}
        staff={staff ?? []}
        audit={audit ?? []}
        settings={settings ?? null}
      />
    </div>
  );
}
