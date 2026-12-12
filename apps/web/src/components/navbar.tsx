'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Cpu, LogIn, Menu, Search, UserRound, X } from 'lucide-react';
import type { SessionUser } from '@/lib/api';
import { TEXT, type Lang } from '@/lib/i18n-text';
import { LanguageSwitch } from './language-switch';

export function Navbar({ user, lang = 'id' }: { user: SessionUser | null; lang?: Lang }) {
  const t = TEXT[lang];
  const links = [
    { href: '/', label: t.nav.home },
    { href: '/katalog', label: t.nav.catalog },
    { href: '/rakit', label: t.nav.build },
    { href: '/informasi', label: t.nav.info },
  ];
  const [open, setOpen] = useState(false);
  const staff = user && (user.role === 'staff' || user.role === 'owner');

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070b12]/80 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-[#190c01] shadow-lg shadow-orange-500/20">
            <Cpu size={19} strokeWidth={2.5} />
          </span>
          <span className="text-[15px] font-black tracking-tight">
            Juragan<span className="text-orange-400">PC</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label={t.menu}>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <form action="/katalog" className="hidden items-center gap-2 lg:flex" role="search">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              name="q"
              placeholder={t.search}
              aria-label="Pencarian global"
              className="field !w-44 !py-1.5 !pl-8 !text-xs"
            />
          </div>
        </form>

        <div className="hidden items-center gap-2 md:flex">
          <LanguageSwitch lang={lang} />
          {!staff ? (
            <Link href={user ? '/akun' : '/login'} className="btn btn-primary !py-2 !text-[13px]">
              {user ? <><UserRound size={15} /> {t.account}</> : <><LogIn size={15} /> {t.login}</>}
            </Link>
          ) : null}
        </div>
        <div className="md:hidden">
          <LanguageSwitch lang={lang} />
        </div>

        <div className="lg:hidden">
          <button
            className="btn btn-ghost !p-2"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-white/10 bg-[#070b12] px-5 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Navigasi seluler">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
            {!staff ? (
              <Link
                href={user ? '/akun' : '/login'}
                onClick={() => setOpen(false)}
                className="btn btn-primary mt-2"
              >
                {user ? t.account : t.loginLink}
              </Link>
            ) : null}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
