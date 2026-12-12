// Isi BAB III bagian 3.3 perancangan UML dan 3.4 desain UI/UX.
import { Paragraph, Table } from 'docx';
import { heading2, heading3, p, bullet, numbered, caption, table, figure } from './helpers.ts';
import { USE_CASE, KELAS, WIREFRAME } from './data-sistem.ts';

export function bab3b(): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [
    heading2('3.3 Perancangan Sistem UML'),
    p(
      'Perancangan sistem digambarkan dengan empat diagram UML: use case, activity, sequence, dan class. Use case menjelaskan siapa melakukan apa, activity menjelaskan alur satu proses, sequence menjelaskan urutan pesan antar-objek, dan class menjelaskan struktur data serta operasi domain. Keempat diagram dibuat dari kode yang benar-benar dipakai, bukan dari rancangan yang berbeda.',
    ),
    heading3('3.3.1 Use Case Diagram'),
    p(
      'Use case diagram JuraganPC memiliki lima aktor, yaitu Customer, Staff, Owner, Midtrans, dan Resend Email. Customer berhubungan dengan tujuh use case utama, Staff dengan empat use case operasional, Owner dengan lima use case pengelolaan, sedangkan Midtrans dan Resend Email adalah aktor sistem luar. Diagram disajikan pada Gambar 3.4.',
    ),
    figure('usecase.png', 520),
    caption('Gambar 3.4 Use Case Diagram JuraganPC', 'Gambar'),
    p('Delapan belas use case beserta aktor dan ringkasan kegiatannya disajikan pada Tabel 3.23.'),
    caption('Tabel 3.23 Daftar Use Case dan Aktor', 'Tabel'),
    table(['Kode', 'Use Case', 'Aktor', 'Deskripsi'], USE_CASE, [9, 24, 16, 51], { center: [0] }),
    p(
      'Salah satu use case paling penting adalah checkout dan pembayaran. Use case ini melibatkan Customer, Staff, Midtrans, dan Resend Email. Skenario rincinya disajikan pada Tabel 3.24.',
    ),
    caption('Tabel 3.24 Skenario Use Case Checkout dan Pembayaran', 'Tabel'),
    table(
      ['Bagian', 'Uraian'],
      [
        ['Nama use case', 'Checkout dan bayar pesanan'],
        ['Aktor utama', 'Customer'],
        ['Aktor pendukung', 'Midtrans, Resend Email, Staff'],
        ['Prakondisi', 'Customer sudah masuk, rakitan atau keranjang berisi minimal satu komponen, dan stok tersedia'],
        ['Alur normal', '1) Customer membuka checkout. 2) Sistem menampilkan item, alamat, dan ringkasan biaya. 3) Customer mengisi data penerima dan memakai kupon. 4) Customer memilih tunai atau Midtrans. 5) Sistem membuat pesanan dan mengurangi stok. 6) Sistem meminta transaksi ke Midtrans bila dipilih. 7) Midtrans mengirim webhook settlement. 8) Sistem mengubah status menjadi dibayar dan mengirim email status. 9) Sistem menampilkan halaman sukses.'],
        ['Alur alternatif', 'Bila pembayaran tunai, pesanan berstatus menunggu sampai staff mengonfirmasi penerimaan uang di POS atau panel pesanan.'],
        ['Alur pengecualian', 'Bila stok tidak cukup, sistem menolak checkout dan menampilkan komponen yang bermasalah. Bila kupon tidak valid, sistem menolak kupon dan mempertahankan total awal.'],
        ['Pascakondisi', 'Pesanan tersimpan, stok berkurang, status tercatat pada status_history, dan email status terkirim bila email tersedia'],
      ],
      [24, 76],
    ),
    heading3('3.3.2 Activity Diagram'),
    p(
      'Activity diagram menggambarkan alur checkout dari pembukaan halaman sampai halaman sukses. Diagram ini memuat dua percabangan keputusan, yaitu pemeriksaan sesi masuk dan pemeriksaan kecukupan stok, serta satu percabangan metode pembayaran. Diagram disajikan pada Gambar 3.5.',
    ),
    figure('activity.png', 400),
    caption('Gambar 3.5 Activity Diagram Checkout JuraganPC', 'Gambar'),
    p('Alur pada Gambar 3.5 dijelaskan sebagai berikut.'),
    numbered(1, 'Aktivitas dimulai ketika customer membuka halaman checkout.'),
    numbered(2, 'Sistem memeriksa sesi. Bila belum masuk, customer diarahkan ke halaman masuk atau daftar, lalu kembali ke checkout.'),
    numbered(3, 'Sistem memvalidasi item dan stok. Bila stok tidak cukup, sistem menampilkan pesan dan alur berhenti.'),
    numbered(4, 'Sistem membuat pesanan dan mengurangi stok pada gudang yang dipilih.'),
    numbered(5, 'Customer memilih metode bayar. Pembayaran tunai dicatat sebagai menunggu, sedangkan Midtrans membuat transaksi Snap.'),
    numbered(6, 'Bila pembayaran lunas, status pesanan berubah menjadi dibayar.'),
    numbered(7, 'Sistem mengirim email status dan menampilkan halaman sukses.'),
    heading3('3.3.3 Sequence Diagram'),
    p(
      'Sequence diagram menunjukkan enam lifeline: Customer, Web Checkout, API OrdersController, StoreService, Midtrans, dan Resend Email. Diagram ini memperlihatkan bahwa web tidak mengubah data secara langsung; seluruh perubahan melewati API dan StoreService. Diagram disajikan pada Gambar 3.6.',
    ),
    figure('sequence.png', 520),
    caption('Gambar 3.6 Sequence Diagram Checkout dan Pembayaran', 'Gambar'),
    p('Urutan pesan pada Gambar 3.6 adalah sebagai berikut.'),
    numbered(1, 'Customer mengisi data pada halaman checkout dan menekan tombol bayar.'),
    numbered(2, 'Web Checkout mengirim POST /orders ke API.'),
    numbered(3, 'OrdersController memanggil StoreService untuk membangun item pesanan dan mengurangi stok.'),
    numbered(4, 'StoreService mengembalikan pesanan yang sudah tersimpan beserta kode pesanan.'),
    numbered(5, 'OrdersController mengirim permintaan transaksi ke Midtrans Snap.'),
    numbered(6, 'Midtrans mengembalikan token dan alamat pembayaran.'),
    numbered(7, 'API mengembalikan 201 beserta data pembayaran ke web, lalu customer diarahkan ke halaman pembayaran.'),
    numbered(8, 'Setelah pembayaran, Midtrans mengirim webhook settlement ke API.'),
    numbered(9, 'OrdersController meminta StoreService mengubah status menjadi dibayar dan mencatat riwayat status.'),
    numbered(10, 'API meminta Resend mengirim email status pesanan kepada customer.'),
    heading3('3.3.4 Class Diagram'),
    p(
      'Class diagram memuat 18 kelas domain yang diambil dari tipe data pada kode API dan paket katalog. Kelas Order berhubungan dengan OrderItem, PaymentPart, dan Refund. Kelas Component berhubungan dengan Build melalui BuildItem, dan kelas Supplier berhubungan dengan PurchaseOrder. Diagram disajikan pada Gambar 3.7.',
    ),
    figure('class.png', 520),
    caption('Gambar 3.7 Class Diagram Domain JuraganPC', 'Gambar'),
    p('Rincian kelas beserta atribut dan fungsinya disajikan pada Tabel 3.25.'),
    caption('Tabel 3.25 Daftar Kelas Class Diagram', 'Tabel'),
    table(['Kelas', 'Atribut Utama', 'Fungsi'], KELAS, [20, 50, 30]),
    p(
      'Kelas pada Tabel 3.25 tidak memakai pewarisan karena domain toko tidak memiliki hierarki yang kuat. Sebagai gantinya, kelas disusun sebagai komposisi: Order memiliki OrderItem, Order memiliki PaymentPart, dan PurchaseOrder memiliki PurchaseItem. Cara ini menjaga model tetap sederhana dan mudah dipetakan ke tabel basis data.',
    ),
    heading2('3.4 Desain UI/UX'),
    p(
      'Desain antarmuka dimulai dari user flow, lalu dibuat wireframe berwarna rendah. Wireframe memakai dua warna dominan: oranye gelap untuk storefront dan biru gelap untuk panel. Tujuannya agar pengguna dapat membedakan halaman toko dan halaman operasional. Total ada 33 wireframe, terdiri dari 20 halaman toko dan 13 halaman panel.',
    ),
    p(
      'Setiap wireframe memuat elemen utama, susunan kolom, dan aksi primer. Tombol aksi primer berwarna gelap, sedangkan gambar ditandai garis putus-putus dan teks ditandai bar abu-abu. Wireframe ini menjadi acuan pembuatan komponen React dan kelas Tailwind pada tahap implementasi.',
    ),
  ];

  let no = 8;
  for (const [file, title, desc] of WIREFRAME) {
    out.push(figure(file, 500), caption(`Gambar 3.${no} Desain Antarmuka ${title}`, 'Gambar'), p(`Berdasarkan Gambar 3.${no}, ${desc}`));
    no++;
  }

  out.push(
    p(
      'Dari 33 wireframe tersebut, 20 halaman berada pada storefront dan 13 halaman berada pada panel. Halaman toko memakai navigasi atas dengan pencarian dan tombol masuk, sedangkan halaman panel memakai menu samping dengan penanda modul aktif. Kedua area memakai komponen yang sama untuk tombol, kartu, tabel, dan formulir agar kode antarmuka dapat dipakai ulang.',
    ),
  );

  return out;
}
