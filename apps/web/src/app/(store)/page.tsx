import Link from 'next/link';
import type { ComponentType } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  CircuitBoard,
  Cpu,
  Fan,
  Gauge,
  HardDrive,
  Headphones,
  Keyboard,
  MemoryStick,
  Monitor,
  Mouse,
  MousePointer2,
  Power,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  ALL_BRANDS,
  CATEGORIES,
  COMPONENTS,
  PRESETS,
  presetItems,
  quote,
} from '@juraganpc/catalog';
import { Reveal } from '@/components/reveal';
import { PresetCheckoutCard } from '@/components/preset-checkout-card';
import { idr, shortIdr } from '@/lib/format';

const categoryIcons: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  cpu: Cpu,
  motherboard: CircuitBoard,
  ram: MemoryStick,
  gpu: Gauge,
  ssd1: HardDrive,
  ssd2: HardDrive,
  psu: Power,
  case: Box,
  watercooling: Fan,
  aircooling: Fan,
  fan1: Fan,
  fan2: Fan,
  fan3: Fan,
  mouse: Mouse,
  mousepad: MousePointer2,
  keyboard: Keyboard,
  headset: Headphones,
  monitor: Monitor,
};

export default function HomePage() {
  const presets = PRESETS.map((preset) => {
    const items = presetItems(preset);
    return { ...preset, total: quote(items).total, itemCount: items.length, itemIds: items.map((i) => i.id) };
  });

  return (
    <div className="overflow-hidden">
      <section className="relative border-b border-white/5">
        <div className="hero-glow" aria-hidden />
        <div className="container-x relative z-10 grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <div className="animate-fade-up chip chip-brand">
              <Sparkles size={12} /> Harga komponen 2026
            </div>
            <h1
              className="mt-5 text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl animate-fade-up"
              style={{ animationDelay: '80ms' }}
            >
              Rakit PC impian,
              <br />
              <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-lime-300 bg-clip-text text-transparent">
                tanpa salah komponen.
              </span>
            </h1>
            <p
              className="mt-5 max-w-xl text-[15px] leading-relaxed text-slate-400 animate-fade-up"
              style={{ animationDelay: '160ms' }}
            >
              Pilih CPU AMD atau Intel, VGA NVIDIA atau AMD, lalu lengkapi motherboard, RAM, storage,
              pendingin, dan casing. Simulator kami mengecek socket, tipe DDR, daya PSU, dan ukuran casing
              secara langsung.
            </p>
            <div
              className="mt-8 flex flex-wrap gap-3 animate-fade-up"
              style={{ animationDelay: '240ms' }}
            >
              <Link href="/rakit" className="btn btn-primary">
                Mulai simulasi <ArrowRight size={16} />
              </Link>
              <Link href="/katalog" className="btn btn-ghost">
                Lihat katalog
              </Link>
              <a href="https://wa.me/6281234567890" className="btn btn-dark">
                Konsultasi WhatsApp
              </a>
            </div>
            <div className="mt-9 grid max-w-lg grid-cols-3 gap-4">
              {[
                { value: `${COMPONENTS.length}+`, label: 'Komponen nyata' },
                { value: `${ALL_BRANDS.length}+`, label: 'Merek resmi' },
                { value: '4', label: 'Tier rakitan' },
              ].map((stat, i) => (
                <div
                  key={stat.label}
                  className="animate-fade-up"
                  style={{ animationDelay: `${320 + i * 70}ms` }}
                >
                  <div className="text-2xl font-black text-orange-400">{stat.value}</div>
                  <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative animate-fade-up" style={{ animationDelay: '180ms' }}>
            <div className="absolute -inset-6 rounded-[32px] bg-orange-500/10 blur-3xl animate-glow" aria-hidden />
            <div
              className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-slate-800 to-slate-950 bg-cover bg-center shadow-2xl"
              style={{ backgroundImage: "url('/img/hero.jpg')" }}
              role="img"
              aria-label="PC gaming rakitan dengan pendingin cair dan lampu RGB"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-white/10 bg-black/45 px-4 py-3 backdrop-blur-md">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Sultan build</div>
                  <div className="text-sm font-bold">RTX 5090 · Ryzen 9 9950X3D</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-widest text-slate-400">Total</div>
                  <div className="text-sm font-black text-lime-300">{shortIdr(presets[3].total)}</div>
                </div>
              </div>
            </div>
            <div className="absolute -right-3 top-8 animate-float rounded-2xl border border-white/10 bg-[#0d1421]/90 px-4 py-3 shadow-xl backdrop-blur">
              <div className="flex items-center gap-2 text-xs font-bold text-lime-300">
                <CheckCircle2 size={14} /> Kompatibel
              </div>
              <div className="mt-1 text-[11px] text-slate-400">Socket AM5 · DDR5 · 850W</div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="chip"><Wrench size={12} /> Preset terkurasi</div>
            <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Empat tier, satu standar kualitas</h2>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Mulai dari esports 1080p sampai 4K tanpa kompromi. Setiap preset sudah dicek kompatibilitas
              dan kebutuhan dayanya.
            </p>
          </div>
          <Link href="/rakit" className="text-sm font-bold text-orange-400 hover:text-orange-300">
            Rakit dari nol →
          </Link>
        </Reveal>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {presets.map((preset, i) => (
            <Reveal key={preset.slug} delay={i * 80}>
              <PresetCheckoutCard
                slug={preset.slug}
                name={preset.name}
                tier={preset.tier}
                tagline={preset.tagline}
                image={preset.image}
                itemCount={preset.itemCount}
                total={preset.total}
                itemIds={preset.itemIds}
              />
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-x py-16">
        <Reveal className="panel grid-lines relative overflow-hidden p-8 md:p-12">
          <div className="relative z-10 grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <div className="chip"><Zap size={12} /> Simulator cerdas</div>
              <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
                Pilih bebas. Sistem cek otomatis.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Anda pegang kendali penuh. Setiap pilihan langsung dinilai: socket CPU dan motherboard,
                DDR4 atau DDR5, soket cooler, ukuran casing, sampai watt PSU.
              </p>
              <Link href="/rakit" className="btn btn-primary mt-6">
                Coba simulator <ArrowRight size={16} />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { icon: Cpu, title: 'CPU', text: 'AMD & Intel' },
                { icon: Gauge, title: 'VGA', text: 'NVIDIA & AMD' },
                { icon: CircuitBoard, title: 'Socket', text: 'Cek otomatis' },
                { icon: MemoryStick, title: 'RAM', text: 'DDR4 / DDR5' },
                { icon: Power, title: 'PSU', text: 'Hitung watt' },
                { icon: Box, title: 'Casing', text: 'ATX / mATX' },
              ].map((item) => (
                <div key={item.title} className="panel-soft p-4">
                  <item.icon size={18} className="text-orange-400" />
                  <div className="mt-3 text-xs font-bold">{item.title}</div>
                  <div className="text-[11px] text-slate-500">{item.text}</div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="container-x py-16">
        <Reveal>
          <div className="chip"><Box size={12} /> 18 kategori</div>
          <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Semua yang dibutuhkan satu PC</h2>
        </Reveal>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((cat, i) => {
            const Icon = categoryIcons[cat.key] ?? Box;
            return (
              <Reveal key={cat.key} delay={Math.min(i * 25, 200)}>
                <Link
                  href={`/katalog?kategori=${cat.key}`}
                  className="card-hover flex h-full flex-col gap-2 rounded-xl border border-white/10 bg-[#0d1421]/70 p-4"
                >
                  <Icon size={19} className="text-orange-400" />
                  <span className="text-xs font-bold leading-tight">{cat.short}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">{cat.group}</span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="border-y border-white/5 bg-[#060910] py-10">
        <div className="container-x">
          <p className="mb-6 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">
            {ALL_BRANDS.length} merek tersedia · 2 merek CPU · 2 merek VGA
          </p>
          <div className="marquee">
            <div className="marquee-track gap-3">
              {[...ALL_BRANDS, ...ALL_BRANDS].map((brand, i) => (
                <span
                  key={`${brand}-${i}`}
                  className="whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-bold text-slate-300"
                >
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              title: 'Rakit PC impian',
              text: 'Simulasi rakit, cek kompatibilitas otomatis, dan simpan build ke akun Anda.',
              icon: Sparkles,
              href: '/rakit',
              cta: 'Mulai rakit',
            },
            {
              title: 'Katalog lengkap',
              text: 'Bandingkan komponen CPU, VGA, RAM, dan lainnya dengan harga 2026.',
              icon: CircuitBoard,
              href: '/katalog',
              cta: 'Lihat katalog',
            },
            {
              title: 'Belanja aman',
              text: 'Checkout transfer atau bayar di toko, lalu pantau pesanan dari akun.',
              icon: CheckCircle2,
              href: '/login',
              cta: 'Masuk akun',
            },
          ].map((role, i) => (
            <Reveal key={role.title} delay={i * 80}>
              <div className="panel card-hover h-full p-6">
                <role.icon size={22} className="text-orange-400" />
                <h3 className="mt-4 text-base font-black">{role.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{role.text}</p>
                <Link href={role.href} className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-orange-400">
                  {role.cta} <ArrowRight size={13} />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-x py-16">
        <Reveal className="text-center">
          <div className="chip"><Sparkles size={12} /> Kata pelanggan</div>
          <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Mereka sudah rakit di JuraganPC</h2>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { name: 'Rina K.', build: 'High End AM5', text: 'Simulatornya membantu. Socket dan RAM langsung dicek, jadi tidak salah beli.' },
            { name: 'Andi P.', build: 'Low End Esports', text: 'Budget 11 juta dapat PC 1080p kencang. Staff bantu pilih PSU yang aman.' },
            { name: 'Dimas S.', build: 'Sultan 4K', text: 'Invoice PDF rapi, refund cepat, dan stok gudang terlihat jelas.' },
          ].map((item, i) => (
            <Reveal key={item.name} delay={i * 70}>
              <figure className="panel h-full p-5">
                <div className="text-amber-300">★★★★★</div>
                <blockquote className="mt-2 text-sm leading-relaxed text-slate-300">“{item.text}”</blockquote>
                <figcaption className="mt-4 text-[11px] text-slate-500">
                  <span className="font-bold text-slate-200">{item.name}</span> · {item.build}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-x pb-4">
        <Reveal className="relative overflow-hidden rounded-3xl border border-orange-500/25 bg-gradient-to-br from-orange-500/15 via-[#0d1421] to-[#0d1421] p-8 md:p-12">
          <div className="relative z-10 max-w-2xl">
            <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Bingung mulai dari mana?</h2>
            <p className="mt-2 text-sm text-slate-400">
              Kirim budget dan kebutuhan Anda. Tim JuraganPC bantu susun rakitan paling optimal.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="https://wa.me/6281234567890" className="btn btn-primary">
                Chat WhatsApp
              </a>
              <Link href="/rakit?preset=mid-end" className="btn btn-ghost">
                Lihat preset mid end
              </Link>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />
        </Reveal>
      </section>
    </div>
  );
}
