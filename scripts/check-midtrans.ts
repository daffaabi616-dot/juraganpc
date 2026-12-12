// Cek kunci Midtrans tanpa menampilkan isinya.
// Jalankan: bun --env-file=.env scripts/check-midtrans.ts
const raw = process.env.MIDTRANS_SERVER_KEY ?? '';
const rawClient = process.env.MIDTRANS_CLIENT_KEY ?? '';
const isProd = process.env.MIDTRANS_IS_PRODUCTION === 'true';

const mask = (s: string) => (s ? `${s.slice(0, 14)}…(${s.length} karakter)` : 'kosong');
const clean = raw.replace(/^["']|["']$/g, '').trim();

console.log('== Isi .env ==');
console.log('MIDTRANS_SERVER_KEY :', mask(raw));
console.log('MIDTRANS_CLIENT_KEY :', mask(rawClient));
console.log('mode (IS_PRODUCTION):', isProd ? 'production' : 'sandbox');
console.log('kutip/spasi di key  :', raw !== clean ? 'ADA (dibersihkan saat cek)' : 'bersih');
console.log('server = client key :', raw === rawClient ? 'YA (salah, tertukar)' : 'tidak');

function kindOf(key: string) {
  if (key.startsWith('SB-Mid-server-')) return 'SB-Mid-server- (kunci sandbox)';
  if (key.startsWith('Mid-server-')) return 'Mid-server- (tanpa SB-: kunci production ATAU Signature Secret Key)';
  if (key.startsWith('SB-Mid-client-')) return 'SB-Mid-client- (client key sandbox)';
  if (key.startsWith('Mid-client-')) return 'Mid-client- (client key production)';
  return 'awalan tidak dikenal';
}
console.log('jenis kunci         :', kindOf(clean));
console.log('panjang isi         :', clean.replace(/^(SB-)?Mid-(server|client)-/, '').length);

if (!clean) {
  console.log('Hasil: MIDTRANS_SERVER_KEY kosong di .env.');
  process.exit(1);
}

const auth = {
  Authorization: `Basic ${Buffer.from(`${clean}:`).toString('base64')}`,
  Accept: 'application/json',
};

async function probe(label: string, url: string) {
  try {
    const res = await fetch(url, { headers: auth });
    const text = (await res.text()).replace(/\s+/g, ' ').slice(0, 200);
    console.log(`${label.padEnd(10)}:`, res.status, text);
    return res.status;
  } catch (err) {
    console.log(`${label.padEnd(10)}:`, 'gagal konek', String(err).slice(0, 120));
    return 0;
  }
}

console.log('\n== Uji kunci ke Midtrans (pesanan uji tidak ada itu normal) ==');
const sandbox = await probe('sandbox', 'https://api.sandbox.midtrans.com/v2/JP-TEST/status');
const production = await probe('production', 'https://api.midtrans.com/v2/JP-TEST/status');

console.log('\n== Kesimpulan ==');
if (sandbox !== 401 && sandbox !== 0) {
  console.log('Kunci ini berlaku di SANDBOX. Pastikan MIDTRANS_IS_PRODUCTION="false" lalu restart API.');
} else if (production !== 401 && production !== 0) {
  console.log(
    'Kunci ini berlaku di PRODUCTION, bukan sandbox. Jadi di .env pasang MIDTRANS_IS_PRODUCTION="true" (uang nyata!), atau pakai kunci SB-Mid-server- dari dashboard sandbox.',
  );
} else {
  console.log('Kunci ditolak di kedua lingkungan. Salin ulang kunci terbaru dari dashboard.');
}
