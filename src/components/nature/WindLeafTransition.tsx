import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ANIMATION_CONFIG, useIsMobile } from '../../config/animations';
import { LEAF_COLORS, LeafSilhouette, type LeafVariant } from './LeafShapes';

interface WindLeafTransitionProps {
  active: boolean;
  direction: 'ltr' | 'rtl';
}

interface LeafSpec {
  id: number;
  topPct: number;
  size: number;
  variant: LeafVariant;
  color: string;
  delay: number;
  duration: number;
  curveY: number;
  rotateStart: number;
  rotateEnd: number;
  blur: boolean;
  zLayer: number;
}

export function WindLeafTransition({ active, direction }: WindLeafTransitionProps) {
  const isMobile = useIsMobile();

  const leaves = useMemo<LeafSpec[]>(() => {
    const count = isMobile ? ANIMATION_CONFIG.particles.mobileLeaves : ANIMATION_CONFIG.particles.desktopLeaves;
    return Array.from({ length: count }, (_, i) => {
      // Distribute vertically so leaves overlap and cover 100% of viewport height
      const band = (i / count) * 104 - 4;
      const jitter = ((i * 37) % 11) - 5;
      return {
        id: i,
        topPct: band + jitter,
        size: isMobile ? 110 + (i % 4) * 38 : 130 + (i % 5) * 44,
        variant: (i % 4) as LeafVariant,
        color: LEAF_COLORS[i % LEAF_COLORS.length],
        delay: (i % 6) * 0.032,
        duration: 0.72 + (i % 4) * 0.06,
        curveY: ((i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 12)),
        rotateStart: -45 + (i % 7) * 18,
        rotateEnd: 95 + (i % 5) * 40,
        blur: !isMobile && i % 5 === 0,
        zLayer: i % 3,
      };
    });
  }, [isMobile]);

  if (!active) return null;

  const fromX = direction === 'ltr' ? '-28vw' : '125vw';
  const midX = '32vw';
  const toX = direction === 'ltr' ? '125vw' : '-28vw';

  return (
    <div
      className="fixed inset-0 z-[100] pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Subtle foliage canopy veil at peak coverage to guarantee zero white flash */}
      <motion.div
        className="absolute inset-0 bg-[#163D2B]"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.92, 0.92, 0] }}
        transition={{ duration: 0.9, times: [0, 0.38, 0.58, 1], ease: 'easeInOut' }}
      />

      {leaves.map((leaf) => (
        <motion.div
          key={leaf.id}
          className="absolute"
          style={{
            top: `${leaf.topPct}vh`,
            width: leaf.size,
            height: leaf.size,
            zIndex: leaf.zLayer,
            filter: leaf.blur ? 'blur(1.5px)' : undefined,
          }}
          initial={{ x: fromX, y: 0, rotate: leaf.rotateStart, opacity: 0.9 }}
          animate={{
            x: [fromX, midX, toX],
            y: [0, leaf.curveY, leaf.curveY * -0.5],
            rotate: [leaf.rotateStart, leaf.rotateStart + 65, leaf.rotateEnd],
            opacity: [0.95, 1, 0.95, 0],
          }}
          transition={{
            duration: leaf.duration,
            delay: leaf.delay,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <LeafSilhouette variant={leaf.variant} color={leaf.color} className="w-full h-full drop-shadow-md" />
        </motion.div>
      ))}
    </div>
  );
}
