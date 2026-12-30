import { useEffect, useRef } from 'react';
import { ANIMATION_CONFIG, useIsMobile, useReducedMotion } from '../../config/animations';

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface AmbientParticlesProps {
  className?: string;
  tint?: string;
}

export function AmbientParticles({ className = '', tint = 'rgba(247, 245, 234, 0.7)' }: AmbientParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const count = isMobile ? ANIMATION_CONFIG.particles.mobilePollen : ANIMATION_CONFIG.particles.desktopPollen;
    const particles: Particle[] = [];

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    }

    resize();
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2.2,
        vx: 0.12 + Math.random() * 0.25,
        vy: -0.18 + Math.random() * 0.12,
        alpha: 0.25 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      });
    }

    let frame = 0;
    function tick() {
      if (!ctx) return;
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      frame += 0.015;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(frame + p.phase) * 0.15;
        p.y += p.vy + Math.cos(frame + p.phase) * 0.1;

        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        const flicker = 0.65 + 0.35 * Math.sin(frame * 1.4 + p.phase);
        ctx.globalAlpha = p.alpha * flicker;
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reduced, isMobile, tint]);

  if (reduced) return null;

  return <canvas ref={canvasRef} className={`pointer-events-none ${className}`} aria-hidden="true" />;
}
