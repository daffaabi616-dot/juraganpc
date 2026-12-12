import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen } from 'lucide-react';

interface Page {
  title: string;
  intro: string;
  sections: { heading: string; body: string }[];
}

const PAGES: Record<string, Page> = {
  faq: {
    title: 'Pertanyaan yang sering diajukan',
    intro: 'Jawaban singkat untuk pertanyaan umum seputar rakitan, pembayaran, dan pengiriman.',
    sections: [
      { heading: 'Apakah komponen bisa diganti?', body: 'Ya. Buka simulator, klik Ganti pada komponen, lalu pilih pengganti yang kompatibel.' },
      { heading: 'Bagaimana cara bayar?', body: 'Tunai di toko, transfer, atau Midtrans Sandbox untuk kartu, QRIS, dan virtual account.' },
      { heading: 'Apakah harga sudah termasuk pajak?', body: 'Harga katalog sudah termasuk PPN. Ongkir dihitung terpisah oleh toko.' },
      { heading: 'Berapa lama pesanan diproses?', body: 'Rakitan dicek 1x24 jam kerja. Pesanan POS bisa langsung diambil.' },
    ],
  },
  garansi: {
    title: 'Garansi',
    intro: 'Semua komponen bergaransi resmi distributor. Lama garansi berbeda per merek dan kategori.',
    sections: [
      { heading: 'Garansi toko', body: '30 hari untuk kesalahan pasang dan kerusakan saat pengiriman. Simpan invoice PDF dari halaman akun.' },
      { heading: 'Garansi distributor', body: '1 sampai 10 tahun tergantung produk. Klaim membawa invoice dan kartu garansi.' },
      { heading: 'Kerusakan karena pemakaian', body: 'Tidak ditanggung garansi. Kami tetap menerima servis berbayar.' },
    ],
  },
  rma: {
    title: 'RMA dan retur',
    intro: 'Barang rusak dalam masa garansi dapat dikirim untuk RMA.',
    sections: [
      { heading: 'Langkah RMA', body: 'Hubungi WhatsApp toko dengan kode pesanan, foto barang, dan penjelasan masalah.' },
      { heading: 'Waktu proses', body: 'Pemeriksaan 2-5 hari kerja. Bila stok pengganti kosong, dana bisa direfund.' },
      { heading: 'Biaya kirim', body: 'Biaya kirim ke toko ditanggung pembeli. Biaya kirim balik ditanggung toko bila klaim disetujui.' },
    ],
  },
  'panduan-rakit': {
    title: 'Panduan rakit PC',
    intro: 'Urutan aman merakit PC dari nol.',
    sections: [
      { heading: '1. Pasang CPU dan RAM', body: 'Pasang CPU ke motherboard sebelum masuk casing. Perhatikan tanda segitiga di socket.' },
      { heading: '2. Pasang cooler', body: 'Bersihkan permukaan CPU, beri thermal paste, lalu kencangkan cooler secara menyilang.' },
      { heading: '3. Pasang motherboard', body: 'Pasang standoff sesuai ukuran board. Jangan lupa I/O shield bila terpisah.' },
      { heading: '4. PSU dan kabel', body: 'Gunakan kabel bawaan PSU. Jangan mencampur kabel antar merek.' },
      { heading: '5. Uji sebelum menutup casing', body: 'Nyalakan, masuk BIOS, cek suhu dan deteksi RAM serta storage.' },
    ],
  },
  glosarium: {
    title: 'Glosarium komponen',
    intro: 'Istilah yang sering muncul di katalog dan simulator.',
    sections: [
      { heading: 'Socket', body: 'Bentuk dudukan CPU di motherboard. Contoh: AM5, LGA1851.' },
      { heading: 'TDP', body: 'Perkiraan panas yang harus dibuang cooler, dalam watt.' },
      { heading: 'DDR5', body: 'Tipe RAM generasi baru. Tidak bisa dipasang di slot DDR4.' },
      { heading: 'Form factor', body: 'Ukuran motherboard: ATX, mATX, atau ITX.' },
      { heading: 'CUDIMM', body: 'DDR5 dengan clock driver di modul, untuk kecepatan tinggi dan kapasitas besar.' },
    ],
  },
  pengiriman: {
    title: 'Pengiriman',
    intro: 'Rakitan dikemas dengan busa dan kardus kayu untuk kota tertentu.',
    sections: [
      { heading: 'Jangkauan', body: 'Seluruh Indonesia lewat JNE, J&T, dan SiCepat. Barang berat memakai kargo.' },
      { heading: 'Waktu kirim', body: 'Jabodetabek 1-2 hari, Jawa 2-4 hari, luar Jawa 3-7 hari.' },
      { heading: 'Asuransi', body: 'Tersedia atas permintaan. Biaya 0,5% dari nilai barang.' },
    ],
  },
  cicilan: {
    title: 'Cicilan',
    intro: 'Cicilan 0% untuk kartu tertentu, tenor 3, 6, atau 12 bulan.',
    sections: [
      { heading: 'Syarat', body: 'KTP, kartu kredit bank mitra, dan limit cukup.' },
      { heading: 'Proses', body: 'Pilih Midtrans saat checkout, lalu pilih cicilan di halaman pembayaran.' },
      { heading: 'Biaya', body: 'Cicilan 0% tanpa biaya tambahan. Tenor lain mengikuti ketentuan bank.' },
    ],
  },
  'trade-in': {
    title: 'Trade-in PC lama',
    intro: 'Tukar PC atau komponen lama dengan potongan harga.',
    sections: [
      { heading: 'Penilaian', body: 'Kirim foto dan spesifikasi lewat WhatsApp. Penilaian 1 hari kerja.' },
      { heading: 'Syarat', body: 'Barang berfungsi, tidak bekas mining berat, dan bukan barang curian.' },
      { heading: 'Potongan', body: 'Nilai tukar dipotong dari total rakitan baru.' },
    ],
  },
  'service-center': {
    title: 'Service center',
    intro: 'Servis, upgrade, dan pembersihan PC di toko.',
    sections: [
      { heading: 'Lokasi', body: 'Jl. Mangga Dua Raya 18, Jakarta Utara. Buka Senin-Sabtu 09.00-20.00.' },
      { heading: 'Layanan', body: 'Pasang komponen, ganti thermal paste, bersihkan debu, dan instal ulang sistem.' },
      { heading: 'Biaya', body: 'Mulai Rp 100.000. Gratis bila membeli komponen di JuraganPC.' },
    ],
  },
  blog: {
    title: 'Blog JuraganPC',
    intro: 'Catatan singkat seputar harga dan rakitan 2026.',
    sections: [
      { heading: 'Komponen baru 2026', body: 'Core Ultra 200S Plus hadir Maret 2026 dengan lebih banyak E-core. Ryzen 5 9600 dan B840M melengkapi kelas menengah.' },
      { heading: 'Harga RAM DDR5', body: 'Harga modul CUDIMM masih tinggi. Untuk gaming, DDR5 6000 32GB sudah cukup.' },
      { heading: 'Storage Gen5', body: 'Samsung 9100 Pro dan WD SN8100 menembus 14 GB/s. Butuh motherboard dengan slot PCIe 5.0.' },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = PAGES[slug];
  return { title: page ? `${page.title} — JuraganPC` : 'Informasi — JuraganPC' };
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();

  return (
    <div className="container-x max-w-3xl py-10">
      <div className="chip"><BookOpen size={12} /> Informasi</div>
      <h1 className="mt-3 text-3xl font-black tracking-tight">{page.title}</h1>
      <p className="mt-2 text-sm text-slate-400">{page.intro}</p>

      <div className="mt-6 space-y-3">
        {page.sections.map((section) => (
          <section key={section.heading} className="panel p-5">
            <h2 className="text-sm font-black">{section.heading}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{section.body}</p>
          </section>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {Object.entries(PAGES).filter(([key]) => key !== slug).map(([key, value]) => (
          <Link key={key} href={`/informasi/${key}`} className="chip hover:border-orange-500/40">{value.title}</Link>
        ))}
      </div>
    </div>
  );
}
