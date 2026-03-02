import Link from 'next/link';
import { getEffects } from '@/lib/effects';
import { VisualFeastClient } from '@/app/visual-feast-client';

export const revalidate = 0;

export default async function EffectPlaybackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const effects = await getEffects();

  return (
    <>
      <div style={{ maxWidth: 1480, margin: '20px auto 0', padding: '0 28px' }}>
        <Link href="/" style={{ color: '#9fe7ff', textDecoration: 'none' }}>← 返回首页控制台</Link>
      </div>
      <VisualFeastClient effects={effects} initialEffectId={id} />
    </>
  );
}
