import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../../config/animations';

interface NatureImageRevealProps {
  children: ReactNode;
  className?: string;
}

export function NatureImageReveal({ children, className = '' }: NatureImageRevealProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={`overflow-hidden ${className}`}
      initial={{ opacity: 0, clipPath: 'ellipse(35% 25% at 50% 60%)', scale: 0.97 }}
      whileInView={{ opacity: 1, clipPath: 'ellipse(100% 100% at 50% 50%)', scale: 1 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
