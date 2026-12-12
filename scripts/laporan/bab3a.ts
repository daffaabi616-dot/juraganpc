// Isi BAB III bagian 3.1 analisis sistem dan 3.2 perancangan basis data.
import { PageBreak, Paragraph, Table } from 'docx';
import { heading1, heading2, heading3, p, bullet, numbered, caption, table, figure } from './helpers.ts';
import { TABEL } from './data-sistem.ts';

const br = () => new Paragraph({ children: [new PageBreak()] });

const FUNGSIONAL_CUSTOMER: [string, string, string][] = [
  ['F-01', 'Beranda', 'Hero, kartu tier, grid kategori, marquee merek, preset, testimoni, dan CTA WhatsApp'],
  ['F-02', 'Katalog', 'Grid produk, filter kategori, merek, harga, urutan, pencarian, dan pagination'],
  ['F-03', 'Detail produk', 'Foto, spesifikasi, stok, badge tier, dan saran kompatibilitas'],
  ['F-04', 'Pembanding', 'Membandingkan sampai tiga komponen dan dua rakitan'],
  ['F-05', 'Simulator rakit', 'Delapan kategori inti, total harga langsung, estimasi watt, dan peringatan kompatibilitas'],
  ['F-06', 'Kelola rakitan', 'Simpan, muat, ubah nama, duplikat, bagikan tautan, dan ekspor PDF'],
  ['F-07', 'Wishlist', 'Menyimpan komponen favorit di browser'],
  ['F-08', 'Akun', 'Daftar, verifikasi OTP, login email dan Google, lupa sandi, profil, dan alamat'],
  ['F-09', 'Checkout', 'Keranjang dari builder, data penerima, kupon, ongkir, pajak, dan ringkasan biaya'],
  ['F-10', 'Pembayaran', 'Midtrans Snap, QRIS, virtual account, tunai, dan instruksi pembayaran'],
  ['F-11', 'Pesanan', 'Riwayat, timeline status, resi, invoice PDF, dan notifikasi'],
  ['F-12', 'Konten', 'Blog, panduan rakit, glosarium, FAQ, benchmark, video, berita harga, dan newsletter'],
  ['F-13', 'Aksesibilitas', 'Navigasi keyboard, label ARIA, kontras, reduced motion, dan pengatur ukuran font'],
];

const FUNGSIONAL_PANEL: [string, string, string][] = [
  ['F-14', 'Dashboard', 'Omzet, pesanan, stok menipis, pelanggan, grafik tujuh hari, target, dan notifikasi SSE'],
  ['F-15', 'POS', 'Pencarian, keranjang, pembayaran tunai dan split, kembalian, struk, barcode, dan transaksi ditahan'],
  ['F-16', 'Pesanan', 'Filter status, ubah status, timeline, invoice, label, pembatalan, refund, retur, dan ekspor'],
  ['F-17', 'Inventaris', 'Stok per gudang, harga, HPP, tambah produk, transfer, opname, dan notifikasi restock'],
  ['F-18', 'Pembelian', 'Supplier, purchase order, penerimaan barang, dan penambahan stok'],
  ['F-19', 'Pelanggan', 'Daftar, total belanja, catatan, segmentasi, poin, riwayat build, dan ekspor'],
  ['F-20', 'Preset', 'Editor preset, harga dinamis, publikasi, dan riwayat versi'],
  ['F-21', 'Laporan', 'Omzet, transaksi, laba kotor, laporan per staff dan kategori, grafik, serta ekspor'],
  ['F-22', 'Pengguna', 'Tambah staff, ubah peran, nonaktifkan, reset sandi, undangan, dan audit log'],
  ['F-23', 'Pengaturan', 'Profil toko, logo, rekening, pajak, ongkir, jam buka, struk, dan integrasi'],
  ['F-24', 'Keamanan', 'Sesi HMAC, cookie HttpOnly, rate limit OTP, CSRF, 2FA TOTP, backup, dan retensi data'],
];

