import { MockPay } from '@/components/mock-pay';

export default async function MockPaymentPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <div className="container-x py-16">
      <MockPay code={code} />
    </div>
  );
}
