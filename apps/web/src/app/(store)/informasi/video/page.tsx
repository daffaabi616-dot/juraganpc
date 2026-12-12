import type { Metadata } from 'next';
import { ExternalLink, PlayCircle } from 'lucide-react';
import { PRESETS } from '@juraganpc/catalog';

export const metadata: Metadata = { title: 'Video panduan — JuraganPC' };

const topics = [
  { title: 'Cara merakit PC dari nol', query: 'cara merakit PC lengkap pemula 2026' },
  { title: 'Memilih PSU yang aman', query: 'cara memilih PSU PC watt dan sertifikasi' },
  { title: 'Pasang thermal paste yang benar', query: 'cara pasang thermal paste CPU benar' },
  { title: 'Cek suhu dan airflow casing', query: 'airflow casing PC cara mengatur kipas' },
  { title: 'Aktifkan XMP atau EXPO RAM', query: 'cara aktifkan XMP EXPO RAM BIOS' },
  { title: 'Upgrade SSD NVMe dan kloning sistem', query: 'cara upgrade SSD NVMe kloning windows' },
];

export default function VideoPage() {
  return (
    <div className="container-x py-10">
      <div className="chip"><PlayCircle size={12} /> Video</div>
      <h1 className="mt-3 text-3xl font-black tracking-tight">Video panduan</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Video dibuka di YouTube di tab baru. Daftar ini berisi panduan umum dan ulasan per preset dari kanal lain, bukan produksi JuraganPC.
      </p>

      <h2 className="mt-7 text-sm font-black">Panduan dasar</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic) => (
          <a
            key={topic.title}
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(topic.query)}`}
            target="_blank"
            rel="noreferrer"
            className="panel flex items-start justify-between gap-3 p-4 transition hover:border-orange-500/40"
          >
            <div>
              <div className="text-xs font-bold">{topic.title}</div>
              <div className="mt-1 text-[10px] text-slate-500">Buka pencarian YouTube</div>
            </div>
            <ExternalLink size={13} className="mt-0.5 shrink-0 text-slate-500" />
          </a>
        ))}
      </div>

      <h2 className="mt-8 text-sm font-black">Ulasan per preset</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {PRESETS.map((preset) => (
          <a
            key={preset.slug}
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${preset.name} build 2026 review`)}`}
            target="_blank"
            rel="noreferrer"
            className="panel flex items-start justify-between gap-3 p-4 transition hover:border-orange-500/40"
          >
            <div>
              <div className="text-xs font-bold">{preset.name}</div>
              <div className="mt-1 text-[10px] text-slate-500">{preset.tagline}</div>
            </div>
            <ExternalLink size={13} className="mt-0.5 shrink-0 text-slate-500" />
          </a>
        ))}
      </div>
    </div>
  );
}