const NON_FUNGSIONAL: [string, string, string][] = [
  ['NF-01', 'Kinerja', 'Halaman katalog dan detail produk tampil di bawah tiga detik pada koneksi 20 Mbps dengan data 316 komponen.'],
  ['NF-02', 'Keamanan', 'Kata sandi disimpan sebagai hash scrypt bersalt, sesi memakai cookie HttpOnly bertanda tangan HMAC, dan setiap halaman memeriksa peran di server.'],
  ['NF-03', 'Keamanan pembayaran', 'Webhook Midtrans diverifikasi signature dan diproses idempoten sebelum status pesanan berubah.'],
  ['NF-04', 'Ketersediaan data', 'Data disimpan pada Supabase Postgres; bila kunci belum diisi, API memakai berkas JSON lokal agar pengembangan tetap berjalan.'],
  ['NF-05', 'Usability', 'Alur rakit dapat diselesaikan tanpa membaca panduan, dengan total harga dan peringatan selalu terlihat.'],
  ['NF-06', 'Responsif', 'Layout berfungsi pada lebar 360 px sampai 1440 px dengan tema gelap yang konsisten.'],
  ['NF-07', 'Aksesibilitas', 'Navigasi keyboard dasar, label ARIA, teks alternatif gambar, kontras memadai, dan pengaturan reduced motion.'],
  ['NF-08', 'Auditabilitas', 'Perubahan harga, stok, refund, dan peran staff tercatat pada audit log beserta aktor dan waktu.'],
  ['NF-09', 'Pemeliharaan', 'Kode TypeScript strict, monorepo terpisah antara web, API, dan paket katalog, serta laporan implementasi otomatis.'],
  ['NF-10', 'Portabilitas', 'API dapat dijalankan dengan Bun, Docker Compose, atau layanan PaaS tanpa mengubah kode domain.'],
];

const ENTITAS: [string, string][] = [
  ['users', 'Menyimpan akun customer, staff, dan owner beserta peran, status aktif, dan status 2FA. Entitas ini berelasi satu-ke-satu dengan customer_meta dan satu-ke-banyak dengan builds serta orders.'],
  ['otp', 'Menyimpan kode verifikasi email berbatas waktu. Satu email memiliki satu kode aktif, sehingga entitas ini berelasi satu-ke-satu dengan users melalui alamat email.'],
  ['builds', 'Menyimpan rakitan PC milik pelanggan. Satu pengguna dapat menyimpan banyak rakitan, dan setiap rakitan berisi banyak komponen melalui build_item.'],
  ['build_item', 'Entitas asosiatif banyak-ke-banyak antara builds dan components. Kunci utamanya adalah id_build_item, dengan dua foreign key yang menunjuk tabel induk.'],
  ['components', 'Menyimpan katalog 316 komponen beserta kategori, merek, model, harga, tier, stok, dan spesifikasi JSON. Entitas ini dipakai oleh build_item, order_item, warehouse_stock, dan purchase_item.'],
  ['warehouse_stock', 'Menyimpan jumlah stok setiap komponen pada setiap gudang. Kunci utamanya gabungan id_warehouse dan id_component.'],
  ['warehouses', 'Menyimpan data gudang. Satu gudang menyimpan banyak baris stok dan menerima banyak pesanan.'],
  ['orders', 'Menyimpan data induk pesanan daring maupun POS, termasuk biaya, metode bayar, status, kanal, gudang, kurir, dan resi. Entitas ini berelasi satu-ke-banyak dengan order_item, payments, status_history, dan refund.'],
  ['order_item', 'Menyimpan rincian item pesanan sebagai salinan nama dan harga saat transaksi agar riwayat tidak berubah ketika harga katalog berubah.'],
  ['payments', 'Menyimpan catatan pembayaran, termasuk split payment tunai dan transfer. Satu pesanan dapat memiliki beberapa baris pembayaran.'],
  ['status_history', 'Menyimpan jejak perubahan status pesanan beserta aktor dan catatan. Data ini dipakai untuk timeline di halaman pelanggan.'],
  ['refund', 'Menyimpan pengembalian dana beserta alasan, waktu, dan pelaku. Relasinya satu-ke-satu dengan orders.'],
  ['suppliers', 'Menyimpan data pemasok komponen. Satu pemasok dapat memiliki banyak purchase order.'],
  ['purchase_orders', 'Menyimpan pesanan pembelian ke pemasok dengan status draft, diterima, atau batal.'],
  ['purchase_item', 'Menyimpan rincian item pembelian beserta jumlah dan biaya per unit.'],
  ['customer_meta', 'Menyimpan catatan, tag, dan daftar alamat pelanggan. Relasinya satu-ke-satu dengan users dan satu-ke-banyak dengan customer_address.'],
  ['customer_address', 'Menyimpan alamat pelanggan dengan label seperti rumah, kantor, atau kos.'],
  ['audit_log', 'Menyimpan jejak aktivitas penting, misalnya refund, perubahan harga, perubahan peran, dan aktivasi 2FA. Entitas ini berdiri sendiri dan tidak bergantung pada tabel transaksi.'],
  ['settings', 'Menyimpan pengaturan toko: nama, logo, lokasi, WhatsApp, rekening, pajak, ongkir, dan jam buka. Entitas ini hanya memiliki satu baris data.'],
];

