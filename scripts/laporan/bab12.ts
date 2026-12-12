// Isi BAB I dan BAB II laporan.
import { PageBreak, Paragraph, Table } from 'docx';
import { heading1, heading2, heading3, p, bullet, numbered, caption, table, plain } from './helpers.ts';
import { IDENTITAS, HARDWARE, SOFTWARE, STAKEHOLDER, WBS, JADWAL, RISIKO, ANGGARAN, KRITERIA } from './data-proyek.ts';

const br = () => new Paragraph({ children: [new PageBreak()] });

export function bab1(): (Paragraph | Table)[] {
  return [
    br(),
    heading1('BAB I'),
    heading1('PENDAHULUAN'),
    heading2('1.1 Latar Belakang'),
    p(
      'Perkembangan teknologi informasi telah mengubah cara toko komputer melayani pelanggan. Pelanggan kini mencari komponen, membandingkan spesifikasi, dan menghitung sendiri anggaran rakitan sebelum datang ke toko. Di sisi lain, toko masih mencatat pesanan pada buku, spreadsheet, dan pesan WhatsApp. Cara ini menyulitkan pemilik toko memantau stok, omzet, dan pesanan yang masuk dari beberapa saluran sekaligus.',
    ),
    p(
      'Perakitan PC memiliki kesulitan tersendiri. Komponen harus cocok secara teknis: socket prosesor dengan motherboard, tipe DDR memori dengan slot, ukuran casing dengan panjang kartu grafis, soket pendingin, dan daya power supply. Kesalahan memilih komponen membuat rakitan tidak menyala atau tidak stabil. Karyawan toko yang berpengalaman dapat mencegah kesalahan ini, tetapi pengetahuan tersebut belum tertulis dalam sistem. Akibatnya, pelanggan yang merakit sendiri sering membeli komponen yang tidak cocok, lalu mengajukan penukaran barang.',
    ),
    p(
      'JuraganPC adalah toko komponen komputer dan jasa rakit PC untuk pasar Indonesia. Katalog toko berisi 316 komponen dari 78 merek dalam 18 kategori, mulai dari prosesor, motherboard, memori, kartu grafis, penyimpanan, power supply, casing, pendingin, sampai periferal dan monitor. Toko menyediakan empat preset rakitan, yaitu Low End Starter, Mid End Sweet Spot, High End Performance, dan Sultan Ultimate, serta mengelola stok pada dua gudang. Pesanan masuk dari toko daring dan dari kasir langsung di toko.',
    ),
    p(
      'Berdasarkan kondisi tersebut, proyek ini membangun Sistem Informasi Penjualan dan Simulator Rakit Komputer berbasis web pada JuraganPC. Sistem ini menyatukan katalog, simulator rakit dengan pemeriksaan kompatibilitas, akun pelanggan, checkout, pembayaran, kasir POS, inventaris multi gudang, pembelian, laporan penjualan, dan pengaturan toko. Sistem memakai tiga peran, yaitu customer, staff, dan owner, dengan hak akses yang diperiksa di server. Seluruh fitur dicatat pada daftar 249 fitur dan statusnya dapat dilihat pada halaman laporan implementasi yang dibuat otomatis dari kode.',
    ),
    p(
      'Proyek dikerjakan seorang diri dengan lima peran fungsional, yaitu project manager, business dan system analyst, UI/UX designer, full-stack programmer, serta tester. Karena itu, laporan ini tidak hanya menjelaskan hasil sistem, tetapi juga cara proyek direncanakan, dijadwalkan, diperkirakan biayanya, dan dikendalikan risikonya dalam delapan minggu.',
    ),
    heading2('1.2 Identifikasi Masalah'),
    p('Berdasarkan pengamatan proses bisnis JuraganPC, ditemukan masalah berikut.'),
    bullet('Pencatatan pesanan dari toko daring dan kasir masih terpisah, sehingga rekap omzet harian harus dijumlahkan manual.'),
    bullet('Stok pada dua gudang tidak terlihat dalam satu tampilan, sehingga staff sering mengecek ketersediaan barang lewat pesan singkat.'),
    bullet('Pelanggan tidak mendapat peringatan ketika komponen yang dipilih tidak cocok secara socket, tipe memori, ukuran casing, atau daya power supply.'),
    bullet('Riwayat harga komponen tidak tersimpan, sehingga owner sulit menetapkan harga jual dan menghitung laba kotor per SKU.'),
    bullet('Pelanggan harus bertanya lewat WhatsApp untuk mengetahui status pesanan, nomor resi, dan isi tagihan.'),
    bullet('Hak akses staf belum dibatasi dengan jelas, sehingga data harga pokok dan laporan penjualan berisiko terlihat oleh peran yang tidak berwenang.'),
    heading2('1.3 Rumusan Masalah'),
    p('Rumusan masalah proyek ini adalah sebagai berikut.'),
    numbered(1, 'Bagaimana merancang sistem informasi penjualan dan simulator rakit PC yang menggabungkan katalog, pesanan, stok, dan laporan pada JuraganPC?'),
    numbered(2, 'Bagaimana menerapkan aturan kompatibilitas komponen agar pelanggan mendapat peringatan sebelum checkout?'),
    numbered(3, 'Bagaimana merancang basis data relasional yang menampung pesanan, rakitan, stok gudang, pembelian, dan audit aktivitas?'),
    numbered(4, 'Bagaimana membatasi akses tiga peran pengguna dan melindungi data transaksi?'),
    numbered(5, 'Bagaimana mengelola proyek pengembangan sistem ini dari sisi lingkup, jadwal, biaya, risiko, dan mutu?'),
    heading2('1.4 Batasan Masalah'),
    p('Agar pembahasan terarah, proyek ini dibatasi pada hal berikut.'),
    bullet('Sistem berbentuk aplikasi web responsif dan belum tersedia sebagai aplikasi mobile native.'),
    bullet('Pengguna sistem hanya tiga peran: customer, staff, dan owner. Tidak ada peran kurir atau akuntan terpisah.'),
    bullet('Harga komponen adalah data demo pasar Indonesia 2026 dan bukan feed harga langsung dari distributor.'),
    bullet('Pembayaran daring memakai Midtrans Snap dalam mode sandbox. Tanpa kunci Midtrans, sistem memakai pembayaran simulasi.'),
    bullet('Pengiriman email memakai Resend. Tanpa kunci Resend, kode OTP ditampilkan pada log pengembangan.'),
    bullet('Foto produk tersedia satu foto per kategori, belum satu foto per SKU.'),
    bullet('Stok dikelola pada dua gudang contoh, yaitu gudang utama dan gudang Bandung.'),
    bullet('Sistem belum memuat fitur akuntansi pajak resmi, e-Faktur, dan integrasi ekspedisi selain pencatatan resi.'),
    heading2('1.5 Tujuan dan Manfaat Proyek'),
    heading3('1.5.1 Tujuan Proyek'),
    numbered(1, 'Membangun aplikasi web JuraganPC yang menyatukan katalog, simulator rakit, checkout, pembayaran, POS, inventaris, dan laporan.'),
    numbered(2, 'Menyediakan pemeriksaan kompatibilitas otomatis pada socket, tipe DDR, form factor casing, soket pendingin, dan kebutuhan daya.'),
    numbered(3, 'Menyediakan basis data relasional yang konsisten untuk pesanan, rakitan, stok per gudang, pembelian, dan audit log.'),
    numbered(4, 'Menerapkan keamanan berlapis melalui sesi bertanda tangan, pembatasan peran di server, rate limit OTP, dan 2FA untuk staff serta owner.'),
    numbered(5, 'Menyelesaikan proyek dalam delapan minggu dengan anggaran, jadwal, dan risiko yang terkendali.'),
    heading3('1.5.2 Manfaat Proyek'),
    p('Manfaat bagi JuraganPC: pemilik memperoleh satu tampilan omzet, stok, pesanan, dan laba kotor; staff mempercepat transaksi kasir dan proses pesanan; kesalahan pemilihan komponen berkurang.'),
    p('Manfaat bagi pelanggan: pelanggan dapat merakit PC sendiri dengan peringatan kompatibilitas, melihat total harga dan estimasi daya, menyimpan rakitan, membayar daring, dan memantau status pesanan tanpa bertanya lewat WhatsApp.'),
    p('Manfaat bagi penulis: penulis menerapkan ilmu manajemen proyek perangkat lunak, analisis dan perancangan sistem, basis data, pemrograman web, dan pengujian dalam satu proyek nyata.'),
    p('Manfaat bagi akademik: laporan ini dapat menjadi contoh penerapan WBS, jadwal, RAB, manajemen risiko, ERD, LRS, diagram UML, wireframe, dan black box testing pada studi kasus toko komputer.'),
  ];
}

