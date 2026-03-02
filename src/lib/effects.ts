import { supabaseServer } from '@/lib/supabaseServer';
import { EffectItem } from '@/types/effect';

export async function getEffects(): Promise<EffectItem[]> {
  const { data, error } = await supabaseServer
    .from('effects')
    .select('id,name,type,config,preview,updated_at')
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load effects: ${error.message}`);
  }

  return (data || []) as EffectItem[];
}
