import { useEffect, useState } from 'react';

export const ANIMATION_CONFIG = {
  durations: {
    fast: 0.25,
    medium: 0.55,
    slow: 0.9,
    leafTransitionMs: 920,
    leafSwitchPointMs: 440,
  },
  easings: {
    organic: [0.22, 1, 0.36, 1] as const,
    gentle: [0.4, 0, 0.2, 1] as const,
    gsapOrganic: 'power3.out',
  },
  stagger: {
    tight: 0.06,
    normal: 0.12,
    relaxed: 0.18,
  },
  distance: {
    revealY: 22,
    parallaxForest: 45,
    parallaxForeground: 70,
  },
  particles: {
    desktopPollen: 34,
    mobilePollen: 12,
    desktopLeaves: 32,
    mobileLeaves: 18,
  },
};

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    const onResize = () => setMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return mobile;
}