export function bab2(): (Paragraph | Table)[] {
  return [
    br(),
    heading1('BAB II'),
    heading1('WORK BREAKDOWN STRUCTURE (WBS)'),
    heading2('2.1 Project Charter dan Identitas Proyek'),
    p(
      'Project charter adalah dokumen ringkas yang mengesahkan proyek, menetapkan tujuan, dan memberi batas kewenangan pelaksana. Dokumen ini menjadi acuan seluruh pihak selama proyek berjalan. Identitas proyek JuraganPC disajikan pada Tabel 2.1.',
    ),
    caption('Tabel 2.1 Identitas Proyek', 'Tabel'),
    table(['Komponen', 'Keterangan'], IDENTITAS, [30, 70]),
    p(
      'Charter ini menetapkan bahwa proyek berakhir setelah aplikasi berjalan pada lingkungan produksi, seluruh fitur wajib lulus pengujian black box, dan dokumentasi teknis diserahkan kepada pemilik toko. Perubahan lingkup di luar daftar fitur hanya dapat dilakukan bila disetujui pemilik produk dan tidak menunda tanggal rilis.',
    ),
    heading2('2.2 Gambaran Umum dan Ruang Lingkup Proyek'),
    p(
      'Proyek membangun satu aplikasi web dengan dua wajah. Wajah pertama adalah storefront untuk pelanggan: beranda, katalog, detail produk, simulator rakit, pembanding, checkout, pembayaran, akun, wishlist, dan halaman informasi. Wajah kedua adalah panel operasional untuk staff dan owner: dashboard, POS, pesanan, inventaris, pembelian, pelanggan, preset, laporan, pengaturan, dan keamanan.',
    ),
    p(
      'Kedua wajah memakai satu REST API NestJS dan satu sumber data. Web Next.js meneruskan permintaan ke API melalui jalur /svc/* agar cookie sesi tetap same-origin. Data disimpan pada Supabase Postgres, dan bila kunci Supabase belum diisi, API memakai berkas JSON lokal agar pengembangan tetap berjalan.',
    ),
    heading3('2.2.1 Ruang Lingkup Pekerjaan (In-Scope)'),
    bullet('Analisis proses bisnis toko, kebutuhan tiga peran, dan aturan kompatibilitas komponen.'),
    bullet('Perancangan basis data 19 entitas, ERD, transformasi ERD ke LRS, LRS, dan struktur tabel.'),
    bullet('Perancangan empat diagram UML dan 33 wireframe halaman.'),
    bullet('Pengembangan API katalog, rakitan, pesanan, pembayaran, inventaris, pembelian, laporan, dan autentikasi.'),
    bullet('Pengembangan storefront, simulator rakit, akun, checkout, panel staff, POS, dan panel owner.'),
    bullet('Integrasi Supabase, Midtrans Snap, Resend, dan Google OAuth dengan mode fallback.'),
    bullet('Pengujian black box 55 skenario, perbaikan defect, build produksi, dan dokumentasi.'),
    heading3('2.2.2 Di Luar Ruang Lingkup Pekerjaan (Out-of-Scope)'),
    bullet('Aplikasi Android dan iOS khusus.'),
    bullet('Integrasi langsung ke API distributor untuk harga dan stok otomatis.'),
    bullet('Akuntansi lengkap, e-Faktur, dan pelaporan pajak resmi.'),
    bullet('Integrasi API ekspedisi untuk cetak resi otomatis dan pelacakan kurir.'),
    bullet('Multi-toko waralaba dan multi-mata uang.'),
    bullet('Foto produk per SKU dan studio foto produk.'),
    heading2('2.3 Spesifikasi Sumber Daya Perangkat Keras dan Perangkat Lunak'),
    heading3('2.3.1 Spesifikasi Perangkat Keras (Hardware)'),
    p('Perangkat keras yang dipakai selama pengembangan dan pengujian disajikan pada Tabel 2.2.'),
    caption('Tabel 2.2 Spesifikasi Perangkat Keras', 'Tabel'),
    table(['Komponen', 'Jumlah', 'Spesifikasi'], HARDWARE, [26, 14, 60]),
    heading3('2.3.2 Spesifikasi Perangkat Lunak (Software)'),
    p('Perangkat lunak dan layanan yang dipakai proyek disajikan pada Tabel 2.3.'),
    caption('Tabel 2.3 Spesifikasi Perangkat Lunak', 'Tabel'),
    table(['Kategori', 'Perangkat / Layanan', 'Fungsi'], SOFTWARE, [24, 34, 42]),
    p(
      'Dengan perangkat keras dan perangkat lunak tersebut, seluruh tahap proyek dapat berjalan pada satu komputer. Build produksi, pengujian API, pembayaran sandbox, dan pengiriman email diuji dari mesin yang sama.',
    ),
    heading2('2.4 Klien, Stakeholder, dan Pembagian Tugas'),
    p(
      'Proyek dikerjakan satu pelaksana, sehingga satu orang menjalankan lima peran fungsional. Pembagian tugas dibuat tegas agar setiap keluaran memiliki penanggung jawab. Pihak eksternal tetap dilibatkan untuk memberi kebutuhan dan menilai hasil. Rincian peran disajikan pada Tabel 2.4.',
    ),
    caption('Tabel 2.4 Stakeholder dan Pembagian Tugas', 'Tabel'),
    table(['Nama / Pihak', 'Peran', 'Tanggung Jawab'], STAKEHOLDER, [24, 24, 52]),
    p(
      'Pemilik toko menetapkan harga jual, aturan stok dua gudang, dan kebijakan retur. Staff toko menguji alur kasir dan memberi istilah yang biasa dipakai. Pelanggan memberi masukan alur rakit dan checkout. Masukan tersebut dicatat sebagai daftar perubahan, lalu diputuskan oleh project manager.',
    ),
    heading2('2.5 Rincian WBS dan Deliverable Proyek'),
    p(
      'Work Breakdown Structure menguraikan lingkup proyek menjadi paket pekerjaan kecil yang dapat diukur. WBS proyek ini memakai tiga tingkat: Level 1 adalah proyek JuraganPC, Level 2 adalah delapan fase utama, dan Level 3 adalah paket pekerjaan operasional. Kolom PIC berisi peran fungsional pelaksana, sedangkan kolom deliverable berisi keluaran nyata setiap paket. Rincian lengkap disajikan pada Tabel 2.5.',
    ),
    caption('Tabel 2.5 Rincian Work Breakdown Structure (WBS)', 'Tabel'),
    table(['WBS ID', 'Pekerjaan', 'PIC', 'Deliverable / Output'], WBS, [10, 44, 18, 28], { center: [0], size: 17 }),
    p(
      `Dari ${WBS.length} paket pekerjaan pada Tabel 2.5, fase pengembangan backend dan frontend memakai porsi terbesar karena memuat 249 fitur. Fase pengujian ditempatkan setelah kedua fase pengembangan agar defect dapat diuji pada sistem yang utuh.`,
    ),
    heading2('2.6 Jadwal Pelaksanaan dan Monitoring Progres Proyek'),
    p(
      'Proyek berlangsung delapan minggu, dari 12 Oktober sampai 6 Desember 2026. Setiap minggu memiliki keluaran yang dapat diperiksa. Minggu terakhir disisakan untuk rilis, dokumentasi, dan penutupan agar perbaikan defect tidak menunda tanggal serah terima. Jadwal disajikan pada Tabel 2.6.',
    ),
    caption('Tabel 2.6 Tahapan dan Jadwal Pelaksanaan', 'Tabel'),
    table(['Minggu', 'Tanggal', 'Fokus Pekerjaan', 'Deliverable'], JADWAL, [10, 20, 30, 40], { center: [0] }),
    p(
      'Monitoring dilakukan dengan tiga cara. Pertama, rapat mandiri setiap akhir minggu untuk membandingkan rencana dan realisasi paket WBS. Kedua, pemeriksaan riwayat Git untuk melihat pekerjaan yang benar-benar selesai. Ketiga, laporan implementasi otomatis: skrip report.ts membaca daftar fitur dan menghasilkan LAPORAN.md serta report.json setiap kali pengembangan atau build dijalankan. Dengan cara ketiga, progres fitur dapat dilihat sebagai angka, bukan perkiraan.',
    ),
    p(
      'Bila sebuah paket pekerjaan tertinggal lebih dari dua hari, lingkup minggu tersebut dipangkas ke fitur inti dan fitur tambahan dipindah ke minggu berikutnya. Buffer satu minggu pada akhir jadwal dipakai hanya untuk defect, bukan untuk fitur baru.',
    ),
    heading2('2.7 Manajemen Komunikasi dan Pengelolaan Risiko'),
    p(
      'Komunikasi internal dilakukan melalui catatan progres harian dan rapat mingguan. Komunikasi dengan pemilik toko dilakukan setiap dua minggu untuk memperlihatkan demo dan meminta keputusan. Setiap keputusan dicatat pada dokumen perubahan agar tidak hilang. Risiko proyek dicatat, dinilai, dan diberi mitigasi seperti pada Tabel 2.7.',
    ),
    caption('Tabel 2.7 Risiko Proyek dan Mitigasi', 'Tabel'),
    table(['ID', 'Risiko', 'Dampak', 'Mitigasi'], RISIKO, [8, 38, 12, 42], { center: [0, 2] }),
    p(
      'Risiko bernilai tinggi diberi perhatian utama. Risiko kompatibilitas komponen ditangani dengan aturan yang diuji pada unit katalog, sedangkan risiko keamanan ditangani dengan sesi bertanda tangan, pemeriksaan peran di server, dan 2FA. Risiko integrasi ditangani dengan mode fallback agar proyek tidak berhenti ketika kunci layanan belum tersedia.',
    ),
    heading2('2.8 Estimasi Anggaran Biaya Proyek (Budget Management)'),
    p(
      'Anggaran disusun dari biaya tenaga kerja, perangkat, layanan cloud, operasional, dan dokumentasi. Tarif tenaga kerja memakai tarif harian mahasiswa tingkat akhir, bukan tarif agensi. Layanan berbayar dihitung tiga bulan karena proyek berjalan delapan minggu. Rincian anggaran disajikan pada Tabel 2.8.',
    ),
    caption('Tabel 2.8 Estimasi Anggaran Biaya Proyek', 'Tabel'),
    table(['No', 'Komponen Biaya', 'Perhitungan', 'Jumlah'], ANGGARAN, [7, 43, 28, 22], { center: [0, 3] }),
    p(
      'Total anggaran proyek adalah Rp 67.562.000, termasuk kontingensi 10% sebesar Rp 6.142.000. Kontingensi dipakai bila ada kebutuhan mendadak, misalnya perpanjangan langganan cloud atau pembelian foto produk berlisensi. Biaya tenaga kerja merupakan biaya kesempatan, bukan pengeluaran tunai, sehingga biaya tunai sebenarnya adalah biaya perangkat, layanan, operasional, dan dokumentasi.',
    ),
    heading2('2.9 Kriteria Penerimaan dan Deliverable Proyek'),
    p(
      'Kriteria penerimaan dipakai untuk memutuskan apakah proyek selesai. Setiap kriteria diuji dengan skenario black box dan diperiksa kelengkapannya pada dokumen. Rincian kriteria disajikan pada Tabel 2.9.',
    ),
    caption('Tabel 2.9 Kriteria Penerimaan dan Deliverable Proyek', 'Tabel'),
    table(['ID', 'Area', 'Kriteria Penerimaan'], KRITERIA, [8, 24, 68], { center: [0] }),
    p(
      'Proyek dinyatakan diterima bila seluruh kriteria K-01 sampai K-10 terpenuhi, aplikasi dapat dijalankan pada lingkungan produksi, dan pemilik toko menyetujui hasil demo. Dokumen serah terima berisi README, panduan deploy, akun demo tiga peran, dan laporan manajemen proyek ini.',
    ),
  ];
}
