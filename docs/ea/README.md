# Diagram UML untuk Enterprise Architect

Empat file XMI 2.1 siap diimpor ke Enterprise Architect (EA 15/16/17):

| File | Diagram | Isi |
|---|---|---|
| `JuraganPC-UseCase.xmi` | Use Case | Aktor Customer, Staff, Owner, Midtrans, Resend dan 18 use case |
| `JuraganPC-Class.xmi` | Class (Logical) | 19 kelas domain: User, Order, OrderItem, Component, Warehouse, Preset, dsb. |
| `JuraganPC-Activity.xmi` | Activity | Alur checkout: login, cek stok, buat pesanan, tunai atau Midtrans, email |
| `JuraganPC-Sequence.xmi` | Sequence | Customer, Web Checkout, API, StoreService, Midtrans, Resend |

## Cara impor

1. Buka project EA. Klik kanan satu Package di Browser.
2. Pilih **Publish > Model Exchange > Import > XMI File** (atau **Import from XMI**).
3. Pilih salah satu file `.xmi`.
4. Centang **Import Diagrams**. Ini wajib. Tanpa centang ini EA hanya memasukkan elemen.
5. Jika ini impor ulang, centang **Strip GUIDs** agar elemen dan diagram baru tidak bentrok dengan impor lama.
6. Klik **Import**.

Ulangi untuk tiga file lain. Setiap file membuat satu Package dengan satu diagram di dalamnya.

Jika Package lama dari impor pertama masih ada, hapus dulu Package itu. Klik kanan, pilih **Delete**, lalu impor file baru.

Bila diagram tetap tidak muncul:

- Buka Package hasil impor. Diagram ada di dalam Package, bukan di root project.
- Periksa jendela **Import Log** saat impor. Kirim isi log bila ada baris error.
- Buka Package, klik kanan, pilih **Add Diagram**, lalu **Insert Related Elements**.
- Atau pilih elemen di Browser, klik kanan, **Add to Diagram**, lalu **Layout > Auto Layout**.

## Catatan

- File memakai XMI 2.1 dengan blok `xmi:Extension` milik EA. Setiap diagram punya `<model package=... owner=.../>`, koordinat elemen, dan konektor diagram. Ini bagian yang membuat EA dapat membuat diagram otomatis.
- Use case berisi 23 elemen dan 22 relasi. Class berisi 18 kelas dan 9 relasi. Activity berisi 16 node dan 19 alur. Sequence berisi 6 lifeline dan 12 pesan.
- Atribut kelas memakai tipe sederhana (string, number, boolean, enum).
- Model memakai nama kelas dan atribut dari kode di `apps/api/src/store.ts` dan controller.
- Teks diagram memakai Bahasa Indonesia. Ubah nama elemen di EA bila perlu.
- File dibuat ulang dengan `bun scripts/generate-ea-xmi.ts`.
- Versi EA yang sangat lama (di bawah 15) mungkin mengabaikan tata letak diagram, tetapi elemen tetap masuk.
- Urutan dan posisi pesan sequence dapat bergeser. Geser garis pesan di EA bila perlu.

## Isi use case

- **Customer**: daftar dan verifikasi email, masuk, lihat katalog, simulasi rakit, checkout, bayar, pantau pesanan, wishlist dan rakitan.
- **Staff**: transaksi POS, proses pesanan dan retur, inventaris dan gudang, pelanggan, cetak label.
- **Owner**: dashboard dan target, laporan, preset dan produk, staff dan keamanan, pengaturan serta integrasi.
- **Sistem luar**: Midtrans (pembayaran) dan Resend (email).

## Isi activity

Mulai → buka checkout → cek login (tidak: masuk/daftar) → validasi item dan stok → stok cukup? (tidak: pesan error) → buat pesanan dan kurangi stok → pilih metode → tunai atau Midtrans → cek lunas? → ubah status → kirim email → halaman sukses → selesai.

## Isi sequence

Customer mengisi checkout, web memanggil `POST /orders`, API membangun item dan mengurangi stok lewat StoreService, lalu membuat transaksi Midtrans. Setelah webhook settlement, status menjadi dibayar dan Resend mengirim email.
