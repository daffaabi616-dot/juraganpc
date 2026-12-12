# Tutorial Hosting JuraganPC

## 1. Persiapan

1. Clone repo:
   ```bash
   git clone <URL_REPO> juraganpc
   cd juraganpc
   ```
2. Buat file `.env` dari contoh:
   ```bash
   cp .env.example .env
   ```
3. Edit `.env`, minimal isi:
   - `SESSION_SECRET` (string acak panjang)
   - `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` (agar data persisten)
   - Jalankan SQL di `supabase/migrations/20261101_init.sql` pada Supabase SQL Editor.
4. (Opsional) Isi kunci Google/Resend/Midtrans.

> Tanpa Supabase, data disimpan di `apps/api/data/db.json` (cukup untuk satu server).

---

## 2. Opsi A — Lokal dengan Bun (paling cepat)

```bash
bun install
bun run build
bun run start
```

- Website: http://127.0.0.1:3000
- API: http://127.0.0.1:4000
- Hentikan: `Ctrl+C` atau `taskkill /F /PID <pid>`.
- Akses dari perangkat lain di jaringan yang sama: buka `http://IP_KOMPUTER:3000`.
  - Cari IP: `ipconfig` (Windows) atau `ip a` (Linux).
  - Pastikan firewall mengizinkan port 3000.
  - Set `CORS_ORIGINS=http://IP_KOMPUTER:3000` di `.env` bila perlu.

---

## 3. Opsi B — VPS dengan Docker Compose (disarankan)

### Prasyarat di server
- Docker + Docker Compose terpasang.
- Port 3000 dan 4000 terbuka (atau hanya 3000 bila pakai Nginx).

### Langkah
```bash
git clone <URL_REPO> juraganpc
cd juraganpc
cp .env.example .env
# edit .env (isi kunci)
docker compose up -d --build
```

- Website: http://IP_SERVER:3000
- API: http://IP_SERVER:4000
- Data tersimpan di volume Docker `api-data`.
- Lihat log: `docker compose logs -f`
- Hentikan: `docker compose down`
- Update: `git pull && docker compose up -d --build`

---

## 4. Opsi C — Vercel (frontend) + backend terpisah

### Frontend (Vercel)
1. Push repo ke GitHub/GitLab.
2. Import ke Vercel.
3. Set Environment Variables:
   - `API_URL` = URL backend publik
   - `NEXT_PUBLIC_SITE_URL` = URL Vercel
4. Deploy (Vercel membaca `vercel.json` di root).

### Backend (Railway/Render)
1. Buat service dari repo, Dockerfile: `apps/api/Dockerfile`.
2. Set env:
   - `HOST=0.0.0.0`
   - `PORT` (dari platform)
   - `CORS_ORIGINS=https://domain-web-anda`
   - kunci Supabase/Resend/Midtrans/Google
3. Pasang domain kustom di service web, lalu set `API_URL` di Vercel ke domain backend.

> Catatan: filesystem Vercel bersifat ephemeral, unggah foto dan `db.json` tidak persisten. Wajib pakai Supabase untuk data.

---

## 5. Domain & HTTPS (Nginx + Certbot)

Pasang Nginx dan Certbot, lalu buat konfigurasi:

```nginx
server {
    listen 80;
    server_name domainanda.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

Aktifkan dan pasang SSL:
```bash
sudo ln -s /etc/nginx/sites-available/juraganpc /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d domainanda.com
```

Perbarui `.env`/`CORS_ORIGINS` dengan `https://domainanda.com`.

---

## 6. Cek setelah deploy

- Buka website, login demo (customer/staff/owner).
- `GET /` pada API mengembalikan JSON status ok.
- `GET /catalog` mengembalikan daftar komponen.
- POS, inventaris, dan unggah foto berjalan.
- Data tetap ada setelah restart (Supabase atau volume Docker).

---

## 7. Troubleshooting

- **Port 3000/4000 in use:** hentikan proses lama, atau ubah port.
- **CORS error di browser:** set `CORS_ORIGINS` ke domain frontend.
- **Data hilang setelah restart:** isi kunci Supabase atau pakai volume Docker.
- **Docker daemon tidak jalan (Windows):** pasang WSL2 (`wsl --install`) lalu restart.
- **Build gagal di Vercel:** pastikan `API_URL` diset sebelum build.
