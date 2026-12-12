import Link from 'next/link';
import { AlertTriangle, Warehouse } from 'lucide-react';
import { serverApi } from '@/lib/api';
import { StockTable } from '@/components/stock-table';
import { StockTransfer } from '@/components/stock-transfer';
import { ProductManager } from '@/components/product-manager';
import { idr } from '@/lib/format';

interface Row {
  id: string;
  category: string;
  categoryLabel: string;
  brand: string;
  model: string;
  price: number;
  cost: number;
  stock: number;
  totalStock: number;
  tier: string;
}

interface WarehouseRow {
  id: string;
  name: string;
  address: string;
  sku: number;
  value: number;
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ warehouse?: string }>;
}) {
  const sp = await searchParams;
  const warehouses = (await serverApi<WarehouseRow[]>('/warehouses')) ?? [];
  const active = warehouses.find((w) => w.id === sp.warehouse) ?? warehouses[0];
  const rows = active
    ? await serverApi<Row[]>(`/inventory?warehouse=${encodeURIComponent(active.id)}`)
    : await serverApi<Row[]>('/inventory');
  const customProducts =
    (await serverApi<
      { id: string; category: string; brand: string; model: string; price: number; tier: string }[]
    >('/inventory/products')) ?? [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Inventaris</h1>
        <p className="text-xs text-slate-500">
          Stok per gudang. Perubahan langsung dipakai simulator dan POS. Transfer stok tercatat di audit log.
        </p>
      </div>

      {warehouses.length ? (
        <div className="flex flex-wrap gap-2">
          {warehouses.map((warehouse) => (
            <Link
              key={warehouse.id}
              href={`/admin/inventaris?warehouse=${warehouse.id}`}
              className={`chip ${warehouse.id === active?.id ? 'chip-brand' : ''}`}
            >
              <Warehouse size={12} /> {warehouse.name}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        {(warehouses.length ? warehouses : []).slice(0, 3).map((warehouse) => (
          <div key={warehouse.id} className="panel p-4">
            <div className="text-[10px] uppercase tracking-widest text-slate-500">{warehouse.name}</div>
            <div className="mt-1 text-sm font-black text-orange-400">{idr(warehouse.value)}</div>
            <div className="text-[10px] text-slate-500">{warehouse.sku} SKU bersaldo · {warehouse.address}</div>
          </div>
        ))}
      </div>

      <ProductManager products={customProducts} />

      {rows ? (
        <>
          {active ? (
            <StockTable
              rows={rows}
              warehouses={warehouses.map((w) => ({ id: w.id, name: w.name }))}
              warehouseId={active.id}
            />
          ) : null}
          {active && warehouses.length > 1 ? (
            <StockTransfer
              warehouses={warehouses.map((w) => ({ id: w.id, name: w.name }))}
              components={rows.map((r) => ({ id: r.id, name: `${r.brand} ${r.model}`, stock: r.stock }))}
            />
          ) : null}
        </>
      ) : (
        <div className="panel grid place-items-center p-16 text-center">
          <AlertTriangle size={26} className="text-amber-400" />
          <p className="mt-2 text-sm text-slate-400">API belum berjalan. Stok tidak bisa dimuat.</p>
        </div>
      )}
    </div>
  );
}
