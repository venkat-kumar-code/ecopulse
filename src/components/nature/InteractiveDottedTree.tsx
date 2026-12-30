import { useEffect, useRef } from 'react';
import { useIsMobile, useReducedMotion } from '../../config/animations';

interface DotParticle {
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
  kind: 'trunk' | 'canopy' | 'sunlit';
  appearThreshold: number;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

const CANOPY_COLORS = ['#245A3B', '#3A7D52', '#4F9660', '#65A765', '#8FC486', '#B9D9A8'];
const TRUNK_COLORS = ['#806447', '#9B7B58', '#6D5038', '#C4A882'];

function buildTreeParticles(count: number): DotParticle[] {
  const dots: DotParticle[] = [];

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Brown trunk & spreading roots (~16%)
  const trunkCount = Math.floor(count * 0.16);
  for (let i = 0; i < trunkCount; i++) {
    const t = rand();
    const y = 0.9 - t * 0.44;
    const width = (1 - t * 0.62) * 0.085 + (t < 0.14 ? (0.14 - t) * 0.8 : 0);
    const sway = Math.sin(t * Math.PI * 1.4) * 0.015;
    const x = 0.5 + sway + (rand() - 0.5) * width;
    dots.push({
      hx: x,
      hy: y,
      x,
      y,
      vx: 0,
      vy: 0,
      r: 1.6 + rand() * 1.9,
      color: TRUNK_COLORS[Math.floor(rand() * TRUNK_COLORS.length)],
      phase: rand() * Math.PI * 2,
      kind: 'trunk',
      appearThreshold: Math.max(0, Math.min(1, (0.92 - y) / 0.8)),
    });
  }

  // 2. Primary branch arcs (~10%)
  const branches = [
    { x0: 0.5, y0: 0.56, cx: 0.38, cy: 0.48, x1: 0.25, y1: 0.42 },
    { x0: 0.51, y0: 0.52, cx: 0.63, cy: 0.45, x1: 0.76, y1: 0.39 },
    { x0: 0.49, y0: 0.49, cx: 0.42, cy: 0.35, x1: 0.34, y1: 0.26 },
    { x0: 0.51, y0: 0.47, cx: 0.59, cy: 0.33, x1: 0.66, y1: 0.24 },
  ];
  const branchDots = Math.floor(count * 0.1);
  for (let i = 0; i < branchDots; i++) {
    const b = branches[i % branches.length];
    const t = rand();
    const omt = 1 - t;
    const x = omt * omt * b.x0 + 2 * omt * t * b.cx + t * t * b.x1 + (rand() - 0.5) * 0.016;
    const y = omt * omt * b.y0 + 2 * omt * t * b.cy + t * t * b.y1 + (rand() - 0.5) * 0.016;
    dots.push({
      hx: x,
      hy: y,
      x,
      y,
      vx: 0,
      vy: 0,
      r: 1.4 + rand() * 1.5,
      color: rand() > 0.3 ? '#806447' : '#65A765',
      phase: rand() * Math.PI * 2,
      kind: 'trunk',
      appearThreshold: Math.max(0, Math.min(1, (0.92 - y) / 0.8)),
    });
  }

  // 3. Multi-cluster green canopy (~74%)
  const clusters = [
    { cx: 0.5, cy: 0.24, rx: 0.19, ry: 0.13 },
    { cx: 0.32, cy: 0.34, rx: 0.15, ry: 0.11 },
    { cx: 0.69, cy: 0.33, rx: 0.16, ry: 0.12 },
    { cx: 0.24, cy: 0.44, rx: 0.12, ry: 0.09 },
    { cx: 0.77, cy: 0.43, rx: 0.12, ry: 0.09 },
    { cx: 0.42, cy: 0.18, rx: 0.12, ry: 0.09 },
    { cx: 0.59, cy: 0.19, rx: 0.12, ry: 0.09 },
  ];

  const remaining = count - dots.length;
  for (let i = 0; i < remaining; i++) {
    const c = clusters[Math.floor(rand() * clusters.length)];
    const angle = rand() * Math.PI * 2;
    const radius = Math.sqrt(rand());
    const x = c.cx + Math.cos(angle) * c.rx * radius;
    const y = c.cy + Math.sin(angle) * c.ry * radius;
    const sunlit = y < 0.27 && rand() > 0.35;
    dots.push({
      hx: x,
      hy: y,
      x,
      y,
      vx: 0,
      vy: 0,
      r: 1.5 + rand() * 2.5,
      color: sunlit
        ? rand() > 0.4 ? '#B9D9A8' : '#E7F3D8'
        : CANOPY_COLORS[Math.floor(rand() * CANOPY_COLORS.length)],
      phase: rand() * Math.PI * 2,
      kind: sunlit ? 'sunlit' : 'canopy',
      appearThreshold: Math.max(0, Math.min(1, (0.92 - y) / 0.8)),
    });
  }

  return dots;
}

/**
 * Compact brown-trunk dotted tree on the right side of the hero.
 * Reacts smoothly to ripples made by cursor movement and clicks.
 */
export function InteractiveDottedTree({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particleCount = isMobile ? 380 : 760;
    const particles = buildTreeParticles(particleCount);
    const ripples: RippleWave[] = [];

    let width = 380;
    let height = 340;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let inView = true;
    let rafId = 0;
    let time = 0;
    let lastTrailTime = 0;
    const loadStart = performance.now();

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = Math.max(240, rect.width || 380);
      height = Math.max(220, rect.height || 340);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawnRipple(clientX: number, clientY: number, strong = false) {
      if (!canvas || reduced) return;
      const rect = canvas.getBoundingClientRect();
      ripples.push({
        x: clientX - rect.left,
        y: clientY - rect.top,
        radius: 2,
        maxRadius: strong ? Math.max(width, height) * 1.65 : Math.max(width, height) * 1.15,
        alpha: strong ? 0.65 : 0.42,
      });
      if (ripples.length > 8) ripples.shift();
    }

    function onPointerMove(e: PointerEvent) {
      const now = performance.now();
      if (now - lastTrailTime > 120) {
        lastTrailTime = now;
        spawnRipple(e.clientX, e.clientY, false);
      }
    }

    function onClick(e: MouseEvent) {
      spawnRipple(e.clientX, e.clientY, true);
    }

    function drawFrame(now = performance.now()) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      // Slow bottom-to-top growth on screen load (~3.4s)
      const growthProgress = reduced ? 1.25 : Math.min(1.25, (now - loadStart) / 3400);

      // Update & draw expanding ripple rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i];
        rip.radius += 7.2;
        rip.alpha = Math.max(0, rip.alpha * 0.975);

        ctx.strokeStyle = `rgba(185, 217, 168, ${rip.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.stroke();

        if (rip.radius >= rip.maxRadius || rip.alpha < 0.02) {
          ripples.splice(i, 1);
        }
      }

      const spring = 0.08;
      const damping = 0.83;

      for (const p of particles) {
        const reveal = Math.max(0, Math.min(1, (growthProgress - p.appearThreshold) / 0.24));
        if (reveal <= 0.01) continue;

        const homeX = p.hx * width;
        const homeY = p.hy * height;
        let px = p.x * width;
        let py = p.y * height;

        if (!reduced) {
          const sway = p.kind === 'trunk' ? 0.5 : 2.2;
          const targetX = homeX + Math.sin(time * 0.9 + p.phase) * sway;
          const targetY = homeY + Math.cos(time * 0.7 + p.phase) * (sway * 0.5);

          for (const rip of ripples) {
            const dx = px - rip.x;
            const dy = py - rip.y;
            const dist = Math.hypot(dx, dy);
            const band = Math.abs(dist - rip.radius);
            if (band < 48 && dist > 0.1) {
              const force = (1 - band / 48) * rip.alpha * 7.5;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          p.vx += (targetX - px) * spring;
          p.vy += (targetY - py) * spring;
          p.vx *= damping;
          p.vy *= damping;
          px += p.vx;
          py += p.vy;
          p.x = px / width;
          p.y = py / height;
        } else {
          px = homeX;
          py = homeY;
        }

        const shimmer =
          p.kind === 'sunlit' && !reduced
            ? 0.8 + 0.2 * Math.sin(time * 2 + p.phase)
            : p.kind === 'trunk'
            ? 0.88
            : 0.92;

        ctx.globalAlpha = shimmer * reveal;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.r * (0.45 + 0.55 * reveal), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function loop(now: number) {
      if (!document.hidden && inView) {
        time += 0.02;
        drawFrame(now);
      }
      if (!reduced) {
        rafId = requestAnimationFrame(loop);
      }
    }

    resize();
    drawFrame(loadStart);

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
          }, { threshold: 0.05 })
        : null;
    observer?.observe(canvas);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onClick, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    if (!reduced) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
    };
  }, [reduced, isMobile]);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full select-none ${className}`}
      role="img"
      aria-label="Interactive dotted tree with brown trunk and green canopy reacting to cursor ripples"
    />
  );
}
