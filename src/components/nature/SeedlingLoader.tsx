import { motion } from 'framer-motion';
import { useReducedMotion } from '../../config/animations';

interface SeedlingLoaderProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SeedlingLoader({ label = 'Growing your ecosystem...', size = 'md' }: SeedlingLoaderProps) {
  const reduced = useReducedMotion();
  const dims = size === 'sm' ? 'w-12 h-12' : size === 'lg' ? 'w-24 h-24' : 'w-16 h-16';

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-6" role="status" aria-live="polite">
      <div className={`relative ${dims}`}>
        <svg viewBox="0 0 80 80" fill="none" className="w-full h-full">
          {/* Sunlight glow */}
          <motion.circle
            cx="40"
            cy="30"
            r="24"
            fill="#B9D9A8"
            initial={{ opacity: 0.15, scale: 0.85 }}
            animate={reduced ? { opacity: 0.3 } : { opacity: [0.18, 0.42, 0.18], scale: [0.9, 1.08, 0.9] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Soil patch */}
          <ellipse cx="40" cy="66" rx="22" ry="5.5" fill="#806447" />
          <ellipse cx="40" cy="65" rx="16" ry="3" fill="#9B7B58" />

          {/* Growing stem + swaying leaves */}
          <motion.g
            style={{ transformOrigin: '40px 64px' }}
            animate={reduced ? undefined : { rotate: [-2.5, 2.5, -2.5] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <motion.path
              d="M40 65C40 52 39 42 40 31"
              stroke="#245A3B"
              strokeWidth="3.2"
              strokeLinecap="round"
              initial={{ pathLength: 0.2 }}
              animate={reduced ? { pathLength: 1 } : { pathLength: [0.15, 1, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.8, ease: 'easeOut' }}
            />
            <motion.path
              d="M40 42C30 40 24 33 26 26C33 26 39 32 40 42Z"
              fill="#65A765"
              style={{ transformOrigin: '40px 42px' }}
              initial={{ scale: 0 }}
              animate={reduced ? { scale: 1 } : { scale: [0, 1, 1] }}
              transition={{ duration: 1.6, delay: 0.25, repeat: Infinity, repeatDelay: 0.8, ease: 'backOut' }}
            />
            <motion.path
              d="M40 37C50 34 56 26 54 19C47 19 41 26 40 37Z"
              fill="#245A3B"
              style={{ transformOrigin: '40px 37px' }}
              initial={{ scale: 0 }}
              animate={reduced ? { scale: 1 } : { scale: [0, 1, 1] }}
              transition={{ duration: 1.6, delay: 0.4, repeat: Infinity, repeatDelay: 0.8, ease: 'backOut' }}
            />
          </motion.g>
        </svg>
      </div>
      {label && <p className="text-xs font-medium text-[#5C6E63]">{label}</p>}
    </div>
  );
}
