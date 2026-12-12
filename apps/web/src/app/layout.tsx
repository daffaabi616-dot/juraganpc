import type { Metadata } from 'next';
import { getLang } from '@/lib/i18n';
import './globals.css';

export const metadata: Metadata = {
  title: 'JuraganPC — Rakit PC Impian 2026',
  description:
    'Toko komputer dan simulator rakit PC dengan harga 2026. Pilih CPU AMD atau Intel, VGA NVIDIA atau AMD, dan cek kompatibilitas otomatis.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}