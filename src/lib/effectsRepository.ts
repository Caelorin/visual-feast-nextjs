import { defaultEffects } from '@/lib/defaultEffects';
import { getSupabaseServerClient } from '@/lib/supabaseServer';
import { EffectItem } from '@/types/effect';

export async function getEffects(): Promise<EffectItem[]> {
  const client = getSupabaseServerClient();

  if (!client) {
    return defaultEffects;
  }

  const { data, error } = await client
    .from('effects')
    .select('id,name,type,config,preview,updated_at')
    .order('updated_at', { ascending: false })
    .limit(30);

  if (error) {
    console.error('[effectsRepository] supabase query failed, fallback to defaults:', error.message);
    return defaultEffects;
  }

  if (!data || data.length === 0) {
    return defaultEffects;
  }

  return data as EffectItem[];
}
