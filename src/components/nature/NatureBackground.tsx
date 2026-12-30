import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useIsMobile, useReducedMotion } from '../../config/animations';
import { LeafSilhouette, type LeafVariant } from './LeafShapes';

export type NatureEnvironment =
  | 'forest'
  | 'greenhouse'
  | 'garden'
  | 'water'
  | 'urban-green'
  | 'canopy';

interface NatureBackgroundProps {
  environment: NatureEnvironment;
}

const ENV_STYLES: Record<NatureEnvironment, { bg: string; tint: string; leafShades: string[]; showRipples?: boolean }> = {
  forest: {
    bg: 'radial-gradient(ellipse at 18% 12%, rgba(101,167,101,0.16), transparent 55%), radial-gradient(ellipse at 85% 88%, rgba(36,90,59,0.14), transparent 55%)',
    tint: '#245A3B',
    leafShades: ['#163D2B', '#245A3B', '#3A7D52', '#4F9660', '#65A765'],
  },
  greenhouse: {
    bg: 'radial-gradient(ellipse at 72% 10%, rgba(185,217,168,0.28), transparent 55%), radial-gradient(ellipse at 12% 85%, rgba(101,167,101,0.14), transparent 55%)',
    tint: '#3A7D52',
    leafShades: ['#245A3B', '#4F9660', '#65A765', '#8FC486'],
  },
  garden: {
    bg: 'radial-gradient(ellipse at 25% 18%, rgba(185,217,168,0.24), transparent 55%), radial-gradient(ellipse at 80% 78%, rgba(220,232,213,0.4), transparent 55%)',
    tint: '#4F9660',
    leafShades: ['#245A3B', '#4F9660', '#65A765', '#8FC486', '#B9D9A8'],
  },
  water: {
    bg: 'radial-gradient(ellipse at 20% 20%, rgba(184,220,232,0.34), transparent 55%), radial-gradient(ellipse at 82% 75%, rgba(46,125,150,0.16), transparent 55%)',
    tint: '#2E7D96',
    leafShades: ['#245A3B', '#3A7D52', '#4F9660', '#65A765'],
    showRipples: true,
  },
  'urban-green': {
    bg: 'radial-gradient(ellipse at 80% 15%, rgba(101,167,101,0.18), transparent 52%), radial-gradient(ellipse at 15% 80%, rgba(22,61,43,0.12), transparent 55%)',
    tint: '#163D2B',
    leafShades: ['#163D2B', '#245A3B', '#3A7D52', '#65A765'],
  },
  canopy: {
    bg: 'radial-gradient(ellipse at 50% 0%, rgba(101,167,101,0.22), transparent 58%), radial-gradient(ellipse at 85% 90%, rgba(185,217,168,0.2), transparent 55%)',
    tint: '#245A3B',
    leafShades: ['#163D2B', '#245A3B', '#4F9660', '#65A765', '#8FC486'],
  },
};

interface DriftingLeafSpec {
  id: number;
  startY: number;
  size: number;
  duration: number;
  delay: number;
  driftY: number;
  layer: 'bg' | 'fg';
  variant: LeafVariant;
  colorIdx: number;
}

const LEAF_SPECS: DriftingLeafSpec[] = [
  { id: 0, startY: 8, size: 30, duration: 15, delay: 0, driftY: 140, layer: 'bg', variant: 0, colorIdx: 0 },
  { id: 1, startY: 28, size: 46, duration: 11, delay: 1.8, driftY: 110, layer: 'fg', variant: 1, colorIdx: 2 },
  { id: 2, startY: 46, size: 24, duration: 18, delay: 4.2, driftY: -70, layer: 'bg', variant: 2, colorIdx: 3 },
  { id: 3, startY: 64, size: 40, duration: 12.5, delay: 6.1, driftY: 95, layer: 'fg', variant: 3, colorIdx: 1 },
  { id: 4, startY: 18, size: 34, duration: 14, delay: 8.5, driftY: 130, layer: 'bg', variant: 1, colorIdx: 4 },
  { id: 5, startY: 76, size: 48, duration: 13, delay: 3.1, driftY: -85, layer: 'fg', variant: 0, colorIdx: 2 },
  { id: 6, startY: 38, size: 26, duration: 17, delay: 9.8, driftY: 120, layer: 'bg', variant: 3, colorIdx: 1 },
  { id: 7, startY: 56, size: 38, duration: 11.8, delay: 5.4, driftY: 80, layer: 'fg', variant: 2, colorIdx: 3 },
];

/**
 * Reusable, route-aware environmental background with subtle radial atmosphere,
 * foreground & background wind-carried green leaves, and optional water ripples.
 */
export function NatureBackground({ environment }: NatureBackgroundProps) {
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();
  const style = ENV_STYLES[environment];

  const activeLeaves = useMemo(
    () => (isMobile ? LEAF_SPECS.slice(0, 4) : LEAF_SPECS),
    [isMobile]
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{ backgroundImage: style.bg }}
    >
      {/* Subtle environmental corner silhouettes */}
      <div className="hidden sm:block absolute -top-12 -right-10 w-56 h-56 opacity-[0.07] wind-sway-slow">
        <LeafSilhouette variant={3} color={style.tint} className="w-full h-full" />
      </div>
      <div className="hidden sm:block absolute -bottom-12 -left-10 w-52 h-52 opacity-[0.06] wind-sway">
        <LeafSilhouette variant={1} color={style.tint} className="w-full h-full" />
      </div>

      {/* Optional water-inspired concentric rings for water environments */}
      {style.showRipples && !reduced && (
        <div className="absolute right-[10%] top-[22%] w-64 h-64 opacity-25">
          <span className="ripple-ring absolute inset-0 rounded-full border border-[#2E7D96]/40" />
          <span className="ripple-ring absolute inset-8 rounded-full border border-[#2E7D96]/35" style={{ animationDelay: '1.2s' }} />
        </div>
      )}

      {/* Prominent wind-driven drifting leaves across foreground & background depth layers */}
      {!reduced &&
        activeLeaves.map((leaf) => {
          const isFg = leaf.layer === 'fg';
          const color = style.leafShades[leaf.colorIdx % style.leafShades.length];
          return (
            <motion.div
              key={leaf.id}
              className="absolute -left-16"
              style={{
                top: `${leaf.startY}%`,
                width: leaf.size,
                height: leaf.size,
                opacity: isFg ? 0.42 : 0.24,
                filter: !isFg && !isMobile ? 'blur(1px)' : undefined,
              }}
              initial={{ x: '-8vw', y: 0, rotate: -25 }}
              animate={{
                x: ['-8vw', '32vw', '68vw', '112vw'],
                y: [0, leaf.driftY * 0.4, leaf.driftY * -0.25, leaf.driftY],
                rotate: [-25, 85, 195, 330],
              }}
              transition={{
                duration: leaf.duration,
                delay: leaf.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <LeafSilhouette variant={leaf.variant} color={color} className="w-full h-full drop-shadow-xs" />
            </motion.div>
          );
        })}
    </div>
  );
}
