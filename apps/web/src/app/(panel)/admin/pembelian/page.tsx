import { ShoppingBasket } from 'lucide-react';
import { redirect } from 'next/navigation';
import { getSession, serverApi } from '@/lib/api';
import { PurchaseClient } from '@/components/purchase-client';

interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
  orders: number;
}
interface PurchaseOrder {
  id: string;
  code: string;
  supplierId: string;
  status: string;
  total: number;
  createdAt: string;
  items: { componentId: string; name: string; qty: number; cost: number }[];
}
interface Row {
  id: string;
  brand: string;
  model: string;
  price: number;
  stock: number;
}
interface Warehouse {
  id: string;
  name: string;
}

export default async function PurchasePage() {
  const user = await getSession();
  if (user?.role !== 'owner') redirect('/admin?akses=ditolak');
  const [suppliers, orders, inventory, warehouses] = await Promise.all([
    serverApi<Supplier[]>('/suppliers'),
    serverApi<PurchaseOrder[]>('/purchase-orders'),
    serverApi<Row[]>('/inventory'),
    serverApi<Warehouse[]>('/warehouses'),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight">
          <ShoppingBasket size={20} className="text-orange-400" /> Pembelian & supplier
        </h1>
        <p className="text-xs text-slate-500">
          Buat purchase order, terima barang untuk menambah stok, dan sesuaikan stok lewat opname.
        </p>
      </div>
      <PurchaseClient
        suppliers={suppliers ?? []}
        orders={orders ?? []}
        components={(inventory ?? []).map((row) => ({ id: row.id, name: `${row.brand} ${row.model}`, price: row.price }))}
        warehouses={warehouses ?? []}
      />
    </div>
  );
}
