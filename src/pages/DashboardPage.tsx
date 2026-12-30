import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  Droplets,
  Flame,
  Leaf,
  Plus,
  Recycle,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '../components/AppLayout';
import { LogActivityModal } from '../components/LogActivityModal';
import { SeedlingLoader } from '../components/nature/SeedlingLoader';
import { OrganicCard } from '../components/nature/OrganicCard';
import { TreeGrowthStage } from '../components/nature/GrowingProgress';
import { WeekOfGrowthStreak } from '../components/nature/WeekOfGrowthStreak';
import { ContributionSuccess } from '../components/nature/ContributionSuccess';
import { WaterRippleButton } from '../components/nature/WaterRippleButton';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { api, getApiErrorMessage } from '../services/api';
import type { ActivityItem } from '../types';

interface DashboardData {
  stats: {
    ecoScore: number;
    ecoPoints: number;
    co2eKgSaved: number;
    waterLitresSaved: number;
    wasteKgAvoided: number;
    kwhSaved: number;
    totalActivities: number;
    streak: number;
    completedChallenges: number;
    badgesCount: number;
  };
  recentActivities: ActivityItem[];
}

interface ChartPoint {
  date: string;
  label: string;
  co2eKg: number;
  waterLitres: number;
  actions: number;
}

const DEMO_DASHBOARD: DashboardData = {
  stats: {
    ecoScore: 68,
    ecoPoints: 340,
    co2eKgSaved: 18.6,
    waterLitresSaved: 245,
    wasteKgAvoided: 1.4,
    kwhSaved: 6.2,
    totalActivities: 14,
    streak: 5,
    completedChallenges: 1,
    badgesCount: 2,
  },
  recentActivities: [
    {
      id: 'd1',
      title: 'Cycled to campus',
      description: '',
      category: 'transport',
      quantity: 6,
      unit: 'km',
      baseline: 'Average petrol car',
      isPublic: true,
      isDemo: true,
      performedAt: new Date().toISOString(),
      impactRecord: {
        id: 'ir1',
        inputQuantity: 6,
        unit: 'km',
        factorValue: 0.17,
        factorUnit: 'kg CO2e/unit',
        co2eKgSaved: 1.02,
        waterLitresSaved: 0,
        wasteKgAvoided: 0,
        kwhSaved: 0,
        factorSource: 'UK DESNZ / DEFRA',
        factorVersion: '2024.1',
        assumptions: 'Illustrative demo data',
        isEstimate: true,
      },
      sdgLinks: [{ sdgNumber: 11 }, { sdgNumber: 13 }],
    },
    {
      id: 'd2',
      title: 'Shorter 5-minute shower',
      description: '',
      category: 'water',
      quantity: 5,
      unit: 'minutes',
      baseline: 'Standard 9 L/min showerhead',
      isPublic: true,
      isDemo: true,
      performedAt: new Date(Date.now() - 86400000).toISOString(),
      impactRecord: {
        id: 'ir2',
        inputQuantity: 5,
        unit: 'minutes',
        factorValue: 0.06,
        factorUnit: 'kg CO2e/unit',
        co2eKgSaved: 0.3,
        waterLitresSaved: 45,
        wasteKgAvoided: 0,
        kwhSaved: 0.75,
        factorSource: 'US EPA WaterSense',
        factorVersion: '2024.1',
        assumptions: 'Illustrative demo data',
        isEstimate: true,
      },
      sdgLinks: [{ sdgNumber: 6 }, { sdgNumber: 12 }],
    },
  ],
};

const DEMO_CHART: ChartPoint[] = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(Date.now() - (13 - i) * 86400000);
  return {
    date: d.toISOString().slice(0, 10),
    label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    co2eKg: Number((0.4 + ((i * 7) % 5) * 0.35).toFixed(2)),
    waterLitres: 20 + ((i * 11) % 40),
    actions: 1 + (i % 3),
  };
});

import { useReducedMotion } from '../config/animations';

function useAnimatedNumber(target: number, decimals = 0): string {
  const reduced = useReducedMotion();
  const [val, setVal] = useState(reduced ? target : 0);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (reduced || hasAnimated.current) {
      setVal(target);
      return;
    }
    if (target === 0) {
      setVal(0);
      return;
    }
    hasAnimated.current = true;
    const duration = 700;
    const start = performance.now();
    let raf = 0;

    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(target * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setVal(target);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);

  return decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString();
}

