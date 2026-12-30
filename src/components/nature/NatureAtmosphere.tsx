import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../config/animations';
import { AmbientParticles } from './AmbientParticles';

export type AtmosphereVariant = 'greenhouse' | 'forest' | 'landscape' | 'water';

interface NatureAtmosphereProps {
  variant: AtmosphereVariant;
  className?: string;
}

/**
 * Section-specific living environmental atmosphere.
 * Uses IntersectionObserver to pause off-screen animations and respects prefers-reduced-motion.
 */
export function NatureAtmosphere({ variant, className = '' }: NatureAtmosphereProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldAnimate = !reduced && inView;

  const gradients: Record<AtmosphereVariant, string> = {
    greenhouse: 'from-[#163D2B] via-[#1F4F36] to-[#245A3B]',
    forest: 'from-[#143726] via-[#1D4B33] to-[#2A6344]',
    landscape: 'from-[#1A4731] via-[#245A3B] to-[#3A7D52]',
    water: 'from-[#163D2B] via-[#1D544A] to-[#2E7D96]',
  };

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br ${gradients[variant]} ${className}`}
    >
      {/* Moving soft sunlight rays */}
      <div
        className={`absolute -top-24 left-[14%] w-56 h-[140%] rotate-[18deg] ${shouldAnimate ? 'sunbeam-ray' : 'opacity-30'}`}
        style={{ background: 'linear-gradient(180deg, rgba(247,245,234,0.16) 0%, rgba(185,217,168,0.04) 60%, transparent 100%)' }}
      />
      <div
        className={`absolute -top-20 right-[18%] w-48 h-[130%] rotate-[12deg] ${shouldAnimate ? 'sunbeam-ray' : 'opacity-25'}`}
        style={{
          animationDelay: '2.4s',
          background: 'linear-gradient(180deg, rgba(184,220,232,0.14) 0%, transparent 65%)',
        }}
      />

      {/* Distant slow-moving clouds / mist */}
      {variant === 'landscape' || variant === 'forest' ? (
        <svg viewBox="0 0 800 180" className="absolute top-0 inset-x-0 w-full h-28 opacity-15" preserveAspectRatio="none">
          <ellipse cx="180" cy="48" rx="130" ry="26" fill="#F7F5EA" className={shouldAnimate ? 'wind-sway-slow' : ''} />
          <ellipse cx="560" cy="64" rx="160" ry="30" fill="#DCE8D5" className={shouldAnimate ? 'wind-sway' : ''} />
        </svg>
      ) : null}

      {/* Wind-reactive botanical grass / foliage silhouettes at base */}
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-16 opacity-25"
      >
        <path
          d="M0 120 Q 90 70 180 120 T 360 120 T 540 120 T 720 120 T 900 120 T 1080 120 T 1200 120 Z"
          fill="#0F2A1D"
          className={shouldAnimate ? 'wind-sway-slow' : ''}
        />
      </svg>

      {/* Low-density ambient pollen particles only when visible */}
      {shouldAnimate && (
        <AmbientParticles className="absolute inset-0 w-full h-full" tint="rgba(247, 245, 234, 0.55)" />
      )}
    </div>
  );
}
