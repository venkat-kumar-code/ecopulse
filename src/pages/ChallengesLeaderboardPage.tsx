import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ChevronRight, Medal, RefreshCw, Target, Trophy, Users } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { ElementalAvatar } from '../components/ElementalAvatar';
import { RippleSimulator } from '../components/RippleSimulator';
import { NatureAtmosphere } from '../components/nature/NatureAtmosphere';
import { SeedlingLoader } from '../components/nature/SeedlingLoader';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type Period = 'weekly' | 'monthly';
type BoardScope = 'individuals' | 'communities' | 'community_members';

interface ProfileRow {
  id: string;
  name: string | null;
  city: string | null;
  country: string | null;
  avatar_url: string | null;
  eco_points: number | null;
}

interface CommunityRow {
  id: string;
  name: string;
  city: string | null;
  country: string | null;
  memberIds: string[];
}

interface RpcUserStat {
  user_id: string;
  points: number;
  actions: number;
  co2e_kg: number;
}

interface RankedEntry {
  id: string;
  name: string;
  subtitle: string;
  points: number;
  actions: number;
  co2eKg: number;
  avatarUrl?: string | null;
  isCurrentUser?: boolean;
  clickableUser?: boolean;
}

export function ChallengesLeaderboardPage() {
  const { user, isDemoMode } = useAuth();
  const [period, setPeriod] = useState<Period>('weekly');
  const [scope, setScope] = useState<BoardScope>('individuals');
  const [selectedCommunityId, setSelectedCommunityId] = useState<string>('');

  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [communities, setCommunities] = useState<CommunityRow[]>([]);
  const [rpcStats, setRpcStats] = useState<RpcUserStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      if (isDemoMode || !isSupabaseConfigured || !supabase) {
        setProfiles(
          user
            ? [
                {
                  id: user.id,
                  name: user.name,
                  city: user.city ?? null,
                  country: user.country ?? null,
                  avatar_url: user.avatarUrl ?? null,
                  eco_points: user.ecoPoints ?? 0,
                },
              ]
            : []
        );
        setCommunities([]);
        setRpcStats([]);
        return;
      }

      const days = period === 'weekly' ? 7 : 30;

      const [profRes, commRes, rpcRes] = await Promise.all([
        supabase.from('profiles').select('id, name, city, country, avatar_url, eco_points').limit(500),
        supabase
          .from('communities')
          .select('id, name, city, country, community_memberships(user_id)')
          .eq('is_public', true)
          .order('created_at', { ascending: false })
          .limit(200),
        supabase.rpc('get_period_user_stats', { p_days: days }),
      ]);

      if (profRes.error) {
        console.warn('[leaderboard] profiles warning:', profRes.error.message);
      }
      if (commRes.error) {
        console.warn('[leaderboard] communities warning:', commRes.error.message);
      }
      if (rpcRes.error) {
        console.warn('[leaderboard] stats rpc warning:', rpcRes.error.message);
      }

      const mappedCommunities: CommunityRow[] = (commRes.data ?? []).map((c) => {
        const mems = Array.isArray(c.community_memberships) ? c.community_memberships : [];
        return {
          id: c.id,
          name: c.name,
          city: c.city ?? null,
          country: c.country ?? null,
          memberIds: mems.map((m: { user_id: string }) => m.user_id),
        };
      });

      const aggRows = (rpcRes.data ?? []) as Array<{
        user_id: string;
        points: number;
        actions: number;
        co2e_kg: number;
      }>;

      setProfiles((profRes.data ?? []) as ProfileRow[]);
      setCommunities(mappedCommunities);
      setRpcStats(aggRows);

      if (!selectedCommunityId && mappedCommunities.length > 0) {
        const mine = user ? mappedCommunities.find((c) => c.memberIds.includes(user.id)) : undefined;
        setSelectedCommunityId(mine?.id ?? mappedCommunities[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load leaderboard data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [period, user?.id]);

  // Server-aggregated period activity stats per user
  const userPeriodStats = useMemo(() => {
    const map = new Map<string, { points: number; actions: number; co2eKg: number }>();
    for (const s of rpcStats) {
      map.set(s.user_id, {
        points: Number(s.points) || 0,
        actions: Number(s.actions) || 0,
        co2eKg: Number(s.co2e_kg) || 0,
      });
    }
    return map;
  }, [rpcStats]);

  // Profile lookup map
  const profileMap = useMemo(() => {
    const map = new Map<string, ProfileRow>();
    for (const p of profiles) {
      map.set(p.id, p);
    }
    return map;
  }, [profiles]);

  // 1. Individual Users leaderboard
  const individualRanking: RankedEntry[] = useMemo(() => {
    const ids = new Set<string>([
      ...profiles.map((p) => p.id),
      ...Array.from(userPeriodStats.keys()),
    ]);

    return Array.from(ids)
      .map((id) => {
        const p = profileMap.get(id);
        const st = userPeriodStats.get(id) ?? { points: 0, actions: 0, co2eKg: 0 };
        const loc = [p?.city, p?.country].filter(Boolean).join(', ');
        return {
          id,
          name: p?.name?.trim() || (user?.id === id ? user.name : 'EcoPulse Member'),
          subtitle: loc || 'Global Member',
          points: st.points,
          actions: st.actions,
          co2eKg: Number(st.co2eKg.toFixed(2)),
          avatarUrl: p?.avatar_url ?? null,
          isCurrentUser: user?.id === id,
          clickableUser: true,
        };
      })
      .sort((a, b) => b.points - a.points || b.co2eKg - a.co2eKg || b.actions - a.actions);
  }, [profiles, profileMap, userPeriodStats, user?.id, user?.name]);

  // 2. All Communities leaderboard
  const communityRanking: RankedEntry[] = useMemo(() => {
    return communities
      .map((c) => {
        let points = 0;
        let actions = 0;
        let co2eKg = 0;
        for (const uid of c.memberIds) {
          const st = userPeriodStats.get(uid);
          if (st) {
            points += st.points;
            actions += st.actions;
            co2eKg += st.co2eKg;
          }
        }
        const loc = [c.city, c.country].filter(Boolean).join(', ');
        return {
          id: c.id,
          name: c.name,
          subtitle: `${c.memberIds.length} ${c.memberIds.length === 1 ? 'member' : 'members'}${loc ? ` · ${loc}` : ''}`,
          points,
          actions,
          co2eKg: Number(co2eKg.toFixed(2)),
        };
      })
      .sort((a, b) => b.points - a.points || b.co2eKg - a.co2eKg || b.actions - a.actions);
  }, [communities, userPeriodStats]);

  // 3. Selected Community Members leaderboard
  const selectedCommunity = communities.find((c) => c.id === selectedCommunityId) ?? communities[0];
  const communityMemberRanking: RankedEntry[] = useMemo(() => {
    if (!selectedCommunity) return [];
    return selectedCommunity.memberIds
      .map((uid) => {
        const p = profileMap.get(uid);
        const st = userPeriodStats.get(uid) ?? { points: 0, actions: 0, co2eKg: 0 };
        const loc = [p?.city, p?.country].filter(Boolean).join(', ');
        return {
          id: uid,
          name: p?.name?.trim() || (user?.id === uid ? user.name : 'Community Member'),
          subtitle: loc || selectedCommunity.name,
          points: st.points,
          actions: st.actions,
          co2eKg: Number(st.co2eKg.toFixed(2)),
          avatarUrl: p?.avatar_url ?? null,
          isCurrentUser: user?.id === uid,
          clickableUser: true,
        };
      })
      .sort((a, b) => b.points - a.points || b.co2eKg - a.co2eKg || b.actions - a.actions);
  }, [selectedCommunity, profileMap, userPeriodStats, user?.id, user?.name]);

  const activeRows =
    scope === 'individuals'
      ? individualRanking
      : scope === 'communities'
      ? communityRanking
      : communityMemberRanking;

  const periodLabel = period === 'weekly' ? 'Last 7 Days' : 'Last 30 Days';

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl text-[#F7F5EA] p-6 sm:p-8 shadow-sm">
          <NatureAtmosphere variant="landscape" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#B9D9A8]/30 text-[#B9D9A8] text-[11px] font-bold uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5" /> EcoPulse Rankings · {periodLabel}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">Challenges &amp; Leaderboards</h1>
              <p className="text-xs sm:text-sm text-[#DCE8D5]">
                Weekly and monthly rankings for individual users, all communities, and community members — powered by live Supabase data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold inline-flex items-center gap-1.5 min-h-[40px] self-start sm:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        </section>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Controls */}
        <section className="rounded-2xl bg-white border border-[#E5EAE2] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Scope Tabs */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setScope('individuals')}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[40px] transition-colors ${
                  scope === 'individuals'
                    ? 'bg-[#123D30] text-white'
                    : 'bg-[#F7F8F3] text-[#123D30] border border-[#DCE8D5] hover:bg-[#E8F5EC]'
                }`}
              >
                <Medal className="w-3.5 h-3.5" /> Individual Users
              </button>
              <button
                type="button"
                onClick={() => setScope('communities')}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[40px] transition-colors ${
                  scope === 'communities'
                    ? 'bg-[#123D30] text-white'
                    : 'bg-[#F7F8F3] text-[#123D30] border border-[#DCE8D5] hover:bg-[#E8F5EC]'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" /> All Communities
              </button>
              <button
                type="button"
                onClick={() => setScope('community_members')}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[40px] transition-colors ${
                  scope === 'community_members'
                    ? 'bg-[#123D30] text-white'
                    : 'bg-[#F7F8F3] text-[#123D30] border border-[#DCE8D5] hover:bg-[#E8F5EC]'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Community Members
              </button>
            </div>

            {/* Weekly / Monthly Toggle */}
            <div className="inline-flex gap-1.5 p-1 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] self-start md:self-auto">
              <button
                type="button"
                onClick={() => setPeriod('weekly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold min-h-[36px] ${
                  period === 'weekly' ? 'bg-white text-[#123D30] shadow-xs' : 'text-[#68776D]'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setPeriod('monthly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold min-h-[36px] ${
                  period === 'monthly' ? 'bg-white text-[#123D30] shadow-xs' : 'text-[#68776D]'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          {/* Community Picker for Community Members tab */}
          {scope === 'community_members' && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label htmlFor="lb-community-select" className="text-xs font-bold text-[#123D30]">
                Select Community:
              </label>
              {communities.length === 0 ? (
                <span className="text-xs text-[#68776D]">No communities created yet.</span>
              ) : (
                <select
                  id="lb-community-select"
                  value={selectedCommunity?.id ?? ''}
                  onChange={(e) => setSelectedCommunityId(e.target.value)}
                  className="rounded-xl border border-[#D4DFD4] bg-white px-3.5 py-2 text-xs font-semibold text-[#123D30] min-h-[40px]"
                >
                  {communities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.memberIds.length})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Rankings List */}
          {loading ? (
            <div className="py-8">
              <SeedlingLoader label={`Loading ${period} rankings...`} />
            </div>
          ) : activeRows.length === 0 ? (
            <div className="rounded-2xl bg-[#F7F8F3] border border-[#DCE8D5] p-8 text-center text-sm text-[#5C6E63]">
              {scope === 'communities'
                ? 'No communities have been created yet.'
                : scope === 'community_members'
                ? 'No members found for this community yet.'
                : 'No leaderboard entries for this period yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[#EEF1EC]">
              {activeRows.map((row, idx) => {
                const rank = idx + 1;
                const badgeClass =
                  rank === 1
                    ? 'bg-[#FFF3CD] text-[#7A571A] border-[#F2DFB3]'
                    : rank === 2
                    ? 'bg-[#F1F5F2] text-[#17251E] border-[#DCE8D5]'
                    : rank === 3
                    ? 'bg-[#FDEEE5] text-[#8A4A22] border-[#F1CEB8]'
                    : 'bg-[#E8F5EC] text-[#123D30] border-transparent';

                const content = (
                  <>
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full border text-xs font-extrabold grid place-items-center shrink-0 ${badgeClass}`}
                      >
                        {rank}
                      </span>
                      {row.clickableUser && (
                        <ElementalAvatar avatarUrl={row.avatarUrl} name={row.name} size="sm" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#123D30] flex items-center gap-2 truncate">
                          <span className="truncate">{row.name}</span>
                          {row.isCurrentUser && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#25834D] text-white font-bold shrink-0">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#68776D] truncate">{row.subtitle}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <div className="text-sm font-extrabold text-[#25834D]">
                          {row.points.toLocaleString()} pts
                        </div>
                        <div className="text-[11px] text-[#68776D]">
                          {row.actions} {row.actions === 1 ? 'action' : 'actions'} · {row.co2eKg} kg CO₂e
                        </div>
                      </div>
                      {row.clickableUser && (
                        <ChevronRight className="w-4 h-4 text-[#68776D] group-hover:text-[#25834D] transition-colors" />
                      )}
                    </div>
                  </>
                );

                return row.clickableUser ? (
                  <Link
                    key={row.id}
                    to={`/app/member/${row.id}`}
                    className={`group py-3.5 px-2.5 rounded-xl flex items-center justify-between gap-4 transition-colors hover:bg-[#E8F5EC]/60 ${
                      row.isCurrentUser ? 'bg-[#F3FAF5]' : ''
                    }`}
                  >
                    {content}
                  </Link>
                ) : (
                  <div
                    key={row.id}
                    className="py-3.5 px-2.5 rounded-xl flex items-center justify-between gap-4"
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-[11px] text-[#68776D] pt-1">
            Showing real logged activity totals for the <strong>{periodLabel.toLowerCase()}</strong>. CO₂e figures are factor-based estimates.
          </p>
        </section>

        {/* Note about active challenges */}
        <section className="rounded-2xl bg-[#F7F8F3] border border-[#DCE8D5] p-5 flex items-start gap-3">
          <Target className="w-5 h-5 text-[#25834D] shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-[#5C6E63]">
            <div className="font-bold text-[#123D30]">Keep logging activities to climb the {period} board</div>
            <p>
              Every sustainable activity you log adds EcoPoints and estimated CO₂e savings to your individual rank, your communities&apos; combined rank, and your member rank automatically.
            </p>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}

export function SimulatorPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123D30]">Ripple Impact Simulator</h1>
          <p className="text-sm text-[#68776D]">Explore what happens when thousands of people adopt one small sustainable habit.</p>
        </div>
        <RippleSimulator />
      </div>
    </AppLayout>
  );
}
