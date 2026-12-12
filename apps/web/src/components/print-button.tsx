'use client';

import { Printer } from 'lucide-react';

export function PrintButton({ label = 'Cetak' }: { label?: string }) {
  return (
    <button onClick={() => window.print()} className="btn btn-primary !py-2 !text-xs print:hidden">
      <Printer size={13} /> {label}
    </button>
  );
}