import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Droplets, Flame, Leaf, MapPin, Recycle, Sparkles, Users } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { ElementalAvatar, getElementMeta, parseElementAvatar } from '../components/ElementalAvatar';
import { NatureAtmosphere } from '../components/nature/NatureAtmosphere';
import { SeedlingLoader } from '../components/nature/SeedlingLoader';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface MemberProfileData {
  id: string;
  name: string;
  city: string | null;
  country: string | null;
  avatarUrl: string | null;
  ecoPoints: number;
}

interface MemberActivity {
  id: string;
  title: string;
  category: string;
  quantity: number;
  unit: string;
  co2eKg: number;
  waterLitres: number;
  wasteKg: number;
  ecoPoints: number;
  performedAt: string;
}

export function MemberProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const [profile, setProfile] = useState<MemberProfileData | null>(null);
  const [activities, setActivities] = useState<MemberActivity[]>([]);
  const [communities, setCommunities] = useState<{ id: string; name: string }[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadMember() {
      if (!userId || !isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const [{ data: prof, error: profErr }, { data: acts }, { data: mems }, { data: sr }] =
          await Promise.all([
            supabase
              .from('profiles')
              .select('id, name, city, country, avatar_url, eco_points')
              .eq('id', userId)
              .maybeSingle(),
            supabase
              .from('activities')
              .select('id, title, category, quantity, unit, co2e_kg_estimate, water_litres_saved, waste_kg_avoided, eco_points, performed_at')
              .eq('user_id', userId)
              .order('performed_at', { ascending: false })
              .limit(30),
            supabase
              .from('community_memberships')
              .select('community_id')
              .eq('user_id', userId),
            supabase
              .from('streak_records')
              .select('current_streak')
              .eq('user_id', userId)
              .maybeSingle(),
          ]);

        if (profErr) throw new Error(profErr.message);

        let commList: { id: string; name: string }[] = [];
        const commIds = (mems ?? []).map((m) => m.community_id);
        if (commIds.length > 0) {
          const { data: comms } = await supabase
            .from('communities')
            .select('id, name')
            .in('id', commIds)
            .eq('is_public', true);
          commList = (comms ?? []).map((c) => ({ id: c.id, name: c.name }));
        }

        if (!cancelled) {
          setProfile(
            prof
              ? {
                  id: prof.id,
                  name: prof.name || 'EcoPulse Member',
                  city: prof.city ?? null,
                  country: prof.country ?? null,
                  avatarUrl: prof.avatar_url ?? null,
                  ecoPoints: Number(prof.eco_points) || 0,
                }
              : null
          );
          setActivities(
            (acts ?? []).map((a) => ({
              id: a.id,
              title: a.title || 'Sustainable Activity',
              category: a.category || 'nature',
              quantity: Number(a.quantity) || 1,
              unit: a.unit || 'times',
              co2eKg: Number(a.co2e_kg_estimate) || 0,
              waterLitres: Number(a.water_litres_saved) || 0,
              wasteKg: Number(a.waste_kg_avoided) || 0,
              ecoPoints: Number(a.eco_points) || 0,
              performedAt: a.performed_at,
            }))
          );
          setCommunities(commList);
          setStreak(Number(sr?.current_streak) || 0);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load member dashboard.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadMember();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const totalCo2 = activities.reduce((s, a) => s + a.co2eKg, 0);
  const totalWater = activities.reduce((s, a) => s + a.waterLitres, 0);
  const totalWaste = activities.reduce((s, a) => s + a.wasteKg, 0);
  const elementMeta = getElementMeta(parseElementAvatar(profile?.avatarUrl));

  return (
    <AppLayout>
      <div className="space-y-6">
        <Link
          to="/app/challenges"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#25834D] hover:text-[#123D30]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Leaderboard
        </Link>

        {loading ? (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] p-10">
            <SeedlingLoader label="Loading member sustainability journey..." />
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl bg-red-50 border border-red-200 p-6 text-sm text-red-800">
            {error}
          </div>
        ) : !profile ? (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] p-10 text-center text-sm text-[#5C6E63]">
            Member profile not found or is private.
          </div>
        ) : (
          <>
            {/* Hero */}
            <section className="relative overflow-hidden rounded-3xl text-[#F7F5EA] p-6 sm:p-8 shadow-sm">
              <NatureAtmosphere variant="forest" />
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5">
                <ElementalAvatar avatarUrl={profile.avatarUrl} name={profile.name} size="xl" />
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[#B9D9A8]">
                      {elementMeta.label} Spirit
                    </span>
                    {streak > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFF3E0]/20 border border-[#FED7AA]/40 text-[#FED7AA]">
                        <Flame className="w-3 h-3" /> {streak}-day streak
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold">{profile.name}</h1>
                  {(profile.city || profile.country) && (
                    <p className="text-xs sm:text-sm text-[#DCE8D5] inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#B9D9A8]" /> {[profile.city, profile.country].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>
                <div className="px-5 py-3 rounded-2xl bg-white/10 border border-white/15 text-center shrink-0">
                  <div className="text-2xl font-extrabold text-[#B9D9A8]">{profile.ecoPoints.toLocaleString()}</div>
                  <div className="text-[11px] text-[#DCE8D5]">EcoPoints</div>
                </div>
              </div>
            </section>

            {/* Impact Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white border border-[#DCE8D5] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5C6E63]">
                  <Sparkles className="w-3.5 h-3.5 text-[#25834D]" /> Actions Logged
                </div>
                <div className="text-2xl font-extrabold text-[#123D30] mt-1">{activities.length}</div>
              </div>
              <div className="rounded-2xl bg-white border border-[#DCE8D5] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5C6E63]">
                  <Leaf className="w-3.5 h-3.5 text-[#25834D]" /> Est. CO₂e Saved
                </div>
                <div className="text-2xl font-extrabold text-[#25834D] mt-1">{totalCo2.toFixed(1)} kg</div>
              </div>
              <div className="rounded-2xl bg-white border border-[#DCE8D5] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5C6E63]">
                  <Droplets className="w-3.5 h-3.5 text-[#0284C7]" /> Water Saved
                </div>
                <div className="text-2xl font-extrabold text-[#123D30] mt-1">{Math.round(totalWater)} L</div>
              </div>
              <div className="rounded-2xl bg-white border border-[#DCE8D5] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5C6E63]">
                  <Recycle className="w-3.5 h-3.5 text-[#25834D]" /> Waste Avoided
                </div>
                <div className="text-2xl font-extrabold text-[#123D30] mt-1">{totalWaste.toFixed(1)} kg</div>
              </div>
            </div>

            {communities.length > 0 && (
              <section className="rounded-2xl bg-white border border-[#E5EAE2] p-5 space-y-2.5">
                <h2 className="text-sm font-bold text-[#123D30] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#25834D]" /> Communities
                </h2>
                <div className="flex flex-wrap gap-2">
                  {communities.map((c) => (
                    <Link
                      key={c.id}
                      to="/app/communities"
                      className="px-3 py-1.5 rounded-full bg-[#E8F5EC] text-[#123D30] text-xs font-semibold hover:bg-[#CFE5D5]"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Logged Activities */}
            <section className="rounded-2xl bg-white border border-[#E5EAE2] p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#123D30]">Recent Sustainable Actions</h2>
              {activities.length === 0 ? (
                <p className="text-sm text-[#68776D]">No public activities logged yet.</p>
              ) : (
                <div className="divide-y divide-[#EEF1EC]">
                  {activities.map((a) => (
                    <div key={a.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#123D30] truncate">{a.title}</div>
                        <div className="text-xs text-[#68776D] flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="capitalize px-2 py-0.5 rounded-full bg-[#F7F8F3] border border-[#DCE8D5] font-semibold">
                            {a.category}
                          </span>
                          <span>
                            {a.quantity} {a.unit}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(a.performedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-extrabold text-[#25834D]">+{a.ecoPoints} pts</div>
                        <div className="text-[11px] text-[#68776D]">{a.co2eKg.toFixed(2)} kg CO₂e</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}
