import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Award, Check, X } from 'lucide-react';

export interface FanBadge {
  id: string;
  name: string;
  description: string;
  earnedAt?: string;
}

const palette = [
  ['#f0be63', '#b87528'], ['#a6d89b', '#367852'], ['#80c9cf', '#387887'],
  ['#d7a7ce', '#885285'], ['#efa184', '#a35337'], ['#bdd08a', '#637d35'],
];

function BotanicalBadge({ index, locked = false }: { index: number; locked?: boolean }) {
  const [light, dark] = palette[index % palette.length];
  return (
    <svg viewBox="0 0 72 72" className={`h-full w-full ${locked ? 'grayscale opacity-40' : ''}`} aria-hidden="true">
      <defs><radialGradient id={`badge-${index}`}><stop stopColor={light}/><stop offset="1" stopColor={dark}/></radialGradient></defs>
      <path d="M36 4 42 12 52 9 55 20 66 24 62 35 67 44 57 51 56 62 44 62 36 69 28 62 16 63 15 52 5 45 10 35 5 25 16 20 18 10 30 12Z" fill={`url(#badge-${index})`} stroke="#fff" strokeOpacity=".7" strokeWidth="2"/>
      <path d="M36 53C30 42 32 29 45 18c3 13-1 26-9 35Z" fill="#f8f3d9" fillOpacity=".94"/>
      <path d="M36 52C28 43 20 36 19 26c12 4 18 13 19 25Z" fill="#e8f4d8" fillOpacity=".88"/>
      <path d="M36 57 36 31m0 15-10-11m10 6 7-11" fill="none" stroke={dark} strokeWidth="2" strokeLinecap="round"/>
      <circle cx="52" cy="52" r="8" fill="#fff" fillOpacity=".92"/><path d="m48 52 3 3 5-6" fill="none" stroke={dark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export function AchievementFanOut({ name, badges }: { name: string; badges: FanBadge[] }) {
  const [open, setOpen] = useState(badges.length > 0);
  const [selected, setSelected] = useState<FanBadge | null>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;

  useEffect(() => {
    if (badges.length > 0) setOpen(true);
  }, [badges.length]);
  const earned = badges.slice(0, 6);
  const locked = badges.length < 6 ? 6 - badges.length : 0;
  const initials = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'EP';
  const entries = [
    ...earned.map((badge, index) => ({ badge, index, isLocked: false })),
    ...Array.from({ length: locked }, (_, index) => ({ badge: null, index: earned.length + index, isLocked: true })),
  ].slice(0, 6);

  return (
    <div className="relative mx-auto h-56 w-56 sm:h-64 sm:w-64" aria-label="Achievement badges">
      <motion.button type="button" aria-label={`${name}, ${badges.length} badges. ${open ? 'Hide' : 'Reveal'} achievements`} onClick={() => setOpen((value) => !value)} className="absolute left-1/2 top-1/2 z-20 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-gradient-to-br from-[#e3f2df] to-[#82bd89] text-2xl font-extrabold text-[#174b30] shadow-[0_8px_30px_#1b563439] ring-4 ring-[#a4dfaa66]">
        {initials}<span className="absolute -right-2 -top-1 grid h-7 min-w-7 place-items-center rounded-full border-2 border-white bg-[#194d32] px-1 text-[10px] text-white">{badges.length}</span>
      </motion.button>
      <AnimatePresence>
        {open && entries.map(({ badge, index, isLocked }) => {
          const angle = (-90 + index * (360 / Math.max(entries.length, 1))) * (Math.PI / 180);
          const x = Math.cos(angle) * 79;
          const y = Math.sin(angle) * 79;
          return <motion.button key={badge?.id ?? `locked-${index}`} type="button" onClick={() => badge && setSelected(badge)} initial={{ x: 0, y: 0, scale: prefersReducedMotion ? 1 : .35, rotate: prefersReducedMotion ? 0 : -24, opacity: 0 }} animate={{ x, y, scale: 1, rotate: prefersReducedMotion ? 0 : (index % 2 ? 8 : -8), opacity: 1 }} exit={{ x: 0, y: 0, scale: prefersReducedMotion ? 1 : .35, rotate: 0, opacity: 0 }} transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 250, damping: 17, delay: index * .045 }} whileHover={prefersReducedMotion ? undefined : { scale: 1.14, zIndex: 30 }} className={`absolute left-1/2 top-1/2 z-10 h-14 w-14 -ml-7 -mt-7 rounded-[18px] bg-white p-1.5 shadow-[0_7px_22px_#1c442a2a] ring-1 ring-[#dce9d8] ${isLocked ? 'cursor-default' : 'cursor-pointer'}`} aria-label={badge ? `${badge.name}: ${badge.description}` : 'Locked achievement'}>
            <BotanicalBadge index={index} locked={isLocked}/>
          </motion.button>;
        })}
      </AnimatePresence>
      <button type="button" onClick={() => setOpen((value) => !value)} className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#dce9d8] bg-white/90 px-3 py-1.5 text-[10px] font-bold text-[#315b3e] shadow-sm">{open ? 'Hide badges' : 'Tap to reveal badges'}</button>
      <AnimatePresence>{selected && <motion.div className="fixed inset-0 z-[80] grid place-items-center bg-[#0e241bb3] p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}><motion.div role="dialog" aria-modal="true" aria-label={selected.name} className="relative w-full max-w-sm rounded-3xl border border-[#d7e8d4] bg-[#fffef9] p-6 text-center shadow-2xl" initial={{ scale: .9, y: 12 }} animate={{ scale: 1, y: 0 }} onClick={(event) => event.stopPropagation()}><button type="button" aria-label="Close badge details" onClick={() => setSelected(null)} className="absolute right-3 top-3 rounded-full p-2 text-[#66816c] hover:bg-[#eef5ea]"><X size={17}/></button><div className="mx-auto mb-3 h-20 w-20"><BotanicalBadge index={Math.max(0, earned.findIndex((badge) => badge.id === selected.id))}/></div><h3 className="text-lg font-extrabold text-[#173d2a]">{selected.name}</h3><p className="mt-2 text-sm text-[#637468]">{selected.description}</p><p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#eaf4e7] px-3 py-1.5 text-xs font-semibold text-[#416c49]"><Check size={13}/> Earned {selected.earnedAt ? new Date(selected.earnedAt).toLocaleDateString() : 'recently'}</p></motion.div></motion.div>}</AnimatePresence>
      <div className="pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 text-[9px] text-[#78917b]">Your achievements grow with every action</div>
      {badges.length === 0 && <div className="absolute left-1/2 top-[calc(50%+47px)] -translate-x-1/2 whitespace-nowrap text-[10px] text-[#738477]">First badge is waiting to bloom</div>}
      <span className="sr-only"><Award/> Achievement collection</span>
    </div>
  );
}
