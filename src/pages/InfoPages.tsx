import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe2, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CLIENT_FACTORS } from '../data/sdgs';
import { api } from '../services/api';
import type { CommunityItem } from '../types';

export function AboutPage() {
  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-10">
        <div className="space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-[#25834D]">About EcoPulse</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123D30]">
            One small action creates a ripple. Thousands of small actions create a movement.
          </h1>
          <p className="text-base text-[#68776D] leading-relaxed">
            EcoPulse is a community-powered sustainability platform designed for students, families, neighborhoods, campuses, and organizations. We combine UN SDG education, AI-assisted habit logging, transparent impact estimation, and community challenges in one cohesive experience.
          </p>
        </div>

        <section id="methodology" className="rounded-2xl bg-white border border-[#E5EAE2] p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#123D30]">
            <ShieldCheck className="w-5 h-5 text-[#25834D]" />
            <h2 className="text-xl font-bold">Transparent Impact Methodology</h2>
          </div>
          <p className="text-sm text-[#68776D] leading-relaxed">
            Google Gemini helps parse your natural-language activity descriptions, but Gemini never invents environmental savings. All CO₂e, water, waste, and energy estimates are calculated on the backend using versioned, published conversion factors with explicit assumptions.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5EAE2] text-[#68776D]">
                  <th className="py-2 pr-4">Activity</th>
                  <th className="py-2 pr-4">CO₂e / unit</th>
                  <th className="py-2 pr-4">Source</th>
                  <th className="py-2">Version</th>
                </tr>
              </thead>
              <tbody>
                {CLIENT_FACTORS.slice(0, 6).map((f) => (
                  <tr key={f.key} className="border-b border-[#F1F3EE]">
                    <td className="py-2.5 pr-4 font-semibold text-[#123D30]">{f.label}</td>
                    <td className="py-2.5 pr-4">{f.co2eKgPerUnit} kg / {f.unit}</td>
                    <td className="py-2.5 pr-4 text-[#68776D]">{f.source}</td>
                    <td className="py-2.5 text-[#68776D]">{f.version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}

export function HowItWorksPage() {
  const steps = [
    { title: '1. Discover & Learn', desc: 'Browse all 17 UN Sustainable Development Goals, take the SDG quiz, and ask the AI SDG Explainer questions.' },
    { title: '2. Log Naturally with AI Eco Coach', desc: 'Type what you did in plain language. Gemini extracts the action, asks for missing details if needed, and lets you confirm before saving.' },
    { title: '3. Track Transparent Impact', desc: 'View Recharts trends for CO₂e avoided, water conserved, waste prevented, streaks, EcoPoints, and earned badges.' },
    { title: '4. Join the Community Ripple', desc: 'Join optional local or global communities, explore the Ripple Map, participate in challenges, and generate AI weekly impact stories.' },
  ];

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#25834D]">How It Works</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123D30] mt-2">From everyday choices to collective impact</h1>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {steps.map((s) => (
            <div key={s.title} className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-2">
              <Sparkles className="w-5 h-5 text-[#25834D]" />
              <h2 className="text-lg font-bold text-[#123D30]">{s.title}</h2>
              <p className="text-sm text-[#68776D] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
        <Link to="/register" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#25834D] text-white font-semibold hover:bg-[#123D30] min-h-[44px]">
          Create Your Account <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </PublicLayout>
  );
}

export function PublicCommunityPage() {
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<CommunityItem[]>('/communities')
      .then((res) => setCommunities(res.data))
      .catch(() => setCommunities([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#25834D]">Public Community Highlights</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123D30] mt-2">Communities Making Waves</h1>
          </div>
          <Link to="/app/communities" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#123D30] text-white text-sm font-semibold hover:bg-[#25834D] min-h-[44px]">
            Join or Create a Community <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => <div key={i} className="h-36 rounded-2xl bg-white border border-[#E5EAE2] animate-pulse" />)}
          </div>
        ) : communities.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E5EAE2] p-8 text-center space-y-3">
            <Globe2 className="w-8 h-8 text-[#25834D] mx-auto" />
            <h2 className="text-lg font-bold text-[#123D30]">No communities loaded yet</h2>
            <p className="text-sm text-[#68776D]">Connect PostgreSQL and run the seed script, or sign in to create the first community.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {communities.map((c) => (
              <div key={c.id} className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#123D30]">{c.name}</h2>
                  {c.isDemo && <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F7F8F3] border border-[#E5EAE2] text-[#68776D]">Sample</span>}
                </div>
                <p className="text-sm text-[#68776D]">{c.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-[#123D30] font-semibold pt-2">
                  <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5 text-[#25834D]" /> {c.memberCount} members</span>
                  <span>{c.activityCount} activities</span>
                  <span>{c.impact.co2eKgSaved} kg CO₂e est.</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export function PrivacyPage() {
  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-4">
        <h1 className="text-3xl font-extrabold text-[#123D30]">Privacy Policy</h1>
        <p className="text-sm text-[#68776D] leading-relaxed">
          EcoPulse respects your privacy. You control whether your profile and individual activities appear in public community feeds or leaderboards. City-level coordinates are used on the Ripple Map so personal addresses are never exposed. You can export or delete your account at any time from Settings.
        </p>
      </div>
    </PublicLayout>
  );
}

export function TermsPage() {
  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-4">
        <h1 className="text-3xl font-extrabold text-[#123D30]">Terms of Service</h1>
        <p className="text-sm text-[#68776D] leading-relaxed">
          EcoPulse provides educational sustainability tools and factor-based environmental impact estimates. Impact figures are approximations for awareness and motivation and do not constitute certified carbon offsets or financial instruments.
        </p>
      </div>
    </PublicLayout>
  );
}
