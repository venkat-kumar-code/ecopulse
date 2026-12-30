import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';

export function ContributionSuccess({ message, onDone }: { message: string; onDone: () => void }) {
  const reduced = useReducedMotion();
  useEffect(() => {
    const id = window.setTimeout(onDone, 2600);
    return () => window.clearTimeout(id);
  }, [onDone]);
  return <AnimatePresence><motion.div key={message} role="status" aria-live="polite" className="fixed bottom-5 right-5 z-[70] flex items-center gap-3 rounded-2xl border border-[#cfe5ce] bg-white px-4 py-3 shadow-[0_16px_50px_#123d3028]" initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: .94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}>
    <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#e8f5e9] text-[#27824c]"><motion.span className="absolute inset-0 rounded-full border-2 border-[#85c895]" initial={{ scale: .75, opacity: .9 }} animate={{ scale: 1.55, opacity: 0 }} transition={{ duration: .9, repeat: reduced ? 0 : 1 }}/><svg viewBox="0 0 36 36" className="relative h-8 w-8 overflow-visible" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="none" stroke="#abd8b2" strokeWidth="1.5"/><motion.path d="m9 18 6 6L27 12" fill="none" stroke="#25834d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : .58, ease: 'easeInOut', delay: .12 }}/></svg>
      {!reduced && Array.from({ length: 5 }, (_, index) => <motion.i key={index} className="absolute h-1.5 w-2.5 rounded-full bg-[#6ab77c]" initial={{ x: 0, y: 0, opacity: 1, rotate: index * 36 }} animate={{ x: Math.cos(index * 1.25) * 25, y: Math.sin(index * 1.25) * 25 - 5, opacity: 0, rotate: index * 36 + 80 }} transition={{ duration: .65, delay: .35 }}/>)}</span>
    <span className="max-w-[270px] text-xs font-semibold leading-relaxed text-[#294c34]">{message}</span>
  </motion.div></AnimatePresence>;
}
