import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { FloatingCart } from '@/components/floating-cart';
import { getSession } from '@/lib/api';
import { getLang } from '@/lib/i18n';
import { AutoTranslate } from '@/components/auto-translate';

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [user, lang] = await Promise.all([getSession(), getLang()]);
  return (
    <>
      <Navbar user={user} lang={lang} />
      <AutoTranslate lang={lang} />
      <main>{children}</main>
      <Footer lang={lang} />
      <FloatingCart />
    </>
  );
}