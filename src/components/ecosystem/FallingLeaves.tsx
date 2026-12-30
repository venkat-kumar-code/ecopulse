import { motion } from 'framer-motion';
import { useIsMobile, useReducedMotion } from '../../config/animations';
import { LEAF_COLORS, LeafSilhouette, type LeafVariant } from '../nature/LeafShapes';

interface FallingLeafSpec {
  id: number;
  leftPct: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  variant: LeafVariant;
  color: string;
}

const LEAVES: FallingLeafSpec[] = [
  { id: 1, leftPct: 12, size: 28, duration: 13, delay: 0, driftX: 90, variant: 0, color: LEAF_COLORS[3] },
  { id: 2, leftPct: 38, size: 22, duration: 16, delay: 3.5, driftX: -70, variant: 2, color: LEAF_COLORS[4] },
  { id: 3, leftPct: 68, size: 26, duration: 14, delay: 6, driftX: 80, variant: 1, color: LEAF_COLORS[2] },
  { id: 4, leftPct: 86, size: 20, duration: 18, delay: 2, driftX: -65, variant: 3, color: LEAF_COLORS[5] },
];

/**
 * Occasional wind-carried falling leaves with curved drift and gentle rotation.
 */
export function FallingLeaves() {
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();

  if (reduced) return null;

  const activeLeaves = isMobile ? LEAVES.slice(0, 2) : LEAVES;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {activeLeaves.map((leaf) => (
        <motion.div
          key={leaf.id}
          className="absolute -top-10"
          style={{ left: `${leaf.leftPct}%`, width: leaf.size, height: leaf.size }}
          initial={{ y: -40, x: 0, rotate: -20, opacity: 0 }}
          animate={{
            y: ['0vh', '35vh', '70vh', '108vh'],
            x: [0, leaf.driftX * 0.6, leaf.driftX * -0.2, leaf.driftX],
            rotate: [-20, 65, 140, 240],
            opacity: [0, 0.72, 0.65, 0],
          }}
          transition={{
            duration: leaf.duration,
            delay: leaf.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <LeafSilhouette variant={leaf.variant} color={leaf.color} className="w-full h-full drop-shadow-xs" />
        </motion.div>
      ))}
    </div>
  );
}
