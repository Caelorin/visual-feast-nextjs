import { EffectItem } from '@/types/effect';

const now = new Date().toISOString();

export const defaultEffects: EffectItem[] = [
  {
    id: 'demo-particles',
    name: 'Aurora Particles',
    type: 'particles',
    config: { speed: 1.05, density: 0.9, hue: 200, intensity: 1 },
    preview: 'Nebula-like particle field',
    updated_at: now,
  },
  {
    id: 'demo-fluid',
    name: 'Liquid Waves',
    type: 'fluid',
    config: { speed: 0.95, density: 0.85, hue: 280, intensity: 1.1 },
    preview: 'Layered fluid motion',
    updated_at: now,
  },
  {
    id: 'demo-neon',
    name: 'Neon Pulse',
    type: 'neon',
    config: { speed: 1.15, density: 0.8, hue: 320, intensity: 1.15 },
    preview: 'Radial neon beams',
    updated_at: now,
  },
];
