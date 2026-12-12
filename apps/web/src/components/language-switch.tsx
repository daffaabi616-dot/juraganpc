'use client';

import { useRouter } from 'next/navigation';
import { Languages } from 'lucide-react';
import { LANG_COOKIE, type Lang } from '@/lib/i18n-text';

export function LanguageSwitch({ lang }: { lang: Lang }) {
  const router = useRouter();

  function change(next: Lang) {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <div className="flex items-center gap-1 rounded-lg border border-white/10 p-0.5" role="group" aria-label="Language / Bahasa">
      <Languages size={13} className="ml-1 text-slate-500" />
      {(['id', 'en'] as Lang[]).map((code) => (
        <button
          key={code}
          onClick={() => change(code)}
          aria-pressed={lang === code}
          className={`rounded-md px-1.5 py-1 text-[10px] font-bold uppercase ${
            lang === code ? 'bg-orange-500/20 text-orange-300' : 'text-slate-400 hover:text-white'
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}