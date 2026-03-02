import { getEffects } from '@/lib/effectsRepository';
import { VisualFeastClient } from './visual-feast-client';

export const revalidate = 0;

export default async function Home() {
  const effects = await getEffects();

  return <VisualFeastClient effects={effects} />;
}
