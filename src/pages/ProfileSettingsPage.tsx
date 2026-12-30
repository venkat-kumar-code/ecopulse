import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Check, Shield, Sparkles, Trash2 } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import {
  ElementalAvatar,
  ElementalAvatarPicker,
  formatElementAvatarValue,
  parseElementAvatar,
  type ElementKey,
} from '../components/ElementalAvatar';
import { AchievementFanOut, type FanBadge } from '../components/nature/AchievementFanOut';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { syncAndLoadUserBadges } from '../lib/achievements';
import { api, getApiErrorMessage } from '../services/api';

interface EarnedBadge {
  id: string;
  earnedAt: string;
  badge: {
    id: string;
    name: string;
    description: string;
  };
}

export function ProfileSettingsPage({ tab = 'profile' }: { tab?: 'profile' | 'settings' }) {
  const { user, isDemoMode, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [country, setCountry] = useState(user?.country || '');
  const [region, setRegion] = useState(user?.region || '');
  const [city, setCity] = useState(user?.city || '');
  const [avatarElement, setAvatarElement] = useState<ElementKey>(
    parseElementAvatar(user?.avatarUrl) ?? 'earth'
  );
  const [publicProfile, setPublicProfile] = useState(user?.publicProfile ?? true);
  const [publicActivity, setPublicActivity] = useState(user?.publicActivity ?? true);
  const [notifyDailyAction, setNotifyDailyAction] = useState(user?.notifyDailyAction ?? true);
  const [notifyWeeklyReport, setNotifyWeeklyReport] = useState(user?.notifyWeeklyReport ?? true);
  const [badges, setBadges] = useState<EarnedBadge[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fanBadges: FanBadge[] = isDemoMode
    ? [
      { id: 'demo-first-ripple', name: 'First Ripple', description: 'Logged your first sustainable action and started a wave of change.', earnedAt: new Date(Date.now() - 2 * 86400000).toISOString() },
      { id: 'demo-green-commute', name: 'Green Commuter', description: 'Chose a lower-impact way to travel and helped make your community greener.', earnedAt: new Date(Date.now() - 86400000).toISOString() },
    ]
    : badges.map(({ id, earnedAt, badge }) => ({ id, name: badge.name, description: badge.description, earnedAt }));

  useEffect(() => {
    if (user) {
      setName(user.name);
      setCountry(user.country || '');
      setRegion(user.region || '');
      setCity(user.city || '');
      const parsed = parseElementAvatar(user.avatarUrl);
      if (parsed) setAvatarElement(parsed);
      setPublicProfile(user.publicProfile);
      setPublicActivity(user.publicActivity);
      setNotifyDailyAction(user.notifyDailyAction);
      setNotifyWeeklyReport(user.notifyWeeklyReport);
    }
    if (!isDemoMode && isSupabaseConfigured && user) {
      syncAndLoadUserBadges(user.id)
        .then(({ badges: synced }) => setBadges(synced))
        .catch((err) => {
          console.error('[profile] badge sync failed:', err);
          setError(err instanceof Error ? err.message : 'Could not load earned badges.');
        });
    } else if (!isDemoMode && !isSupabaseConfigured) {
      api.get<EarnedBadge[]>('/users/me/badges').then((r) => setBadges(r.data)).catch(() => { });
    }
  }, [user, isDemoMode]);

  async function handleAvatarSelect(next: ElementKey) {
    setAvatarElement(next);
    setMessage('');
    setError('');
    try {
      localStorage.setItem('ecopulse-avatar-element', next);
    } catch {
      // ignore storage errors
    }
    if (!isDemoMode && isSupabaseConfigured && supabase && user) {
      try {
        const { error: updErr } = await supabase
          .from('profiles')
          .update({ avatar_url: formatElementAvatarValue(next) })
          .eq('id', user.id);
        if (updErr) throw new Error(updErr.message);
        await refreshUser();
        setMessage(`Avatar updated to ${next.charAt(0).toUpperCase() + next.slice(1)}!`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not save avatar.');
      }
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoMode) {
      setError('Sign in with a real account to save profile changes.');
      return;
    }
    setSaving(true);
    setMessage('');
    setError('');
    try {
      if (isSupabaseConfigured && supabase && user) {
        const { error: updErr } = await supabase
          .from('profiles')
          .update({
            name: name.trim(),
            country: country.trim() || null,
            region: region.trim() || null,
            city: city.trim() || null,
            avatar_url: formatElementAvatarValue(avatarElement),
          })
          .eq('id', user.id);
        if (updErr) throw new Error(updErr.message);
        await refreshUser();
        setMessage('Profile, avatar, and location saved to Supabase.');
        return;
      }

      await api.patch('/users/me', {
        name,
        country: country || null,
        region: region || null,
        city: city || null,
        publicProfile,
        publicActivity,
        notifyDailyAction,
        notifyWeeklyReport,
      });
      await refreshUser();
      setMessage('Profile and preferences saved.');
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (isDemoMode) return;
    if (!window.confirm('Are you sure you want to permanently delete your EcoPulse account and data?')) return;
    try {
      await api.delete('/users/me');
      logout();
      navigate('/');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123D30]">
            {tab === 'profile' ? 'Your EcoPulse Profile' : 'Account & Privacy Settings'}
          </h1>
          <p className="text-sm text-[#68776D]">{user?.email}</p>
        </div>

        {message && <div className="p-3.5 rounded-xl bg-[#E8F5EC] border border-[#CFE5D5] text-xs font-semibold text-[#123D30]">{message}</div>}
        {error && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

        {/* Elemental Avatar Selector */}
        <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#123D30] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#25834D]" /> Choose Your Elemental Avatar
              </h2>
              <p className="text-xs text-[#68776D] mt-0.5">
                Pick Water, Fire, Earth, Air, or Sky — switch anytime! It appears on your profile, leaderboard, and Ripple Map pin.
              </p>
            </div>
            <ElementalAvatar element={avatarElement} name={user?.name || 'You'} size="lg" />
          </div>
          <ElementalAvatarPicker value={avatarElement} onChange={handleAvatarSelect} />
        </section>

        {/* Level & Badges */}
        <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-4">
          <div className="rounded-2xl bg-gradient-to-b from-[#f4f8ef] to-white py-5">
            <AchievementFanOut name={user?.name || 'Eco Explorer'} badges={fanBadges} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#25834D]">Current Level</span>
              <h2 className="text-xl font-extrabold text-[#123D30]">{user?.level?.name || 'Seedling'}</h2>
            </div>
            <div className="text-right">
              <div className="text-2xl font-extrabold text-[#25834D]">{(user?.ecoPoints ?? 0).toLocaleString()}</div>
              <div className="text-xs text-[#68776D]">
                {user?.level?.nextPoints ? `${user.level.nextPoints - (user?.ecoPoints ?? 0)} pts to next level` : 'Top level reached!'}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#EEF1EC]">
            <h3 className="text-sm font-bold text-[#123D30] flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-[#25834D]" /> Earned Badges ({fanBadges.length})
            </h3>
            {fanBadges.length === 0 ? (
              <p className="text-xs text-[#68776D]">Log activities and conserve resources to unlock badges.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {fanBadges.map((badge) => (
                  <div key={badge.id} className="p-3.5 rounded-xl bg-[#E8F5EC]/70 border border-[#B9D9A8] flex items-start gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#25834D] text-white grid place-items-center shrink-0">
                      <Award className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#123D30]">{badge.name}</div>
                      <div className="text-xs text-[#5C6E63]">{badge.description}</div>
                      {badge.earnedAt && (
                        <div className="text-[10px] font-semibold text-[#25834D] mt-1">
                          Earned {new Date(badge.earnedAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Edit Form */}
        <form onSubmit={handleSave} className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#123D30]">Profile & Location</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-semibold">
              Full name
              <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]" required />
            </label>
            <label className="block text-xs font-semibold">
              Country
              <input value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]" />
            </label>
            <label className="block text-xs font-semibold">
              State / Region
              <input value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]" />
            </label>
            <label className="block text-xs font-semibold">
              City
              <input value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]" />
            </label>
          </div>

          <div className="pt-3 border-t border-[#EEF1EC] space-y-2.5">
            <h3 className="text-sm font-bold text-[#123D30] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#25834D]" /> Privacy & Notifications
            </h3>
            <label className="flex items-center gap-3 text-sm cursor-pointer min-h-[36px]">
              <input type="checkbox" checked={publicProfile} onChange={(e) => setPublicProfile(e.target.checked)} className="accent-[#25834D] w-4 h-4" />
              Show my profile on public leaderboards
            </label>
            <label className="flex items-center gap-3 text-sm cursor-pointer min-h-[36px]">
              <input type="checkbox" checked={publicActivity} onChange={(e) => setPublicActivity(e.target.checked)} className="accent-[#25834D] w-4 h-4" />
              Allow my activities to appear in community feeds
            </label>
            <label className="flex items-center gap-3 text-sm cursor-pointer min-h-[36px]">
              <input type="checkbox" checked={notifyDailyAction} onChange={(e) => setNotifyDailyAction(e.target.checked)} className="accent-[#25834D] w-4 h-4" />
              Daily SDG action reminders
            </label>
            <label className="flex items-center gap-3 text-sm cursor-pointer min-h-[36px]">
              <input type="checkbox" checked={notifyWeeklyReport} onChange={(e) => setNotifyWeeklyReport(e.target.checked)} className="accent-[#25834D] w-4 h-4" />
              Weekly community impact summaries
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25834D] text-white text-sm font-semibold hover:bg-[#123D30] min-h-[44px]"
          >
            <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {!isDemoMode && (
          <div className="rounded-2xl bg-white border border-red-200 p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-red-700">Delete Account</h2>
              <p className="text-xs text-[#68776D]">Permanently remove your account, activities, and memberships.</p>
            </div>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 min-h-[44px]"
            >
              <Trash2 className="w-4 h-4" /> Delete Account
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
