import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { motion } from 'framer-motion';
import { Icon } from '@iconify/react';
import {
  ArrowRight,
  Award,
  Bike,
  Droplets,
  Flame,
  Globe2,
  Leaf,
  Recycle,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { RippleSimulator } from '../components/RippleSimulator';
import { api } from '../services/api';
import { useReducedMotion } from '../config/animations';
import { ForestHeroAnimation } from '../components/nature/ForestHeroAnimation';
import { LivingTreeUniverse } from '../components/ecosystem/LivingTreeUniverse';
import { GrowingVine } from '../components/nature/GrowingVine';
import { OrganicCard } from '../components/nature/OrganicCard';
import { WaterRippleButton } from '../components/nature/WaterRippleButton';
import { BloomingFlower } from '../components/nature/GrowingProgress';
import { SdgGallery } from '../components/nature/SdgGallery';
import { usePageTransition } from '../components/nature/GlobalPageTransition';

interface PublicStats {
  isSample: boolean;
  databaseOffline?: boolean;
  totalActivities: number;
  co2eKgSaved: number;
  waterLitresSaved: number;
  wasteKgAvoided: number;
  activeContributors: number;
  communitiesCount: number;
}

export function LandingPage() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const treeContainerRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const { navigateWithLeaves } = usePageTransition();

  useEffect(() => {
    api
      .get<PublicStats>('/public/stats')
      .then((res) => setStats(res.data))
      .catch(() => setStats(null));
  }, []);

  // Smooth scrolling via Lenis (disabled when reduced motion is preferred)
  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reduced]);

  const trunkMetrics = [
    { label: 'Sustainable activities', value: stats ? stats.totalActivities.toLocaleString() : '—', icon: Leaf, ring: 78 },
    { label: 'Est. CO₂ avoided', value: stats ? `${stats.co2eKgSaved.toLocaleString()} kg` : '—', icon: TrendingUp, ring: 66 },
    { label: 'Est. water saved', value: stats ? `${stats.waterLitresSaved.toLocaleString()} L` : '—', icon: Droplets, ring: 72 },
    { label: 'Waste avoided', value: stats ? `${stats.wasteKgAvoided.toLocaleString()} kg` : '—', icon: Recycle, ring: 54 },
    { label: 'Active contributors', value: stats ? stats.activeContributors.toLocaleString() : '—', icon: Users, ring: 62 },
    { label: 'Communities', value: stats ? stats.communitiesCount.toLocaleString() : '—', icon: Globe2, ring: 58 },
  ];

  const dailyHabits = [
    { title: 'Cycle or walk short trips', category: 'Transport', sdgs: [3, 11, 13], icon: Bike },
    { title: 'Shorter 5-minute shower', category: 'Water', sdgs: [6, 12], icon: Droplets },
    { title: 'Refuse single-use plastics', category: 'Waste', sdgs: [12, 14], icon: Recycle },
    { title: 'Switch off standby energy', category: 'Energy', sdgs: [7, 13], icon: Zap },
  ];

  return (
    <PublicLayout>
      {/* SECTION A: THE ROOTS — Forest Awakening Hero */}
      <ForestHeroAnimation />

      {/* LIVING TREE UNIVERSE CONTAINER */}
      <div ref={treeContainerRef} className="relative overflow-hidden">
        <LivingTreeUniverse containerRef={treeContainerRef} />

        {/* SECTION B: THE TRUNK — Collective & Personal Impact */}
        <section id="trunk-impact" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7 }}
            className="text-center max-w-2xl mx-auto mb-12 space-y-3"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#DCE8D5] text-[#163D2B] text-xs font-bold uppercase tracking-wider">
              <Icon icon="mdi:tree" className="w-4 h-4 text-[#245A3B]" /> The Trunk · Measurable Impact
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#163D2B]">
              Every habit strengthens the trunk
            </h2>
            <p className="text-sm text-[#5C6E63]">
              <ShieldCheck className="w-4 h-4 inline mr-1 text-[#245A3B]" />
              {stats?.databaseOffline
                ? 'Database offline — connect PostgreSQL to view live totals.'
                : stats?.isSample
                ? 'Sample / Demo Seed Data — clearly labeled factor-based estimates.'
                : 'Live Database Aggregates (Factor-Based Estimates)'}
            </p>
          </motion.div>

          {/* Organic Circular Ring & Bento Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {trunkMetrics.map(({ label, value, icon: LucideIcon, ring }, idx) => (
              <OrganicCard key={label} className={`p-6 ${idx === 0 ? 'sm:col-span-2 lg:col-span-1 bg-gradient-to-br from-[#F7F5EA] to-[#DCE8D5]/50' : ''}`}>
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C6E63]">
                      <LucideIcon className="w-4 h-4 text-[#245A3B]" /> {label}
                    </span>
                    <div className="text-3xl font-extrabold text-[#163D2B]">{value}</div>
                  </div>
                  {/* Circular Progress Ring */}
                  <svg viewBox="0 0 48 48" className="w-14 h-14 shrink-0 -rotate-90" aria-hidden="true">
                    <circle cx="24" cy="24" r="19" fill="none" stroke="#DCE8D5" strokeWidth="4" />
                    <circle
                      cx="24"
                      cy="24"
                      r="19"
                      fill="none"
                      stroke="#245A3B"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={119.38}
                      strokeDashoffset={119.38 * (1 - ring / 100)}
                    />
                  </svg>
                </div>
              </OrganicCard>
            ))}
          </div>
        </section>

        <GrowingVine variant="left" />

        {/* SECTION C: FIRST BRANCH — Daily Activities & AI Eco Coach */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7 }}
              className="lg:col-span-6 space-y-5"
            >
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#DCE8D5] text-[#163D2B] text-xs font-bold uppercase tracking-wider">
                <Icon icon="mdi:sprout" className="w-4 h-4 text-[#245A3B]" /> First Branch · Daily Activities & AI Coach
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#163D2B]">
                Describe what you did naturally. Let AI do the structuring.
              </h2>
              <p className="text-base text-[#5C6E63] leading-relaxed">
                Tell EcoPulse what you did in plain language. Google Gemini parses the activity, maps it to UN SDGs, and our backend engine calculates transparent, conservative impact estimates for your confirmation.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {dailyHabits.map(({ title, category, sdgs, icon: HabitIcon }) => (
                  <OrganicCard key={title} className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[#DCE8D5] text-[#163D2B] grid place-items-center shrink-0">
                        <HabitIcon className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-sm font-bold text-[#163D2B]">{title}</div>
                        <div className="text-[11px] text-[#5C6E63] mt-0.5">
                          {category} · SDG {sdgs.join(', ')}
                        </div>
                      </div>
                    </div>
                  </OrganicCard>
                ))}
              </div>

              <WaterRippleButton
                type="button"
                variant="primary"
                onClick={() => navigateWithLeaves('/app/coach')}
                className="px-6 py-3.5 rounded-2xl text-sm font-bold min-h-[48px]"
              >
                Meet Your AI Eco Coach <ArrowRight className="w-4 h-4" />
              </WaterRippleButton>
            </motion.div>

            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7 }}
              className="lg:col-span-6"
            >
              <OrganicCard className="p-6 sm:p-7 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#245A3B]">
                  <Sparkles className="w-4 h-4" /> Live AI Parsing Preview
                </div>
                <div className="flex justify-end">
                  <div className="max-w-sm rounded-2xl rounded-tr-sm bg-[#163D2B] text-[#F7F5EA] px-4 py-3 text-sm">
                    “I cycled 8 km instead of using my petrol bike.”
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-md rounded-2xl rounded-tl-sm bg-[#DCE8D5]/70 text-[#17251E] px-4 py-3.5 text-sm space-y-2.5">
                    <p className="font-semibold text-[#163D2B]">
                      Great choice! Your cycling trip helped avoid an estimated amount of transportation emissions.
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-white text-[#163D2B] font-semibold">Transport · 8 km</span>
                      <span className="px-2.5 py-1 rounded-lg bg-white text-[#245A3B] font-semibold">SDG 11 & 13</span>
                    </div>
                  </div>
                </div>
              </OrganicCard>
            </motion.div>
          </div>
        </section>

        <GrowingVine variant="right" />

        {/* SECTION D: SECOND BRANCH — Explore the 17 UN SDGs as Interactive Leaves */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#DCE8D5] text-[#163D2B] text-xs font-bold uppercase tracking-wider">
                <Icon icon="mdi:earth" className="w-4 h-4 text-[#245A3B]" /> Second Branch · UN 2030 Agenda
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#163D2B] mt-2">
                17 Sustainable Development Goals
              </h2>
              <p className="text-sm sm:text-base text-[#5C6E63] mt-1 max-w-2xl">
                Select any goal leaf below to preview its mission, or open the full interactive SDG Explorer.
              </p>
            </div>
            <WaterRippleButton
              type="button"
              variant="primary"
              onClick={() => navigateWithLeaves('/sdgs')}
              className="px-5 py-3 rounded-2xl text-sm font-semibold shrink-0 min-h-[44px]"
            >
              Explore All 17 Goals <ArrowRight className="w-4 h-4" />
            </WaterRippleButton>
          </div>

          <SdgGallery />
        </section>

        <GrowingVine variant="center" />

        {/* SECTION E: THIRD BRANCH — Ripple Simulator */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="mb-8">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#B8DCE8]/50 text-[#163D2B] text-xs font-bold uppercase tracking-wider">
              <Droplets className="w-4 h-4 text-[#245A3B]" /> Third Branch · Interactive Ripple Simulator
            </span>
          </div>
          <RippleSimulator />
        </section>

        <GrowingVine variant="left" />

        {/* SECTION F: THE CANOPY — Community, Challenges & Collective Impact */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#DCE8D5] text-[#163D2B] text-xs font-bold uppercase tracking-wider">
              <Icon icon="mdi:forest" className="w-4 h-4 text-[#245A3B]" /> The Canopy · Community & Achievements
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#163D2B]">
              Where individual branches form a forest canopy
            </h2>
          </div>

          <div className="rounded-[2rem] bg-gradient-to-br from-[#163D2B] via-[#1E4F37] to-[#245A3B] text-[#F7F5EA] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-lg">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-3">
                <BloomingFlower size={34} />
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#B9D9A8] text-xs font-bold">
                  <Flame className="w-3.5 h-3.5" /> SAMPLE AI WEEKLY IMPACT REPORT
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold">
                “Our community completed 1,240 sustainable activities this week.”
              </h3>
              <p className="text-sm sm:text-base text-[#DCE8D5] leading-relaxed">
                “Together, members avoided an estimated 320 kg of CO₂ emissions, saved 4,500 litres of water and prevented 860 single-use plastic items. Our biggest achievement was sustainable commuting!”
              </p>
              <p className="text-xs text-[#B9D9A8]">
                *Sample illustration. In authenticated communities, Gemini narrates only real database aggregates.
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-1">
                <div className="text-xs font-bold text-[#B9D9A8] flex items-center gap-1.5">
                  <Award className="w-4 h-4" /> Blooming Milestones
                </div>
                <p className="text-sm">First 100 activities · 1,000 kg CO₂e avoided · 10,000 L water saved</p>
              </div>
              <WaterRippleButton
                type="button"
                variant="secondary"
                onClick={() => navigateWithLeaves('/register')}
                className="w-full py-3.5 rounded-2xl font-bold text-sm min-h-[48px]"
              >
                Join EcoPulse Today <ArrowRight className="w-4 h-4" />
              </WaterRippleButton>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
