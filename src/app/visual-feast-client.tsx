'use client';

import { EffectItem } from '@/types/effect';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

type Props = { effects: EffectItem[]; initialEffectId?: string };

type PerfLevel = 'low' | 'medium' | 'high';

type Particle = { x: number; y: number; vx: number; vy: number; r: number; seed: number };

type PerfState = {
  fps: number;
  level: PerfLevel;
  auto: boolean;
  isReducedMotion: boolean;
  dpr: number;
  qualityScale: number;
};

const PERF_PRESET: Record<PerfLevel, { particleScale: number; step: number; alphaTrail: number; maxDpr: number; targetFps: number }> = {
  low: { particleScale: 0.45, step: 16, alphaTrail: 0.34, maxDpr: 1, targetFps: 34 },
  medium: { particleScale: 0.72, step: 12, alphaTrail: 0.26, maxDpr: 1.35, targetFps: 44 },
  high: { particleScale: 1, step: 8, alphaTrail: 0.2, maxDpr: 2, targetFps: 56 },
};

function fmtLevel(level: PerfLevel) {
  return level === 'low' ? '低' : level === 'medium' ? '中' : '高';
}

export function VisualFeastClient({ effects, initialEffectId }: Props) {
  const initialIndex = useMemo(() => {
    if (!initialEffectId) return 0;
    const idx = effects.findIndex((e) => e.id === initialEffectId);
    return idx >= 0 ? idx : 0;
  }, [effects, initialEffectId]);

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [playing, setPlaying] = useState(true);
  const [perfLevel, setPerfLevel] = useState<PerfLevel>('high');
  const [autoPerf, setAutoPerf] = useState(true);
  const [perf, setPerf] = useState<PerfState>({
    fps: 0,
    level: 'high',
    auto: true,
    isReducedMotion: false,
    dpr: 1,
    qualityScale: 1,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);

  const current = effects[currentIndex] ?? effects[0];

  const stats = useMemo(() => {
    const byType = effects.reduce<Record<string, number>>((acc, e) => {
      acc[e.type] = (acc[e.type] || 0) + 1;
      return acc;
    }, {});
    return byType;
  }, [effects]);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex]);

  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      if (m.matches) {
        setPerfLevel('low');
        setAutoPerf(false);
      }
      setPerf((p) => ({ ...p, isReducedMotion: m.matches }));
    };
    apply();
    m.addEventListener('change', apply);
    return () => m.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !current) return;
    const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    let frameCount = 0;
    let lastFpsTs = performance.now();
    let lastFrameTs = 0;
    let hidden = document.hidden;

    let level = perfLevel;
    let preset = PERF_PRESET[level];
    let qualityScale = level === 'high' ? 1 : level === 'medium' ? 0.88 : 0.74;

    const setLevel = (next: PerfLevel) => {
      level = next;
      preset = PERF_PRESET[next];
      qualityScale = next === 'high' ? 1 : next === 'medium' ? 0.88 : 0.74;
      resize();
      setPerf((p) => ({
        ...p,
        level: next,
        auto: autoPerf,
        qualityScale,
      }));
    };

    const resize = () => {
      const cssWidth = Math.floor(window.innerWidth);
      const cssHeight = Math.max(560, Math.floor(window.innerHeight * 0.62));
      const dpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);

      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      canvas.width = Math.floor(cssWidth * dpr * qualityScale);
      canvas.height = Math.floor(cssHeight * dpr * qualityScale);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale((dpr * qualityScale), (dpr * qualityScale));

      const baseDensity = Math.max(42, Math.floor((current.config.density || 1) * 105));
      const count = Math.floor(baseDensity * preset.particleScale);
      particlesRef.current = new Array(count).fill(0).map(() => ({
        x: Math.random() * cssWidth,
        y: Math.random() * cssHeight,
        vx: (Math.random() - 0.5) * 1.1,
        vy: (Math.random() - 0.5) * 1.1,
        r: Math.random() * 2.2 + 0.5,
        seed: Math.random() * Math.PI * 2,
      }));

      setPerf((p) => ({ ...p, dpr, qualityScale }));
    };

    const clearTrail = (alpha: number) => {
      ctx.fillStyle = `rgba(4, 6, 14, ${alpha})`;
      ctx.fillRect(0, 0, window.innerWidth, Math.max(560, window.innerHeight * 0.62));
    };

    const drawParticles = () => {
      clearTrail(preset.alphaTrail);
      const hue = current.config.hue;
      ctx.shadowBlur = level === 'high' ? 10 : level === 'medium' ? 7 : 4;
      for (const p of particlesRef.current) {
        p.x += p.vx * current.config.speed;
        p.y += p.vy * current.config.speed;

        if (p.x < 0 || p.x > window.innerWidth) p.vx *= -1;
        if (p.y < 0 || p.y > Math.max(560, window.innerHeight * 0.62)) p.vy *= -1;

        const glow = 0.25 + Math.abs(Math.sin(t * 0.03 + p.seed));
        ctx.beginPath();
        ctx.fillStyle = `hsla(${hue}, 95%, 70%, ${Math.min(0.72, glow)})`;
        ctx.shadowColor = `hsla(${hue}, 95%, 64%, .8)`;
        ctx.arc(p.x, p.y, p.r * current.config.intensity, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    };

    const drawFluid = () => {
      clearTrail(preset.alphaTrail + 0.06);
      const hue = current.config.hue;
      const bands = Math.floor((7 + current.config.density * 14) * preset.particleScale);
      for (let i = 0; i < bands; i++) {
        ctx.beginPath();
        const yBase = (i / bands) * Math.max(560, window.innerHeight * 0.62);
        for (let x = 0; x <= window.innerWidth; x += preset.step) {
          const waveA = Math.sin(x * 0.007 + t * 0.018 + i * 0.25) * 24 * current.config.intensity;
          const waveB = Math.cos(x * 0.004 + t * 0.012 + i) * 10;
          const y = yBase + waveA + waveB;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `hsla(${hue + i * 5}, 92%, 64%, 0.2)`;
        ctx.lineWidth = level === 'high' ? 1.3 : 1;
        ctx.stroke();
      }
    };

    const drawNeon = () => {
      clearTrail(preset.alphaTrail + 0.05);
      const cx = window.innerWidth / 2;
      const cy = Math.max(560, window.innerHeight * 0.62) / 2;
      const rays = Math.floor((62 + current.config.density * 80) * preset.particleScale);

      ctx.shadowBlur = level === 'high' ? 12 : 7;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + t * 0.002 * current.config.speed;
        const len = 80 + Math.sin(t * 0.02 + i * 0.16) * 58 * current.config.intensity;
        const x = cx + Math.cos(ang) * len;
        const y = cy + Math.sin(ang) * len;
        const hue = current.config.hue + Math.sin(i + t * 0.02) * 35;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.strokeStyle = `hsla(${hue}, 96%, 66%, 0.32)`;
        ctx.lineWidth = i % 6 === 0 ? 1.6 : 0.8;
        ctx.shadowColor = `hsla(${hue}, 96%, 64%, 0.8)`;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    };

    const handleVisibility = () => {
      hidden = document.hidden;
    };

    const maybeAutoDowngrade = (fpsNow: number) => {
      if (!autoPerf) return;
      if (fpsNow < 28 && level !== 'low') setLevel(level === 'high' ? 'medium' : 'low');
      if (fpsNow < 22 && level !== 'low') setLevel('low');
      if (fpsNow > 53 && level === 'low') setLevel('medium');
      if (fpsNow > 57 && level === 'medium') setLevel('high');
    };

    const loop = (ts: number) => {
      raf = requestAnimationFrame(loop);
      if (!playing || hidden) return;

      if (lastFrameTs && ts - lastFrameTs < 1000 / preset.targetFps) return;
      const delta = lastFrameTs ? ts - lastFrameTs : 16;
      lastFrameTs = ts;
      t += delta * 0.06;

      if (current.type === 'particles') drawParticles();
      else if (current.type === 'fluid') drawFluid();
      else drawNeon();

      frameCount += 1;
      if (ts - lastFpsTs >= 1000) {
        const fpsNow = Math.round((frameCount * 1000) / (ts - lastFpsTs));
        setPerf((p) => ({ ...p, fps: fpsNow, level, auto: autoPerf }));
        maybeAutoDowngrade(fpsNow);
        frameCount = 0;
        lastFpsTs = ts;
      }
    };

    setLevel(perfLevel);
    resize();

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [current, playing, perfLevel, autoPerf]);

  if (!current) {
    return <main className="empty">No effects found. Please seed Supabase.</main>;
  }

  return (
    <main className="vf-root">
      <section className="vf-hero">
        <div className="vf-hero-copy">
          <p className="vf-kicker">VISUAL FEAST / Realtime Canvas Lab</p>
          <h1>更流畅的视觉盛宴</h1>
          <p className="vf-sub">保留 Supabase 动态特效数据源，重做高性能渲染与交互语言。低端本也能顺滑。</p>
        </div>
        <div className="vf-hero-status">
          <div className="vf-pill">FPS {perf.fps || '--'}</div>
          <div className="vf-pill">档位 {fmtLevel(perf.level)}</div>
          <div className="vf-pill">DPR {perf.dpr.toFixed(2)}</div>
        </div>
      </section>

      <section className="vf-toolbar">
        <div className="vf-actions">
          <button onClick={() => setPlaying((v) => !v)}>{playing ? '暂停渲染' : '恢复渲染'}</button>
          <button onClick={() => setCurrentIndex((i) => (i - 1 + effects.length) % effects.length)}>上一个</button>
          <button onClick={() => setCurrentIndex((i) => (i + 1) % effects.length)}>下一个</button>
        </div>

        <div className="vf-levels" role="group" aria-label="性能档位">
          <button className={perfLevel === 'low' ? 'active' : ''} onClick={() => { setAutoPerf(false); setPerfLevel('low'); }}>低</button>
          <button className={perfLevel === 'medium' ? 'active' : ''} onClick={() => { setAutoPerf(false); setPerfLevel('medium'); }}>中</button>
          <button className={perfLevel === 'high' ? 'active' : ''} onClick={() => { setAutoPerf(false); setPerfLevel('high'); }}>高</button>
          <button
            className={autoPerf ? 'active auto' : 'auto'}
            onClick={() => {
              setAutoPerf((v) => {
                const next = !v;
                if (next) setPerfLevel('high');
                return next;
              });
            }}
          >
            {autoPerf ? '自动降级中' : '启用自动降级'}
          </button>
        </div>
      </section>

      <section className="vf-layout">
        <aside className="vf-selector">
          <h2>特效选择器</h2>
          <div className="vf-grid">
            {effects.map((e, idx) => (
              <button
                key={e.id}
                className={`vf-card ${idx === currentIndex ? 'active' : ''}`}
                onClick={() => setCurrentIndex(idx)}
              >
                <strong>{e.name}</strong>
                <small>{e.type}</small>
                <span>{e.preview}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="vf-canvas-wrap">
          <canvas ref={canvasRef} className="vf-canvas" />
          <div className="vf-now">正在播放：{current.name}</div>
        </section>

        <aside className="vf-panel">
          <h2>参数面板</h2>
          <Link className="vf-play-link" href={`/effects/${current.id}`}>进入特效播放页 ↗</Link>
          <ul>
            <li>速度 Speed: <b>{current.config.speed.toFixed(2)}</b></li>
            <li>密度 Density: <b>{current.config.density.toFixed(2)}</b></li>
            <li>色相 Hue: <b>{current.config.hue}</b></li>
            <li>强度 Intensity: <b>{current.config.intensity.toFixed(2)}</b></li>
          </ul>
          <div className="vf-stats">粒子 {stats.particles || 0} · 流体 {stats.fluid || 0} · 霓虹 {stats.neon || 0}</div>
        </aside>
      </section>

      <section className="vf-footnote">
        <h3>性能状态条</h3>
        <div className="vf-performance-bar">
          <span style={{ width: `${Math.min(100, (perf.fps / 60) * 100)}%` }} />
        </div>
        <p>说明区：后台 Tab 自动暂停渲染；低 FPS 自动降档，优先保证流畅与首屏响应。</p>
      </section>
    </main>
  );
}
