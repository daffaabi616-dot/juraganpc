import Link from 'next/link';
import { MessageCircle, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { NewsletterForm } from '@/components/newsletter-form';
import { FontSizeControl } from '@/components/font-size-control';
import { TEXT, type Lang } from '@/lib/i18n-text';

export function Footer({ lang = 'id' }: { lang?: Lang }) {
  const t = TEXT[lang];
  return (
    <footer className="mt-24 border-t border-white/10 bg-[#060910]">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="text-lg font-black">
            Juragan<span className="text-orange-400">PC</span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">{t.footerBlurb}</p>
          <div className="mt-5 max-w-sm">
            <NewsletterForm />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="chip"><ShieldCheck size={12} /> {t.warranty}</span>
            <span className="chip"><Truck size={12} /> {t.shipping}</span>
            <span className="chip"><Wallet size={12} /> {t.payment}</span>
          </div>
        </div>
        <div>
          <div className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">{t.shop}</div>
          <ul className="space-y-2 text-sm text-slate-300">
            <li><Link href="/katalog">{t.catalogLink}</Link></li>
            <li><Link href="/rakit">{t.buildLink}</Link></li>
            <li><Link href="/rakit?preset=mid-end">{t.presetLink}</Link></li>
            <li><Link href="/wishlist">{t.wishlist}</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">{t.help}</div>
          <ul className="space-y-2 text-sm text-slate-300">
            <li>
              <a href="https://wa.me/6281234567890" className="inline-flex items-center gap-2">
                <MessageCircle size={14} /> {t.whatsapp}
              </a>
            </li>
            <li><Link href="/informasi/faq">FAQ</Link></li>
            <li><Link href="/informasi/garansi">Garansi</Link></li>
            <li><Link href="/informasi/pengiriman">Pengiriman</Link></li>
            <li><Link href="/informasi/panduan-rakit">Panduan rakit</Link></li>
            <li><Link href="/login">{t.loginLink}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5 py-5">
        <div className="container-x flex flex-col gap-2 text-xs text-slate-500 md:flex-row md:items-center md:justify-between">
          <span>{t.copyright}</span>
          <div className="flex flex-wrap items-center gap-4">
            <FontSizeControl />
            <span>Next.js 16 · NestJS 12 · Supabase siap</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
