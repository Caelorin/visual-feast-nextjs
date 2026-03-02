'use client';

import { EffectItem } from '@/types/effect';
import { useEffect, useMemo, useRef, useState } from 'react';

type Props = { effects: EffectItem[] };

type Particle = { x: number; y: number; vx: number; vy: number; r: number };

export function VisualFeastClient({ effects }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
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
    const canvas = canvasRef.current;
    if (!canvas || !current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = Math.max(600, window.innerHeight - 120);
      const n = Math.max(50, Math.floor((current.config.density || 1) * 120));
      particlesRef.current = new Array(n).fill(0).map(() => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        r: Math.random() * 2.5 + 0.6,
      }));
    };

    const drawParticles = () => {
      ctx.fillStyle = 'rgba(6,8,18,0.22)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const hue = current.config.hue;
      for (const p of particlesRef.current) {
        p.x += p.vx * current.config.speed;
        p.y += p.vy * current.config.speed;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        const glow = 0.3 + Math.abs(Math.sin(t / 40 + p.x * 0.01));
        ctx.beginPath();
        ctx.fillStyle = `hsla(${hue},100%,70%,${glow})`;
        ctx.shadowBlur = 18;
        ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
        ctx.arc(p.x, p.y, p.r * current.config.intensity, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawFluid = () => {
      ctx.fillStyle = 'rgba(4,4,16,0.18)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const hue = current.config.hue;
      const bands = Math.floor(8 + current.config.density * 20);
      for (let i = 0; i < bands; i++) {
        ctx.beginPath();
        const yBase = (i / bands) * canvas.height;
        for (let x = 0; x <= canvas.width; x += 8) {
          const noise = Math.sin(x * 0.008 + t * 0.03 + i) * 40 * current.config.intensity;
          const y = yBase + noise + Math.cos(i + t * 0.01) * 20;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `hsla(${hue + i * 4}, 90%, 60%, 0.22)`;
        ctx.lineWidth = 1.2 + current.config.speed;
        ctx.shadowBlur = 14;
        ctx.shadowColor = `hsla(${hue + 30},100%,60%,0.55)`;
        ctx.stroke();
      }
    };

    const drawNeon = () => {
      ctx.fillStyle = 'rgba(2, 2, 14, 0.28)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const rays = Math.floor(80 + current.config.density * 120);
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + t * 0.003 * current.config.speed;
        const len = 100 + Math.sin(t * 0.03 + i) * 80 * current.config.intensity + Math.random() * 120;
        const x = cx + Math.cos(ang) * len;
        const y = cy + Math.sin(ang) * len;
        const hue = current.config.hue + Math.sin(i + t * 0.02) * 40;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.strokeStyle = `hsla(${hue},100%,65%,0.4)`;
        ctx.lineWidth = 0.5 + (i % 5 === 0 ? 2 : 0.8);
        ctx.shadowBlur = 18;
        ctx.shadowColor = `hsla(${hue},100%,60%,0.9)`;
        ctx.stroke();
      }
    };

    const loop = () => {
      if (playing) {
        t += 1;
        if (current.type === 'particles') drawParticles();
        else if (current.type === 'fluid') drawFluid();
        else drawNeon();
      }
      raf = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener('resize', resize);
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [current, playing]);

  if (!current) {
    return <main className="empty">No effects found. Please seed Supabase.</main>;
  }

  return (
    <main className="vf-root">
      <header className="vf-panel">
        <h1>Visual Feast</h1>
        <p>世界级视觉盛宴 · Supabase 动态驱动</p>
        <div className="vf-meta">粒子 {stats.particles || 0} · 流体 {stats.fluid || 0} · 霓虹 {stats.neon || 0}</div>
      </header>

      <section className="vf-controls">
        <button onClick={() => setPlaying((v) => !v)}>{playing ? '暂停' : '播放'}</button>
        <button onClick={() => setCurrentIndex((i) => (i - 1 + effects.length) % effects.length)}>上一个</button>
        <button onClick={() => setCurrentIndex((i) => (i + 1) % effects.length)}>下一个</button>
        <span className="vf-now">正在播放：{current.name}</span>
      </section>

      <section className="vf-grid">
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
      </section>

      <canvas ref={canvasRef} className="vf-canvas" />
    </main>
  );
}
