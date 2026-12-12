/** Kirim email transaksi lewat Resend. Diam bila kunci belum diisi. */
import type { Order, Settings } from './store.ts';

const KEY = process.env.RESEND_API_KEY;
const FROM = process.env.RESEND_FROM ?? 'JuraganPC <onboarding@resend.dev>';

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!KEY || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to, subject, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function layout(storeName: string, body: string) {
  return `<div style="font-family:Arial,sans-serif;background:#0b0f17;color:#f8fafc;padding:28px;border-radius:14px">
    <h2 style="color:#f97316;margin:0 0 12px">${storeName}</h2>
    ${body}
    <p style="color:#94a3b8;font-size:12px;margin-top:18px">Email otomatis. Jangan membalas pesan ini.</p>
  </div>`;
}

function rupiah(value: number) {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export async function sendOrderEmail(order: Order, settings: Settings, kind: 'receipt' | 'status') {
  const email = order.customer.email;
  if (!email) return false;
  const rows = order.items
    .map((item) => `<tr><td style="padding:4px 0">${item.name} × ${item.qty}</td><td align="right">${rupiah(item.price * item.qty)}</td></tr>`)
    .join('');
  const body =
    kind === 'receipt'
      ? `<p>Terima kasih, ${order.customer.name}. Pesanan ${order.code} sudah kami terima.</p>
         <table style="width:100%;border-collapse:collapse">${rows}
           <tr><td style="padding-top:8px"><b>Total</b></td><td align="right"><b>${rupiah(order.total)}</b></td></tr>
         </table>
         <p>Status: ${order.status}. ${order.method === 'cash' ? `Bayar tunai di toko (${settings.location}).` : `Transfer ke ${settings.bankAccount}.`}</p>`
      : `<p>Status pesanan ${order.code} berubah menjadi <b>${order.status}</b>.</p>
         <p>${order.courier || order.tracking ? `Kurir: ${order.courier ?? '—'} · Resi: ${order.tracking ?? '—'}.` : ''}</p>
         <p>Total: <b>${rupiah(order.total)}</b></p>`;
  return sendEmail(email, `Pesanan ${order.code} — ${settings.storeName}`, layout(settings.storeName, body));
}
