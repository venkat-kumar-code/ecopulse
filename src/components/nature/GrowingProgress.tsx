import { motion } from 'framer-motion';
import { useReducedMotion } from '../../config/animations';

interface GrowingProgressProps {
  current: number;
  target: number;
  completed?: boolean;
}

export function GrowingProgress({ current, target, completed = false }: GrowingProgressProps) {
  const reduced = useReducedMotion();
  const pct = Math.min(100, Math.max(0, Math.round((current / Math.max(1, target)) * 100)));

  return (
    <div className="space-y-2">
      <div className="relative h-3.5 rounded-full bg-[#DCE8D5]/70 overflow-visible border border-[#B9D9A8]/50">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#245A3B] via-[#4F9660] to-[#65A765]"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: reduced ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Milestone leaves along the vine */}
        {[25, 50, 75].map((m) => (
          <span
            key={m}
            aria-hidden="true"
            style={{ left: `${m}%` }}
            className={`absolute -top-1.5 -translate-x-1/2 w-3 h-3 rounded-full border transition-all duration-500 ${
              pct >= m
                ? 'bg-[#65A765] border-[#163D2B] scale-100'
                : 'bg-[#F7F5EA] border-[#DCE8D5] scale-75'
            }`}
          />
        ))}
        {completed && (
          <span className="absolute -right-1 -top-2">
            <BloomingFlower size={22} />
          </span>
        )}
      </div>
    </div>
  );
}

export function BloomingFlower({ size = 36 }: { size?: number }) {
  const reduced = useReducedMotion();
  const petals = [0, 60, 120, 180, 240, 300];

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <motion.circle
        cx="24"
        cy="24"
        r="18"
        fill="#B9D9A8"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={reduced ? { opacity: 0.35, scale: 1 } : { opacity: [0.15, 0.45, 0.25], scale: [0.7, 1.08, 1] }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      />
      {petals.map((deg, idx) => (
        <motion.ellipse
          key={deg}
          cx="24"
          cy="12"
          rx="4.5"
          ry="8.5"
          fill={idx % 2 === 0 ? '#F7F5EA' : '#B9D9A8'}
          stroke="#245A3B"
          strokeWidth="0.9"
          style={{ transformOrigin: '24px 24px', rotate: `${deg}deg` }}
          initial={reduced ? { scale: 1 } : { scale: 0.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.65, delay: idx * 0.06, ease: 'backOut' }}
        />
      ))}
      <circle cx="24" cy="24" r="5" fill="#F2A762" stroke="#806447" strokeWidth="1" />
    </svg>
  );
}

export function TreeGrowthStage({ points }: { points: number }) {
  const stages = [
    { name: 'Seed', min: 0 },
    { name: 'Sprout', min: 100 },
    { name: 'Small Plant', min: 300 },
    { name: 'Young Tree', min: 700 },
    { name: 'Mature Tree', min: 1500 },
  ];
  const activeIdx = stages.reduce((acc, s, i) => (points >= s.min ? i : acc), 0);

  return (
    <div className="flex items-center justify-between gap-2 pt-2">
      {stages.map((stage, i) => {
        const reached = i <= activeIdx;
        return (
          <div key={stage.name} className="flex-1 text-center space-y-1">
            <div
              className={`mx-auto w-8 h-8 rounded-full grid place-items-center text-xs font-bold border transition-colors ${
                reached
                  ? 'bg-[#245A3B] text-white border-[#163D2B]'
                  : 'bg-[#F7F5EA] text-[#5C6E63] border-[#DCE8D5]'
              }`}
            >
              {i + 1}
            </div>
            <div className={`text-[10px] font-semibold ${reached ? 'text-[#163D2B]' : 'text-[#5C6E63]'}`}>
              {stage.name}
            </div>
          </div>
        );
      })}
    </div>
  );
}
