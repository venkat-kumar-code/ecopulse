import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react';
import { useReducedMotion } from '../../config/animations';
import { usePageTransition } from './GlobalPageTransition';
import { AmbientParticles } from './AmbientParticles';
import { LeafSilhouette } from './LeafShapes';
import { WaterRippleButton } from './WaterRippleButton';
import { InteractiveDottedTree } from './InteractiveDottedTree';

export function ForestHeroAnimation() {
  const reduced = useReducedMotion();
  const { navigateWithLeaves } = usePageTransition();

  const words = ['Your', 'Actions.', 'Our', 'Planet.', 'One', 'Ripple.'];

  return (
    <section className="relative min-h-[92vh] flex flex-col justify-center overflow-hidden bg-gradient-to-b from-[#163D2B] via-[#1E4F37] to-[#245A3B] text-[#F7F5EA]">
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-cover bg-[center_54%] sm:bg-center"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(13,43,28,.80), rgba(15,54,35,.48) 58%, rgba(15,54,35,.28)), url('/assets/nature/hero-field.jpeg')",
          backgroundSize: 'cover',
          filter: 'contrast(1.06) saturate(1.08)',
        }}
        initial={reduced ? { scale: 1 } : { scale: 1.03 }}
        animate={{ scale: 1 }}
        transition={{ duration: reduced ? 0 : 2, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Morning sunlight rays */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="sunbeam-ray absolute -top-24 left-[12%] w-64 h-[130%] rotate-[18deg]"
          style={{
            background:
              'linear-gradient(180deg, rgba(247,245,234,0.16) 0%, rgba(185,217,168,0.04) 55%, transparent 100%)',
          }}
        />
        <div
          className="sunbeam-ray absolute -top-24 left-[42%] w-80 h-[130%] rotate-[14deg]"
          style={{
            animationDelay: '2.2s',
            background:
              'linear-gradient(180deg, rgba(184,220,232,0.14) 0%, rgba(185,217,168,0.05) 55%, transparent 100%)',
          }}
        />
      </div>

      <AmbientParticles className="absolute inset-0 w-full h-full z-10" tint="rgba(247, 245, 234, 0.7)" />

      {/* Swaying corner leaves */}
      <div className="pointer-events-none absolute top-10 -left-8 w-36 h-36 opacity-25 wind-sway-slow z-10 hidden sm:block" aria-hidden="true">
        <LeafSilhouette variant={3} color="#B9D9A8" className="w-full h-full" />
      </div>
      <div className="pointer-events-none absolute bottom-12 -right-6 w-40 h-40 opacity-25 wind-sway z-10 hidden sm:block" aria-hidden="true">
        <LeafSilhouette variant={1} color="#65A765" className="w-full h-full" />
      </div>

      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Headline, copy, CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-[#B9D9A8]/30 text-[#B9D9A8] text-xs font-semibold tracking-wide backdrop-blur-xs"
            >
              <Sparkles className="w-3.5 h-3.5" /> THE ROOTS · SMALL ACTIONS. MASSIVE IMPACT.
            </motion.div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
              {words.map((word, idx) => (
                <motion.span
                  key={`${word}-${idx}`}
                  initial={reduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: reduced ? 0 : 0.08 * idx, ease: [0.22, 1, 0.36, 1] }}
                  className={`inline-block mr-3 ${idx >= 4 ? 'text-[#B9D9A8]' : ''}`}
                >
                  {word}
                </motion.span>
              ))}
            </h1>

            <motion.p
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: reduced ? 0 : 0.45 }}
              className="text-base sm:text-lg text-[#DCE8D5] max-w-2xl leading-relaxed"
            >
              Turn everyday sustainable choices into measurable collective impact. Learn about the 17 UN Sustainable Development Goals, log habits with AI Eco Coach, and watch your community forest grow.
            </motion.p>

            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: reduced ? 0 : 0.6 }}
              className="flex flex-col sm:flex-row gap-3.5 pt-2"
            >
              <WaterRippleButton
                type="button"
                variant="secondary"
                onClick={() => navigateWithLeaves('/register')}
                className="px-6 py-3.5 rounded-2xl font-bold text-sm sm:text-base min-h-[48px]"
              >
                Start Your Eco Journey <ArrowRight className="w-4 h-4" />
              </WaterRippleButton>
              <WaterRippleButton
                type="button"
                variant="outline"
                onClick={() => navigateWithLeaves('/sdgs')}
                className="px-6 py-3.5 rounded-2xl !bg-white/10 !text-white !border-white/25 hover:!bg-white/20 font-semibold text-sm sm:text-base min-h-[48px]"
              >
                Explore Sustainable Development Goals
              </WaterRippleButton>
            </motion.div>
          </div>

          {/* Right: Small Interactive Dotted Tree reacting to cursor ripples */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center px-2">
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-sm h-[300px] sm:h-[340px]"
            >
              <InteractiveDottedTree />
            </motion.div>
            <p className="mt-2 relative z-10 max-w-sm text-center text-sm font-semibold text-[#F7F5EA] drop-shadow-[0_2px_5px_rgba(0,0,0,.7)]">
              “One small action creates a ripple. Thousands of small actions create a movement.”
            </p>
            <p className="relative z-10 mt-1 text-center text-xs text-[#D6E9C8] drop-shadow-[0_2px_5px_rgba(0,0,0,.7)]">
              Move your cursor or click to send ripples through the tree
            </p>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <a
        href="#trunk-impact"
        className="relative z-20 mx-auto mb-6 inline-flex flex-col items-center gap-1 text-xs font-semibold text-[#B9D9A8] hover:text-white transition-colors"
      >
        <span>Explore the Living Tree</span>
        <ArrowDown className="w-4 h-4 animate-bounce" />
      </a>
    </section>
  );
}
