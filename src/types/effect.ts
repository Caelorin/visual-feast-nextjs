export type EffectType = 'particles' | 'fluid' | 'neon';

export interface EffectItem {
  id: string;
  name: string;
  type: EffectType;
  config: {
    speed: number;
    density: number;
    hue: number;
    intensity: number;
  };
  preview: string;
  updated_at: string;
}
