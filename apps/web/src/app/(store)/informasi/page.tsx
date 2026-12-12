import type { Metadata } from 'next';
import Link from 'next/link';
import { BarChart3, BookOpen, LineChart, PlayCircle, Scale } from 'lucide-react';

export const metadata: Metadata = { title: 'Informasi dan panduan — JuraganPC' };

const cards = [
  {
    href: '/informasi/benchmark',
    title: 'Benchmark estimasi',
    body: 'Perkiraan performa CPU dan GPU dari spesifikasi katalog, plus harga per poin.',
    icon: BarChart3,
  },
  {
    href: '/bandingkan',
    title: 'Komparasi komponen',
    body: 'Bandingkan harga dan spesifikasi sampai tiga produk berdampingan.',
    icon: Scale,
  },
  {
    href: '/informasi/video',
    title: 'Video panduan',
    body: 'Kumpulan panduan rakit dan ulasan yang dibuka di YouTube.',
    icon: PlayCircle,
  },
  {
    href: '/informasi/berita-harga',
    title: 'Berita harga',
    body: 'Ringkasan harga katalog per kategori: termurah, median, dan tertinggi.',
    icon: LineChart,
  },
];

const guides = [
  ['faq', 'Pertanyaan umum'],
  ['panduan-rakit', 'Panduan rakit PC'],
  ['garansi', 'Garansi'],
  ['rma', 'RMA dan retur'],
  ['pengiriman', 'Pengiriman'],
  ['cicilan', 'Cicilan'],
  ['glosarium', 'Glosarium'],
  ['blog', 'Blog'],
];

export default function InfoIndexPage() {
  return (
    <div className="container-x py-10">
      <div className="chip"><BookOpen size={12} /> Informasi</div>
      <h1 className="mt-3 text-3xl font-black tracking-tight">Informasi dan panduan</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Data performa dan harga di halaman ini dihitung dari katalog. Angka benchmark adalah estimasi, bukan hasil uji laboratorium.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="panel p-5 transition hover:border-orange-500/40">
            <card.icon size={18} className="text-orange-400" />
            <h2 className="mt-2 text-sm font-black">{card.title}</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{card.body}</p>
          </Link>
        ))}
      </div>

      <h2 className="mt-8 text-sm font-black">Panduan toko</h2>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {guides.map(([slug, title]) => (
          <Link key={slug} href={`/informasi/${slug}`} className="chip hover:border-orange-500/40">{title}</Link>
        ))}
      </div>
    </div>
  );
}