export function DashboardPage() {
  const { user, isDemoMode } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [chart, setChart] = useState<ChartPoint[]>([]);
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState('');

  async function loadDashboard() {
    if (isDemoMode) {
      let stored: Array<{ id: string; title: string; category: string; quantity: number; unit: string; co2eKgSaved: number; waterLitresSaved: number; ecoPoints: number; performedAt: string }> = [];
      try {
        const value = JSON.parse(localStorage.getItem('ecopulse-demo-activities') || '[]');
        if (Array.isArray(value)) stored = value;
      } catch { /* An unreadable demo cache should not break the dashboard. */ }
      const recent = stored.map((item) => ({
        id: item.id, title: item.title, description: '', category: item.category as ActivityItem['category'],
        quantity: item.quantity, unit: item.unit, baseline: 'Illustrative demo estimate', isPublic: false, isDemo: true,
        performedAt: item.performedAt,
        impactRecord: { id: `impact-${item.id}`, inputQuantity: item.quantity, unit: item.unit, factorValue: item.quantity ? item.co2eKgSaved / item.quantity : 0, factorUnit: 'kg CO2e/unit', co2eKgSaved: item.co2eKgSaved, waterLitresSaved: item.waterLitresSaved, wasteKgAvoided: 0, kwhSaved: 0, factorSource: 'EcoPulse demo factor table', factorVersion: 'demo', assumptions: 'Illustrative browser demo estimate', isEstimate: true },
        sdgLinks: [],
      }));
      const co2Total = Number((18.6 + stored.reduce((total, item) => total + item.co2eKgSaved, 0)).toFixed(2));
      const waterTotal = Number((245 + stored.reduce((total, item) => total + item.waterLitresSaved, 0)).toFixed(1));
      const pointsTotal = 340 + stored.reduce((total, item) => total + item.ecoPoints, 0);
      setData({
        ...DEMO_DASHBOARD,
        stats: { ...DEMO_DASHBOARD.stats, totalActivities: 14 + stored.length, co2eKgSaved: co2Total, waterLitresSaved: waterTotal, ecoPoints: pointsTotal },
        recentActivities: [...recent, ...DEMO_DASHBOARD.recentActivities].slice(0, 8),
      });
      setChart(DEMO_CHART.slice(-days));
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      if (isSupabaseConfigured && supabase && user) {
        const [{ data: actRows, error: actErr }, { data: streakRow }, { count: badgesCountRaw }] = await Promise.all([
          supabase
            .from('activities')
            .select('*')
            .eq('user_id', user.id)
            .order('performed_at', { ascending: false }),
          supabase.from('streak_records').select('*').eq('user_id', user.id).maybeSingle(),
          supabase
            .from('user_achievements')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id),
        ]);
        if (actErr) throw new Error(actErr.message);

        const rows = actRows ?? [];
        const co2eKgSaved = rows.reduce((s, a) => s + Number(a.co2e_kg_estimate ?? 0), 0);
        const waterLitresSaved = rows.reduce((s, a) => s + Number(a.water_litres_saved ?? 0), 0);
        const wasteKgAvoided = rows.reduce((s, a) => s + Number(a.waste_kg_avoided ?? 0), 0);
        const streak = Number(streakRow?.current_streak ?? 0);
        const ecoScore = Math.min(100, Math.round(rows.length * 4 + streak * 5 + Math.min(30, co2eKgSaved)));

        const recentActivities: ActivityItem[] = rows.slice(0, 8).map((r) => ({
          id: r.id,
          title: r.title,
          description: r.description ?? '',
          category: r.category,
          quantity: Number(r.quantity),
          unit: r.unit,
          baseline: 'Factor-based estimate',
          isPublic: Boolean(r.is_public),
          isDemo: false,
          performedAt: r.performed_at,
          impactRecord: {
            id: `ir-${r.id}`,
            inputQuantity: Number(r.quantity),
            unit: r.unit,
            factorValue: Number(r.quantity) ? Number(r.co2e_kg_estimate ?? 0) / Number(r.quantity) : 0,
            factorUnit: 'kg CO2e/unit',
            co2eKgSaved: Number(r.co2e_kg_estimate ?? 0),
            waterLitresSaved: Number(r.water_litres_saved ?? 0),
            wasteKgAvoided: Number(r.waste_kg_avoided ?? 0),
            kwhSaved: 0,
            factorSource: 'EcoPulse factor engine',
            factorVersion: '2024.1',
            assumptions: 'Factor-based estimate',
            isEstimate: true,
          },
          sdgLinks: Array.isArray(r.sdg_numbers) ? r.sdg_numbers.map((n: number) => ({ sdgNumber: n })) : [],
        }));

        const since = new Date(Date.now() - (days - 1) * 86400000);
        const buckets = new Map<string, ChartPoint>();
        for (let i = 0; i < days; i++) {
          const d = new Date(since.getTime() + i * 86400000);
          const key = d.toISOString().slice(0, 10);
          buckets.set(key, {
            date: key,
            label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            co2eKg: 0,
            waterLitres: 0,
            actions: 0,
          });
        }
        for (const r of rows) {
          const key = String(r.performed_at).slice(0, 10);
          const b = buckets.get(key);
          if (b) {
            b.actions += 1;
            b.co2eKg = Number((b.co2eKg + Number(r.co2e_kg_estimate ?? 0)).toFixed(2));
            b.waterLitres = Math.round(b.waterLitres + Number(r.water_litres_saved ?? 0));
          }
        }

        setData({
          stats: {
            ecoScore,
            ecoPoints: user.ecoPoints,
            co2eKgSaved: Number(co2eKgSaved.toFixed(2)),
            waterLitresSaved: Math.round(waterLitresSaved),
            wasteKgAvoided: Number(wasteKgAvoided.toFixed(2)),
            kwhSaved: 0,
            totalActivities: rows.length,
            streak,
            completedChallenges: 0,
            badgesCount: Number(badgesCountRaw ?? 0),
          },
          recentActivities,
        });
        setChart(Array.from(buckets.values()));
        return;
      }

      const [dashRes, chartRes] = await Promise.all([
        api.get<DashboardData>('/dashboard'),
        api.get<ChartPoint[]>(`/dashboard/activity-chart?days=${days}`),
      ]);
      setData(dashRes.data);
      setChart(chartRes.data);
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, [days, isDemoMode]);

  function handleLogged(msg: string) {
    setToast(msg);
    void loadDashboard();
  }

  const clearToast = useCallback(() => setToast(''), []);

  const animEcoScore = useAnimatedNumber(data?.stats.ecoScore ?? 0);
  const animCo2 = useAnimatedNumber(data?.stats.co2eKgSaved ?? 0, 1);
  const animWater = useAnimatedNumber(data?.stats.waterLitresSaved ?? 0);
  const animStreak = useAnimatedNumber(data?.stats.streak ?? 0);

  return (
    <AppLayout onQuickLog={() => setModalOpen(true)}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#245A3B]">
              {isDemoMode ? 'Interactive Demo Profile' : 'Personal Sustainability Dashboard'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#163D2B] mt-1">
              Welcome back, {user?.name?.split(' ')[0] || 'Eco Explorer'}
            </h1>
          </div>
          <WaterRippleButton
            type="button"
            variant="primary"
            onClick={() => setModalOpen(true)}
            className="px-5 py-3 rounded-xl text-sm font-semibold min-h-[44px]"
          >
            <Plus className="w-4 h-4" /> Log an Activity
          </WaterRippleButton>
        </div>

        {toast && <ContributionSuccess message={toast} onDone={clearToast} />}

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] p-8">
            <SeedlingLoader label="Growing your personal dashboard..." size="md" />
          </div>
        ) : data ? (
          <>
            {/* Tree Growth Journey */}
            <OrganicCard className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#245A3B]">Your Growth Stage</span>
                <span className="text-xs font-semibold text-[#5C6E63]">{data.stats.ecoPoints.toLocaleString()} EcoPoints</span>
              </div>
              <TreeGrowthStage points={data.stats.ecoPoints} />
            </OrganicCard>

            {/* A Week of Growth — Seven Thick Green Leaves Streak */}
            <WeekOfGrowthStreak
              currentStreak={data.stats.streak}
              activityDates={data.recentActivities.map((a) => a.performedAt)}
            />

            {/* Main KPI Grid — Distinguished Hierarchy */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-3xl bg-gradient-to-br from-[#163D2B] to-[#245A3B] text-[#F7F5EA] p-5 space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-xs text-[#B9D9A8]">
                  <span className="font-semibold">Personal EcoScore</span>
                  <TrendingUp className="w-4 h-4 text-[#B9D9A8]" />
                </div>
                <div className="text-3xl font-extrabold">{animEcoScore}<span className="text-sm font-normal text-[#DCE8D5]"> / 100</span></div>
                <div className="text-xs text-[#B9D9A8] font-semibold">{data.stats.ecoPoints.toLocaleString()} EcoPoints</div>
              </div>

              <OrganicCard className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#5C6E63]">
                  <span>Est. CO₂ Avoided</span>
                  <Leaf className="w-4 h-4 text-[#245A3B]" />
                </div>
                <div className="text-3xl font-extrabold text-[#163D2B]">{animCo2} <span className="text-sm font-normal text-[#5C6E63]">kg</span></div>
                <div className="text-xs text-[#5C6E63]">{data.stats.totalActivities} logged activities</div>
              </OrganicCard>

              <OrganicCard className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#5C6E63]">
                  <span>Water & Waste</span>
                  <Droplets className="w-4 h-4 text-[#2E7D96]" />
                </div>
                <div className="text-3xl font-extrabold text-[#163D2B]">{animWater} <span className="text-sm font-normal text-[#5C6E63]">L</span></div>
                <div className="text-xs text-[#5C6E63]">{data.stats.wasteKgAvoided} kg waste avoided</div>
              </OrganicCard>

              <OrganicCard className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#5C6E63]">
                  <span>Streak & Badges</span>
                  <Flame className="w-4 h-4 text-[#B87528]" />
                </div>
                <div className="text-3xl font-extrabold text-[#163D2B]">{animStreak} <span className="text-sm font-normal text-[#5C6E63]">days</span></div>
                <div className="text-xs text-[#5C6E63]">{data.stats.badgesCount} badges · {data.stats.completedChallenges} challenges</div>
              </OrganicCard>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5EAE2] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#123D30]">CO₂e Savings Trend (Estimated)</h2>
                    <p className="text-xs text-[#68776D]">Daily factor-based CO₂e avoided over time</p>
                  </div>
                  <select
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value) as 7 | 14 | 30)}
                    aria-label="Select chart date range"
                    className="rounded-xl border border-[#D4DFD4] bg-white px-3 py-1.5 text-xs font-semibold min-h-[38px]"
                  >
                    <option value={7}>Last 7 days</option>
                    <option value={14}>Last 14 days</option>
                    <option value={30}>Last 30 days</option>
                  </select>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chart}>
                      <defs>
                        <linearGradient id="co2Fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#25834D" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#25834D" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EEF1EC" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#68776D' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#68776D' }} />
                      <Tooltip />
                      <Area type="monotone" dataKey="co2eKg" name="kg CO₂e" stroke="#25834D" strokeWidth={2.5} fill="url(#co2Fill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E5EAE2] p-5 sm:p-6">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-[#123D30]">Daily Actions & Water</h2>
                  <p className="text-xs text-[#68776D]">Sustainable actions logged per day</p>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EEF1EC" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#68776D' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#68776D' }} />
                      <Tooltip />
                      <Bar dataKey="actions" name="Actions" fill="#123D30" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Quick Actions + Recent Activities */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5EAE2] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#123D30]">Recent Activities</h2>
                  <Link to="/app/activities" className="text-xs font-bold text-[#25834D] hover:underline">
                    View all
                  </Link>
                </div>

                {data.recentActivities.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <Activity className="w-8 h-8 text-[#25834D] mx-auto" />
                    <p className="text-sm font-semibold text-[#123D30]">No activities logged yet</p>
                    <p className="text-xs text-[#68776D]">Log your first sustainable action to start building your EcoScore.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EEF1EC]">
                    {data.recentActivities.map((act) => (
                      <div key={act.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#123D30] truncate">{act.title}</div>
                          <div className="text-xs text-[#68776D]">
                            {act.category} · {act.quantity} {act.unit}
                            {act.sdgLinks && act.sdgLinks.length > 0 && ` · SDG ${act.sdgLinks.map((s) => s.sdgNumber).join(', ')}`}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-bold text-[#25834D]">
                            {act.impactRecord?.co2eKgSaved ? `−${act.impactRecord.co2eKgSaved} kg CO₂e` : 'Logged'}
                          </div>
                          <div className="text-[11px] text-[#68776D]">
                            {new Date(act.performedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E5EAE2] p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-bold text-[#123D30]">Quick Actions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-[#E8F5EC] text-[#123D30] font-semibold text-sm hover:bg-[#d8eedf] text-left min-h-[48px]"
                  >
                    <Plus className="w-4 h-4 text-[#25834D]" /> Log an Activity
                  </button>
                  <Link
                    to="/app/coach"
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-[#123D30] font-semibold text-sm hover:bg-[#E8F5EC]/50 min-h-[48px]"
                  >
                    <Sparkles className="w-4 h-4 text-[#25834D]" /> Ask AI Eco Coach
                  </Link>
                  <Link
                    to="/app/challenges"
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-[#123D30] font-semibold text-sm hover:bg-[#E8F5EC]/50 min-h-[48px]"
                  >
                    <Target className="w-4 h-4 text-[#25834D]" /> Join a Challenge
                  </Link>
                  <Link
                    to="/app/communities"
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-[#123D30] font-semibold text-sm hover:bg-[#E8F5EC]/50 min-h-[48px]"
                  >
                    <Users className="w-4 h-4 text-[#25834D]" /> Explore Communities
                  </Link>
                  <Link
                    to="/sdgs"
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-[#123D30] font-semibold text-sm hover:bg-[#E8F5EC]/50 min-h-[48px]"
                  >
                    <BookOpen className="w-4 h-4 text-[#25834D]" /> Explore 17 UN SDGs
                  </Link>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <LogActivityModal open={modalOpen} onClose={() => setModalOpen(false)} onLogged={handleLogged} />
    </AppLayout>
  );
}
