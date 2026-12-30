import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../../config/animations';

interface GrowingVineProps {
  variant?: 'left' | 'right' | 'center';
  className?: string;
}

export function GrowingVine({ variant = 'center', className = '' }: GrowingVineProps) {
  const reduced = useReducedMotion();

  const path =
    variant === 'left'
      ? 'M0 24 C 140 8, 280 42, 460 22 C 620 6, 780 38, 1000 18'
      : variant === 'right'
      ? 'M1000 22 C 820 38, 660 6, 480 26 C 300 42, 160 12, 0 24'
      : 'M0 22 C 180 40, 340 6, 520 24 C 700 40, 860 10, 1000 22';

  return (
    <div className={`w-full overflow-hidden pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1000 48" preserveAspectRatio="none" className="w-full h-10 sm:h-12">
        <motion.path
          d={path}
          fill="none"
          stroke="#65A765"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: reduced ? 1 : 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        />
        {[180, 420, 660, 860].map((x, idx) => (
          <motion.ellipse
            key={x}
            cx={x}
            cy={idx % 2 === 0 ? 18 : 29}
            rx="7"
            ry="3.5"
            fill="#65A765"
            fillOpacity="0.5"
            transform={`rotate(${idx % 2 === 0 ? -25 : 22} ${x} ${idx % 2 === 0 ? 18 : 29})`}
            initial={{ scale: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.25 + idx * 0.15 }}
          />
        ))}
      </svg>
    </div>
  );
}

/**
 * Nature-inspired scroll progress indicator resembling a growing vine along the viewport top.
 */
export function ScrollVineIndicator() {
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    function update() {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      setProgress(pct);
      rafRef.current = null;
    }

    function onScroll() {
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-1 bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-gradient-to-r from-[#245A3B] via-[#65A765] to-[#B9D9A8] transition-[width] duration-75 relative"
        style={{ width: `${progress}%` }}
      >
        <span className="absolute right-0 -top-1 w-2.5 h-2.5 rounded-full bg-[#65A765] border border-[#163D2B] shadow-xs" />
      </div>
    </div>
  );
}