export function bab3a(): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [
    br(),
    heading1('BAB III'),
    heading1('ANALISIS DAN PERANCANGAN SISTEM'),
    heading2('3.1 Analisis Sistem'),
    heading3('3.1.1 Analisis Sistem Berjalan'),
    p(
      'Sistem yang berjalan saat ini memisahkan penjualan daring dan penjualan di toko. Pesanan daring masuk melalui pesan WhatsApp atau media sosial, lalu dicatat staff pada buku pesanan. Pesanan di toko dicatat pada nota kertas dan dihitung dengan kalkulator. Setelah toko tutup, staff memindahkan nota ke spreadsheet untuk membuat rekap harian.',
    ),
    p(
      'Stok dicatat pada kartu stok per gudang. Ketika barang berpindah dari gudang utama ke gudang cabang, staff menulis mutasi pada buku dan mengirim foto ke grup pesan. Data stok pada spreadsheet sering berbeda dari fisik karena penjualan daring dan POS mengurangi jumlah pada waktu yang berbeda.',
    ),
    p(
      'Pelanggan yang ingin merakit PC harus bertanya lewat pesan untuk memastikan komponen cocok. Staff menjawab berdasarkan pengalaman. Tidak ada catatan tertulis mengenai aturan socket, tipe DDR, panjang kartu grafis, atau kebutuhan daya. Harga pokok per SKU hanya diketahui pemilik toko, sehingga laba kotor dihitung sekali sebulan dengan perkiraan.',
    ),
    p('Dari gambaran tersebut, kelemahan sistem berjalan dapat dirangkum sebagai berikut.'),
    bullet('Data pesanan, stok, dan omzet tersebar pada buku, spreadsheet, dan pesan, sehingga rawan salah hitung dan data ganda.'),
    bullet('Tidak ada pemeriksaan kompatibilitas tertulis, sehingga risiko penukaran barang tinggi.'),
    bullet('Pelanggan tidak dapat memantau status pesanan sendiri.'),
    bullet('Hak akses data harga pokok dan laporan belum dibatasi.'),
    bullet('Riwayat harga dan jejak aktivitas tidak tersimpan, sehingga sulit menelusuri selisih stok.'),
    heading3('3.1.2 Analisis Sistem Usulan'),
    p(
      'Sistem usulan memusatkan seluruh transaksi pada satu basis data. Pesanan daring dan POS memakai tabel orders yang sama, sehingga rekap omzet dihitung dari satu sumber. Stok dikurangi pada saat pesanan dibuat, dan setiap perubahan stok tercatat pada audit log. Perpindahan barang antar gudang memakai fitur transfer yang mengubah dua baris warehouse_stock sekaligus.',
    ),
    p(
      'Simulator rakit menjadi pembeda utama sistem ini. Pelanggan memilih komponen per kategori, lalu sistem memeriksa lima aturan: socket prosesor dan motherboard, tipe DDR memori dan motherboard, form factor casing dan motherboard, soket pendingin dan prosesor, serta kebutuhan daya terhadap kapasitas power supply. Sistem juga menghitung estimasi watt dan menampilkan peringatan sebelum pelanggan melanjutkan ke checkout.',
    ),
    p(
      'Tiga peran memakai antarmuka yang berbeda. Customer memakai storefront, staff memakai panel operasional untuk POS, pesanan, dan inventaris, sedangkan owner memakai panel penuh termasuk laporan, pengaturan, staff, dan keamanan. Pemeriksaan peran dilakukan pada server, bukan hanya dengan menyembunyikan menu, sehingga permintaan langsung ke API tetap ditolak bila peran tidak berwenang.',
    ),
    p('Alur utama sistem usulan adalah sebagai berikut.'),
    numbered(1, 'Pelanggan membuka katalog, memfilter komponen, dan membuka detail produk.'),
    numbered(2, 'Pelanggan menyusun rakitan pada simulator; sistem menghitung total, watt, dan peringatan kompatibilitas.'),
    numbered(3, 'Pelanggan masuk atau mendaftar, lalu checkout dengan kupon, ongkir, dan data penerima.'),
    numbered(4, 'Sistem membuat pesanan, mengurangi stok, dan menampilkan instruksi pembayaran.'),
    numbered(5, 'Pelanggan membayar melalui Midtrans atau memilih tunai; webhook mengubah status menjadi dibayar.'),
    numbered(6, 'Staff memproses pesanan, mencetak label, mengirim barang, dan mengubah status sampai selesai.'),
    numbered(7, 'Owner memantau omzet, laba kotor, stok menipis, dan kinerja staff melalui dashboard dan laporan.'),
    heading3('3.1.3 Analisis Kebutuhan Fungsional dan Non-Fungsional'),
    p(
      'Kebutuhan fungsional disusun per peran. Untuk customer, kebutuhan dibagi menjadi 13 kelompok fungsi seperti pada Tabel 3.1. Setiap kelompok memuat beberapa fitur rinci yang seluruhnya tercatat pada daftar 249 fitur proyek.',
    ),
    caption('Tabel 3.1 Kebutuhan Fungsional Aktor Customer', 'Tabel'),
    table(['Kode', 'Modul', 'Kebutuhan'], FUNGSIONAL_CUSTOMER, [9, 19, 72], { center: [0] }),
    p(
      'Kebutuhan untuk staff dan owner disajikan pada Tabel 3.2. Sebagian besar fungsi panel dipakai bersama oleh staff dan owner, sedangkan laporan, pengaturan, pengelolaan staff, dan keamanan hanya untuk owner.',
    ),
    caption('Tabel 3.2 Kebutuhan Fungsional Aktor Staff dan Owner', 'Tabel'),
    table(['Kode', 'Modul', 'Kebutuhan'], FUNGSIONAL_PANEL, [9, 19, 72], { center: [0] }),
    p(
      'Kebutuhan non-fungsional menetapkan mutu sistem. Kebutuhan ini menjadi dasar keputusan teknis, misalnya pemilihan cookie HttpOnly, penyimpanan hash scrypt, dan pemisahan lapisan web serta API. Rincian disajikan pada Tabel 3.3.',
    ),
    caption('Tabel 3.3 Kebutuhan Non-Fungsional', 'Tabel'),
    table(['Kode', 'Aspek', 'Kebutuhan'], NON_FUNGSIONAL, [9, 18, 73], { center: [0] }),
    heading2('3.2 Perancangan Database'),
    p(
      'Basis data dirancang relasional dengan 19 tabel. Perancangan dimulai dari identifikasi entitas dan atribut, lalu hubungan antar-entitas digambar sebagai ERD. Hasil ERD ditransformasikan menjadi Logical Record Structure, dan setiap tabel diberi tipe data serta kunci.',
    ),
    heading3('3.2.1 Entity Relationship Diagram (ERD)'),
    p(
      'ERD menunjukkan entitas, atribut, primary key bergaris bawah, dan relasi beserta kardinalitasnya. Relasi one-to-many ditandai dengan simbol 1 dan N, sedangkan relasi satu-ke-satu ditandai 1 dan 1. Rancangan ERD JuraganPC disajikan pada Gambar 3.1.',
    ),
    figure('erd.png', 520),
    caption('Gambar 3.1 Entity Relationship Diagram JuraganPC', 'Gambar'),
    p('Berdasarkan Gambar 3.1, 19 entitas utama sistem dijelaskan sebagai berikut.'),
    ...ENTITAS.map(([name, text]) => bullet(`${name}: ${text}`)),
    p(
      'Relasi utama yang perlu diperhatikan adalah orders ke order_item (1:N), components ke build_item (1:N), components ke warehouse_stock (1:N), warehouses ke warehouse_stock (1:N), orders ke payments (1:N), orders ke status_history (1:N), dan suppliers ke purchase_orders (1:N). Relasi orders ke refund serta users ke customer_meta bersifat satu-ke-satu.',
    ),
    heading3('3.2.2 Tabel Database'),
    p(
      'Hasil transformasi menghasilkan 19 tabel. Setiap tabel diberi primary key, foreign key bila diperlukan, tipe data, dan keterangan. Kolom harga dan nominal memakai BIGINT atau INTEGER karena nilainya bulat dalam Rupiah. Kolom spesifikasi komponen memakai JSONB agar atribut yang berbeda per kategori dapat disimpan tanpa membuat banyak tabel tambahan.',
    ),
  ];

  let no = 4;
  for (const t of TABEL) {
    out.push(
      p(`${no - 3}. Tabel ${t.name}`),
      p(`${t.desc} Rincian struktur kolom pada tabel ${t.name} dapat dilihat pada Tabel 3.${no} berikut.`),
      caption(`Tabel 3.${no} Struktur Tabel ${t.name}`, 'Tabel'),
      table(['Nama Kolom', 'Tipe Data', 'Keterangan'], t.cols, [26, 26, 48]),
    );
    no++;
  }

  out.push(
    p(
      'Seluruh foreign key pada Tabel 3.4 sampai Tabel 3.22 menjaga integritas data antar-tabel. Penghapusan komponen tidak menghapus riwayat pesanan karena order_item menyimpan salinan nama dan harga saat transaksi. Dengan cara ini laporan lama tetap akurat meskipun katalog berubah.',
    ),
    heading3('3.2.3 Transformasi ERD ke LRS'),
    p(
      'Transformasi ERD ke LRS mengubah entitas dan relasi menjadi kumpulan tabel dengan kunci yang tegas. Aturan yang dipakai pada proyek ini adalah sebagai berikut.',
    ),
    numbered(1, 'Setiap entitas kuat menjadi satu tabel, dan atribut kunci menjadi primary key.'),
    numbered(2, 'Relasi one-to-many dipindahkan dengan menambahkan primary key sisi satu sebagai foreign key pada tabel sisi banyak, misalnya id_user pada orders.'),
    numbered(3, 'Relasi banyak-ke-banyak dipecah menjadi tabel asosiatif, misalnya build_item yang menghubungkan builds dan components.'),
    numbered(4, 'Relasi satu-ke-satu dipindahkan dengan menambahkan foreign key unik pada salah satu tabel, misalnya id_customer pada customer_meta.'),
    numbered(5, 'Atribut bernilai banyak, seperti daftar alamat, dipisah menjadi tabel sendiri, yaitu customer_address.'),
    p(
      'Hasil transformasi ditunjukkan pada Gambar 3.2. Tabel yang memiliki foreign key ditandai dengan label FK, sedangkan primary key ditandai dengan garis bawah.',
    ),
    figure('transformasi.png', 520),
    caption('Gambar 3.2 Transformasi ERD ke LRS', 'Gambar'),
    p(
      'Perhatikan orders. Entitas ini menerima foreign key id_user dari users dan id_warehouse dari warehouses. Entitas order_item menerima id_order dan id_component. Entitas warehouse_stock menerima dua foreign key yang sekaligus menjadi primary key gabungan. Entitas refund menerima id_order yang unik karena satu pesanan hanya boleh memiliki satu refund.',
    ),
    heading3('3.2.4 Logical Record Structure (LRS)'),
    p(
      'LRS adalah hasil akhir perancangan basis data logis. Bentuknya berupa kotak tabel dengan daftar kolom, penanda PK dan FK, serta garis relasi satu-ke-banyak. LRS dipakai sebagai acuan pembuatan skema Prisma, migrasi SQL Supabase, dan tipe data pada kode TypeScript.',
    ),
    figure('lrs.png', 520),
    caption('Gambar 3.3 Logical Record Structure JuraganPC', 'Gambar'),
    p(
      'LRS pada Gambar 3.3 memperlihatkan bahwa seluruh relasi berpangkal pada lima tabel inti, yaitu users, components, orders, warehouses, dan suppliers. Struktur ini memungkinkan satu pesanan memuat banyak komponen, satu komponen tersedia di banyak gudang, dan satu pemasok memasok banyak pesanan pembelian tanpa duplikasi data.',
    ),
  );

  return out;
}
