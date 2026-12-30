import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Droplets, Flame, Leaf, Lock, Recycle, Sparkles, Trophy, Users } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { NatureAtmosphere } from '../components/nature/NatureAtmosphere';
import { OrganicCard } from '../components/nature/OrganicCard';
import { SeedlingLoader } from '../components/nature/SeedlingLoader';
import { GrowingProgress } from '../components/nature/GrowingProgress';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AchievementDef {
  id: string;
  name: string;
  description: string;
  category: string;
  level: number;
  threshold_value: number;
  threshold_unit: string;
  metric_key: string;
  display_order: number;
}

interface EarnedRow {
  achievement_definition_id: string;
  earned_at: string;
  progress_snapshot: number;
}

const CATEGORY_ICON: Record<string, typeof Award> = {
  Carbon: Leaf,
  Water: Droplets,
  Waste: Recycle,
  Consistency: Flame,
  Community: Users,
};

export function AchievementsPage() {
  const { user, isDemoMode } = useAuth();
  const [defs, setDefs] = useState<AchievementDef[]>([]);
  const [earnedMap, setEarnedMap] = useState<Map<string, EarnedRow>>(new Map());
  const [metrics, setMetrics] = useState<Record<string, number>>({});
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'in_progress' | 'locked'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadAchievements() {
      if (isDemoMode) {
        setDefs([
          { id: 'carbon_1', name: 'Carbon Starter', description: 'Avoid an estimated 5 kg of CO₂ emissions.', category: 'Carbon', level: 1, threshold_value: 5, threshold_unit: 'kg CO₂e', metric_key: 'co2e_kg', display_order: 1 },
          { id: 'carbon_2', name: 'Carbon Saver', description: 'Avoid an estimated 20 kg of CO₂ emissions.', category: 'Carbon', level: 2, threshold_value: 20, threshold_unit: 'kg CO₂e', metric_key: 'co2e_kg', display_order: 2 },
          { id: 'water_1', name: 'Water Guardian', description: 'Conserve an estimated 50 litres of water.', category: 'Water', level: 1, threshold_value: 50, threshold_unit: 'L', metric_key: 'water_litres', display_order: 3 },
          { id: 'consistency_1', name: 'First Green Step', description: 'Log your very first sustainable activity.', category: 'Consistency', level: 1, threshold_value: 1, threshold_unit: 'activities', metric_key: 'activity_count', display_order: 4 },
        ]);
        setMetrics({ co2e_kg: 18.6, water_litres: 245, waste_kg: 1.4, activity_count: 14, streak_days: 5, community_count: 1 });
        setEarnedMap(
          new Map([
            ['carbon_1', { achievement_definition_id: 'carbon_1', earned_at: new Date().toISOString(), progress_snapshot: 18.6 }],
            ['water_1', { achievement_definition_id: 'water_1', earned_at: new Date().toISOString(), progress_snapshot: 245 }],
            ['consistency_1', { achievement_definition_id: 'consistency_1', earned_at: new Date().toISOString(), progress_snapshot: 14 }],
          ])
        );
        setLoading(false);
        return;
      }

      if (!isSupabaseConfigured || !supabase || !user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const [defsRes, earnedRes, actRes, streakRes, commRes] = await Promise.all([
          supabase.from('achievement_definitions').select('*').eq('active', true).order('display_order', { ascending: true }),
          supabase.from('user_achievements').select('*').eq('user_id', user.id),
          supabase.from('activities').select('co2e_kg_estimate, water_litres_saved, waste_kg_avoided').eq('user_id', user.id),
          supabase.from('streak_records').select('current_streak, longest_streak').eq('user_id', user.id).maybeSingle(),
          supabase.from('community_memberships').select('id').eq('user_id', user.id),
        ]);

        if (defsRes.error) throw new Error(defsRes.error.message);
        const allDefs = (defsRes.data ?? []) as AchievementDef[];
        const acts = actRes.data ?? [];

        const computedMetrics: Record<string, number> = {
          co2e_kg: Number(acts.reduce((s, a) => s + Number(a.co2e_kg_estimate ?? 0), 0).toFixed(2)),
          water_litres: Math.round(acts.reduce((s, a) => s + Number(a.water_litres_saved ?? 0), 0)),
          waste_kg: Number(acts.reduce((s, a) => s + Number(a.waste_kg_avoided ?? 0), 0).toFixed(2)),
          activity_count: acts.length,
          streak_days: Math.max(Number(streakRes.data?.current_streak ?? 0), Number(streakRes.data?.longest_streak ?? 0)),
          community_count: (commRes.data ?? []).length,
        };

        const existingMap = new Map<string, EarnedRow>();
        for (const row of (earnedRes.data ?? []) as EarnedRow[]) {
          existingMap.set(row.achievement_definition_id, row);
        }

        // Automatically award newly reached milestones (UNIQUE constraint prevents duplicates)
        const freshUnlocks: string[] = [];
        for (const def of allDefs) {
          const val = computedMetrics[def.metric_key] ?? 0;
          if (val >= Number(def.threshold_value) && !existingMap.has(def.id)) {
            const { data: inserted, error: insErr } = await supabase
              .from('user_achievements')
              .insert({
                user_id: user.id,
                achievement_definition_id: def.id,
                progress_snapshot: val,
              })
              .select('*')
              .maybeSingle();

            if (!insErr && inserted) {
              existingMap.set(def.id, inserted as EarnedRow);
              freshUnlocks.push(def.name);
            }
          }
        }

        setDefs(allDefs);
        setMetrics(computedMetrics);
        setEarnedMap(existingMap);
        if (freshUnlocks.length > 0) setNewlyUnlocked(freshUnlocks);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load achievements.');
      } finally {
        setLoading(false);
      }
    }

    void loadAchievements();
  }, [user?.id, isDemoMode]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(defs.map((d) => d.category)))],
    [defs]
  );

  const enriched = useMemo(() => {
    return defs.map((def) => {
      const current = metrics[def.metric_key] ?? 0;
      const target = Number(def.threshold_value);
      const earned = earnedMap.get(def.id);
      const unlocked = Boolean(earned);
      const inProgress = !unlocked && current > 0;
      return { def, current, target, earned, unlocked, inProgress };
    });
  }, [defs, metrics, earnedMap]);

  const filtered = useMemo(() => {
    return enriched.filter((item) => {
      if (categoryFilter !== 'All' && item.def.category !== categoryFilter) return false;
      if (statusFilter === 'unlocked') return item.unlocked;
      if (statusFilter === 'in_progress') return item.inProgress;
      if (statusFilter === 'locked') return !item.unlocked && !item.inProgress;
      return true;
    });
  }, [enriched, categoryFilter, statusFilter]);

  const unlockedCount = enriched.filter((i) => i.unlocked).length;
  const inProgressCount = enriched.filter((i) => i.inProgress).length;
  const highestLevel = enriched.reduce((m, i) => (i.unlocked && i.def.level > m ? i.def.level : m), 0);
  const featured = enriched.find((i) => !i.unlocked) ?? enriched[0];

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl text-[#F7F5EA] p-6 sm:p-8 shadow-sm">
          <NatureAtmosphere variant="forest" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#B9D9A8]/30 text-[#B9D9A8] text-[11px] font-bold uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5" /> Progressive Milestones
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">Achievements & Badges</h1>
              <p className="text-xs sm:text-sm text-[#DCE8D5]">
                Earn multi-level botanical badges automatically from real activities. All CO₂e, water, and waste thresholds use transparent factor-based estimates.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center">
                <div className="text-xl font-extrabold text-white">{unlockedCount}</div>
                <div className="text-[10px] text-[#B9D9A8] uppercase font-bold">Unlocked</div>
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center">
                <div className="text-xl font-extrabold text-[#B9D9A8]">{inProgressCount}</div>
                <div className="text-[10px] text-[#DCE8D5] uppercase font-bold">In Progress</div>
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center">
                <div className="text-xl font-extrabold text-white">Lv.{highestLevel}</div>
                <div className="text-[10px] text-[#DCE8D5] uppercase font-bold">Top Tier</div>
              </div>
            </div>
          </div>
        </section>

        {newlyUnlocked.length > 0 && (
          <div className="p-4 rounded-2xl bg-[#E8F5EC] border border-[#65A765] text-sm font-semibold text-[#163D2B] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#245A3B]" />
            New badge{newlyUnlocked.length > 1 ? 's' : ''} unlocked: {newlyUnlocked.join(', ')}!
          </div>
        )}

        {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>}

        {loading ? (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] p-10">
            <SeedlingLoader label="Evaluating your milestones..." />
          </div>
        ) : (
          <>
            {/* Featured Next Milestone */}
            {featured && (
              <OrganicCard className="p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#245A3B]">
                      {featured.unlocked ? 'Top Unlocked Milestone' : 'Next Milestone to Unlock'}
                    </span>
                    <h2 className="text-xl font-extrabold text-[#163D2B]">
                      {featured.def.name} (Level {featured.def.level})
                    </h2>
                  </div>
                  <span className="text-sm font-extrabold text-[#245A3B]">
                    {featured.current} / {featured.target} {featured.def.threshold_unit}
                  </span>
                </div>
                <p className="text-xs text-[#5C6E63]">{featured.def.description}</p>
                <GrowingProgress current={featured.current} target={featured.target} completed={featured.unlocked} />
              </OrganicCard>
            )}

            {/* Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'unlocked', 'in_progress', 'locked'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize min-h-[38px] ${
                      statusFilter === s
                        ? 'bg-[#163D2B] text-white'
                        : 'bg-white border border-[#DCE8D5] text-[#5C6E63]'
                    }`}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter achievement category"
                className="eco-input !w-auto text-xs font-semibold"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Badge Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(({ def, current, target, earned, unlocked }) => {
                const Icon = CATEGORY_ICON[def.category] ?? Award;
                return (
                  <OrganicCard key={def.id} className={`p-5 space-y-3 ${unlocked ? '' : 'opacity-85'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`w-11 h-11 rounded-2xl grid place-items-center shrink-0 ${
                          unlocked ? 'bg-[#245A3B] text-[#F7F5EA]' : 'bg-[#DCE8D5] text-[#5C6E63]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          unlocked ? 'bg-[#E8F5EC] text-[#163D2B]' : 'bg-[#F7F5EA] text-[#5C6E63] border border-[#DCE8D5]'
                        }`}
                      >
                        {unlocked ? (
                          <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Earned</span>
                        ) : (
                          <span className="inline-flex items-center gap-1"><Lock className="w-3 h-3" /> Lv.{def.level}</span>
                        )}
                      </span>
                    </div>

                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#5C6E63]">
                        {def.category} · Level {def.level}
                      </div>
                      <h3 className="text-base font-extrabold text-[#163D2B]">{def.name}</h3>
                      <p className="text-xs text-[#5C6E63] mt-1">{def.description}</p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span>{Math.min(current, target)} / {target} {def.threshold_unit}</span>
                        <span>{Math.min(100, Math.round((current / Math.max(1, target)) * 100))}%</span>
                      </div>
                      <GrowingProgress current={current} target={target} completed={unlocked} />
                    </div>

                    {earned && (
                      <div className="text-[10px] text-[#245A3B] font-semibold">
                        Unlocked on {new Date(earned.earned_at).toLocaleDateString()}
                      </div>
                    )}
                  </OrganicCard>
                );
              })}
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
