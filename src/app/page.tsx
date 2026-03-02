import { VisualFeastClient } from './visual-feast-client';
import { getEffects } from '@/lib/effects';

export const revalidate = 0;

export default async function Home() {
  const effects = await getEffects();

  return <VisualFeastClient effects={effects} />;
}
