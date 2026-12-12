import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'JuraganPC Panel',
  description: 'Panel operasional toko JuraganPC untuk staff dan owner.',
};

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#050b16]">{children}</div>;
}