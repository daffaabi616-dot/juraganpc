import { COMPONENTS, type Component } from '@juraganpc/catalog';
import { getSession, serverApi } from '@/lib/api';
import { idr } from '@/lib/format';
import { PosClient } from '@/components/pos-client';

export default async function PosPage() {
  const user = await getSession();
  const [inventory, warehouses, settings, customers, topProducts, orders] = await Promise.all([
    serverApi<
      { id: string; category: string; brand: string; model: string; price: number; stock: number }[]
    >('/inventory'),
    serverApi<{ id: string; name: string }[]>('/warehouses'),
    serverApi<{ taxPercent: number }>('/settings'),
    serverApi<{ name: string; phone: string }[]>('/stats/customers'),
    serverApi<{ top: { id: string }[] }>('/stats/products'),
    serverApi<
      { id: string; code: string; total: number; createdAt: string; channel: string; status: string; customer: { name: string } }[]
    >('/orders'),
  ]);
  const today = new Date().toDateString();
  const todayPos = (orders ?? []).filter(
    (order) => order.channel === 'pos' && new Date(order.createdAt).toDateString() === today,
  );
  const todayPosTotal = todayPos.reduce((sum, order) => sum + order.total, 0);
  const favoriteIds = (topProducts?.top ?? []).map((row) => row.id);
  const products =
    inventory ??
    COMPONENTS.map((c: Component) => ({
      id: c.id,
      category: c.category,
      brand: c.brand,
      model: c.model,
      price: c.price,
      stock: c.stock,
    }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black tracking-tight">POS Kasir</h1>
        <p className="text-xs text-slate-500">Transaksi tunai, stok berkurang otomatis, struk siap cetak.</p>
      </div>
      <section className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black">Transaksi POS hari ini</h2>
          <span className="text-[11px] text-slate-500">
            {todayPos.length} transaksi · {idr(todayPosTotal)}
          </span>
        </div>
        {todayPos.length ? (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {todayPos.slice(0, 12).map((order) => (
              <div key={order.id} className="min-w-[150px] rounded-lg border border-white/10 bg-white/[0.02] p-2.5 text-[10px]">
                <div className="font-bold text-slate-200">{order.code}</div>
                <div className="mt-0.5 text-slate-500">
                  {new Date(order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · {order.customer.name}
                </div>
                <div className="mt-1 font-bold text-orange-400">{idr(order.total)}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-slate-500">Belum ada transaksi POS hari ini.</p>
        )}
      </section>
      <PosClient
        products={products}
        staffName={user?.name ?? 'Kasir'}
        warehouses={warehouses ?? [{ id: 'wh-main', name: 'Gudang Utama' }]}
        taxPercent={settings?.taxPercent ?? 11}
        customers={customers ?? []}
        favoriteIds={favoriteIds}
      />
    </div>
  );
}
