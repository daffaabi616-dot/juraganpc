import { redirect } from 'next/navigation';
import { getSession, serverApi } from '@/lib/api';
import { idr } from '@/lib/format';
import { PrintButton } from '@/components/print-button';

interface LabelOrder {
  code: string;
  total: number;
  status: string;
  courier?: string;
  tracking?: string;
  createdAt: string;
  customer: { name: string; phone: string; address?: string };
  items: { name: string; qty: number }[];
}

export default async function LabelPage({ params }: { params: Promise<{ code: string }> }) {
  const user = await getSession();
  if (!user || user.role === 'customer') redirect('/panel/login');
  const { code } = await params;
  const order = await serverApi<LabelOrder>(`/orders/${encodeURIComponent(code)}`);

  if (!order) {
    return <div className="p-8 text-sm text-slate-400">Pesanan tidak ditemukan.</div>;
  }

  return (
    <div className="mx-auto max-w-md p-6">
      <div className="mb-3 flex justify-end">
        <PrintButton label="Cetak label" />
      </div>
      <div className="rounded-xl border border-slate-300 bg-white p-5 text-slate-900">
        <div className="flex items-start justify-between border-b border-slate-300 pb-3">
          <div>
            <div className="text-lg font-black">JuraganPC</div>
            <div className="text-[11px] text-slate-500">Label pengiriman</div>
          </div>
          <div className="text-right text-[11px]">
            <div className="font-bold">{order.code}</div>
            <div className="text-slate-500">{new Date(order.createdAt).toLocaleDateString('id-ID')}</div>
          </div>
        </div>

        <div className="mt-3 text-[11px] uppercase tracking-widest text-slate-500">Penerima</div>
        <div className="text-sm font-bold">{order.customer.name}</div>
        <div className="text-xs">{order.customer.phone}</div>
        <div className="mt-1 text-xs leading-snug">{order.customer.address || 'Alamat belum diisi'}</div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-300 py-3 text-[11px]">
          <div>
            <div className="text-slate-500">Kurir</div>
            <div className="font-bold">{order.courier || '-'}</div>
          </div>
          <div>
            <div className="text-slate-500">Resi</div>
            <div className="font-bold">{order.tracking || '-'}</div>
          </div>
          <div>
            <div className="text-slate-500">Status</div>
            <div className="font-bold">{order.status}</div>
          </div>
          <div>
            <div className="text-slate-500">Total</div>
            <div className="font-bold">{idr(order.total)}</div>
          </div>
        </div>

        <div className="mt-3 text-[11px]">
          {order.items.map((item, index) => (
            <div key={`${item.name}-${index}`} className="flex justify-between border-b border-dashed border-slate-200 py-1">
              <span>{item.name}</span>
              <span>{item.qty}x</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}