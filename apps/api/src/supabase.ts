/**
 * Sinkronisasi state ke Supabase.
 *
 * Bila SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY diisi, seluruh state demo
 * (komponen, pesanan, pengguna, gudang, pengaturan) disimpan sebagai satu baris
 * JSONB di tabel `app_state`. Tanpa kunci, aplikasi memakai berkas JSON lokal.
 *
 * Jalankan `supabase/migrations/20261101_init.sql` lebih dulu di SQL Editor.
 */

const URL_BASE = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function supabaseEnabled(): boolean {
  return Boolean(URL_BASE && SERVICE_KEY);
}

function headers(): Record<string, string> {
  return {
    apikey: SERVICE_KEY!,
    Authorization: `Bearer ${SERVICE_KEY}`,
    'Content-Type': 'application/json',
  };
}

/** Ambil snapshot state. Mengembalikan null bila kosong atau gagal. */
export async function loadState<T>(): Promise<T | null> {
  if (!supabaseEnabled()) return null;
  try {
    const res = await fetch(`${URL_BASE}/rest/v1/app_state?id=eq.main&select=data`, {
      headers: headers(),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { data: T }[];
    return rows[0]?.data ?? null;
  } catch {
    return null;
  }
}

let pending: ReturnType<typeof setTimeout> | null = null;
let lastSaved = '';

/** Simpan snapshot state (debounce 800 ms). */
export function saveState(state: unknown): void {
  if (!supabaseEnabled()) return;
  const body = JSON.stringify(state);
  if (body === lastSaved) return;
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    lastSaved = body;
    fetch(`${URL_BASE}/rest/v1/app_state`, {
      method: 'POST',
      headers: { ...headers(), Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ id: 'main', data: JSON.parse(body), updated_at: new Date().toISOString() }),
    }).catch(() => {
      // Jaringan putus: data tetap ada di JSON lokal.
    });
  }, 800);
}
