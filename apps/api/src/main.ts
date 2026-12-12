import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { json, urlencoded, type Request, type Response, type NextFunction } from 'express';
import { AppModule } from './app.module.ts';
import { StoreService } from './store.ts';
import { sendEmail } from './email.ts';

// bodyParser dimatikan agar unggah foto base64 (maks 2,5 MB) tidak ditolak batas 100 kB.
const app = await NestFactory.create(AppModule, { bodyParser: false });
app.use(json({ limit: '8mb' }));
app.use(urlencoded({ extended: true, limit: '8mb' }));
const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);
app.enableCors({
  origin: corsOrigins,
  credentials: true,
});
// Endpoint yang dipanggil server lain (tanpa Origin), jadi tidak dicek di sini.
const SERVER_CALLBACK_PATHS = new Set(['/payments/webhook']);
// Tolak permintaan ubah data yang datang dari situs lain (mitigasi CSRF).
app.use((req: Request, res: Response, next: NextFunction) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  if (SERVER_CALLBACK_PATHS.has(req.path)) return next();
  const site = String(req.headers['sec-fetch-site'] ?? '');
  if (site === 'cross-site') {
    return res.status(403).json({ statusCode: 403, message: 'Permintaan lintas situs ditolak.' });
  }
  const rawOrigin = req.headers.origin ?? req.headers.referer;
  if (!rawOrigin) {
    // Browser modern selalu mengirim Origin atau Referer untuk POST/PATCH/DELETE.
    if (site === 'same-origin' || site === 'same-site' || site === 'none') return next();
    return res.status(403).json({ statusCode: 403, message: 'Asal permintaan tidak dikenal.' });
  }
  try {
    const origin = new URL(rawOrigin).origin;
    const sameHost = new URL(origin).host === req.headers.host;
    const tunnel = new URL(origin).host.endsWith('.trycloudflare.com');
    if (sameHost || tunnel || corsOrigins.includes(origin)) return next();
  } catch {
    // Origin rusak: tolak di bawah.
  }
  return res.status(403).json({ statusCode: 403, message: 'Origin tidak diizinkan.' });
});
app.enableShutdownHooks();

const host = process.env.API_HOST ?? process.env.HOST ?? '0.0.0.0';
const rawPort = process.env.API_PORT || process.env.PORT;
const port = Number(rawPort) > 0 ? Number(rawPort) : 4000;
await app.listen(port, host);
console.log(`JuraganPC API siap di http://${host}:${port}`);

/** Kirim laporan ringkas sesuai jadwal di pengaturan. */
async function sendScheduledReport() {
  const store = app.get(StoreService);
  const settings = store.db.settings;
  if (!settings.reportSchedule || settings.reportSchedule === 'off') return;
  const last = settings.lastReportAt ? new Date(settings.lastReportAt).getTime() : 0;
  const gap = settings.reportSchedule === 'daily' ? 86_400_000 : 7 * 86_400_000;
  if (Date.now() - last < gap) return;
  const to = settings.reportEmail || store.db.users.find((u) => u.role === 'owner')?.email;
  if (!to) return;
  const paid = ['dibayar', 'diproses', 'dikirim', 'selesai'];
  const today = new Date().toDateString();
  const orders = store.db.orders.filter((order) => order.status !== 'batal');
  const todayOrders = orders.filter((order) => new Date(order.createdAt).toDateString() === today);
  const revenue = orders.reduce((sum, order) => sum + order.total, 0);
  const month = new Date().getMonth();
  const monthly = orders
    .filter((order) => new Date(order.createdAt).getMonth() === month && paid.includes(order.status))
    .reduce((sum, order) => sum + order.total, 0);
  const low = store
    .allComponents()
    .filter((item) => store.stockOf(item.id) <= 5)
    .slice(0, 5)
    .map((item) => `<li>${item.brand} ${item.model}: ${store.stockOf(item.id)} unit</li>`)
    .join('');
  const rupiah = (value: number) => `Rp ${Math.round(value).toLocaleString('id-ID')}`;
  const html = `<div style="font-family:Arial,sans-serif">
    <h2>Laporan ${settings.storeName}</h2>
    <p>Omzet hari ini: <b>${rupiah(todayOrders.reduce((sum, order) => sum + order.total, 0))}</b> dari ${todayOrders.length} pesanan.</p>
    <p>Omzet bulan ini: <b>${rupiah(monthly)}</b>. Total omzet tercatat: ${rupiah(revenue)}.</p>
    <p>Stok menipis:</p><ul>${low || '<li>Tidak ada</li>'}</ul>
  </div>`;
  const ok = await sendEmail(to, `Laporan ${settings.reportSchedule} ${settings.storeName}`, html);
  settings.lastReportAt = new Date().toISOString();
  store.audit('sistem', 'laporan-terjadwal', `${settings.reportSchedule} ke ${to}${ok ? '' : ' (email gagal)'}`);
  store.save();
}

setInterval(() => void sendScheduledReport(), 60 * 60 * 1000);
setTimeout(() => void sendScheduledReport(), 20_000);
