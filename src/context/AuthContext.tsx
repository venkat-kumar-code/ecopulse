import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getApiErrorMessage } from '../services/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  usingSupabase: boolean;
  login: (email: string, password: string) => Promise<void>;
  sendPhoneOtp: (phone: string) => Promise<void>;
  verifyPhoneOtp: (phone: string, token: string) => Promise<void>;
  register: (data: { name: string; email: string; phone?: string; password: string; country?: string; region?: string; city?: string }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  enterDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_USER: UserProfile = {
  id: 'demo-user',
  email: 'jordan.demo@ecopulse.local',
  name: 'Jordan Davis',
  username: 'jordan_demo',
  country: 'United States',
  region: 'Texas',
  city: 'Austin',
  timezone: 'America/Chicago',
  interests: ['Sustainable Commuting', 'Zero Waste', 'Climate Action'],
  ecoPoints: 340,
  isDemo: true,
  publicProfile: true,
  publicActivity: true,
  notifyDailyAction: true,
  notifyWeeklyReport: true,
  onboardingDone: true,
  level: { name: 'Green Explorer', minPoints: 300, nextPoints: 700 },
};

function computeLevel(points: number) {
  if (points >= 1500) return { name: 'Planet Protector', minPoints: 1500, nextPoints: null };
  if (points >= 700) return { name: 'Eco Warrior', minPoints: 700, nextPoints: 1500 };
  if (points >= 300) return { name: 'Green Explorer', minPoints: 300, nextPoints: 700 };
  if (points >= 100) return { name: 'Sprout', minPoints: 100, nextPoints: 300 };
  return { name: 'Seedling', minPoints: 0, nextPoints: 100 };
}

async function fetchSupabaseProfile(userId: string, email: string, fallbackName?: string): Promise<UserProfile> {
  if (!supabase) throw new Error('Supabase client unavailable');
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  const ecoPoints = Number(data?.eco_points ?? 0);
  return {
    id: userId,
    email: data?.email ?? email,
    phone: data?.phone ?? null,
    name: data?.name ?? fallbackName ?? email.split('@')[0],
    username: data?.username ?? null,
    avatarUrl: data?.avatar_url ?? null,
    country: data?.country ?? null,
    region: data?.region ?? null,
    city: data?.city ?? null,
    timezone: data?.timezone ?? 'UTC',
    interests: Array.isArray(data?.interests) ? data.interests : [],
    ecoPoints,
    isDemo: false,
    publicProfile: data?.public_profile ?? true,
    publicActivity: data?.public_activity ?? true,
    notifyDailyAction: data?.notify_daily_action ?? true,
    notifyWeeklyReport: data?.notify_weekly_report ?? true,
    onboardingDone: data?.onboarding_done ?? false,
    level: computeLevel(ecoPoints),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  async function refreshUser() {
    if (localStorage.getItem('ecopulse_demo_mode') === 'true') {
      setUser(DEMO_USER);
      setIsDemoMode(true);
      setLoading(false);
      return;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        const sessionUser = data.session?.user;
        if (sessionUser?.email) {
          const profile = await fetchSupabaseProfile(
            sessionUser.id,
            sessionUser.email,
            sessionUser.user_metadata?.name
          );
          setUser(profile);
          setIsDemoMode(false);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
      return;
    }

    const token = localStorage.getItem('ecopulse_token');
    if (!token) {
      setUser(null);
      setIsDemoMode(false);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get<UserProfile>('/users/me');
      setUser(res.data);
      setIsDemoMode(Boolean(res.data.isDemo));
    } catch {
      localStorage.removeItem('ecopulse_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshUser();
    if (!isSupabaseConfigured || !supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (localStorage.getItem('ecopulse_demo_mode') === 'true') return;
      if (session?.user?.email) {
        void fetchSupabaseProfile(session.user.id, session.user.email, session.user.user_metadata?.name)
          .then((profile) => {
            setUser(profile);
            setIsDemoMode(false);
          })
          .catch(() => {});
      } else {
        setUser(null);
      }
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  async function login(email: string, password: string) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      localStorage.removeItem('ecopulse_demo_mode');
      if (data.user?.email) {
        const profile = await fetchSupabaseProfile(data.user.id, data.user.email, data.user.user_metadata?.name);
        setUser(profile);
        setIsDemoMode(false);
      }
      return;
    }

    try {
      const res = await api.post<{ user: UserProfile; token: string }>('/auth/login', { email, password });
      localStorage.removeItem('ecopulse_demo_mode');
      localStorage.setItem('ecopulse_token', res.data.token);
      setUser(res.data.user);
      setIsDemoMode(Boolean(res.data.user.isDemo));
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Unable to sign in.'));
    }
  }

  async function sendPhoneOtp(phone: string) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Phone OTP login requires Supabase to be configured.');
    }
    const { error } = await supabase.auth.signInWithOtp({ phone: phone.trim() });
    if (error) throw new Error(error.message);
  }

  async function verifyPhoneOtp(phone: string, token: string) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Phone OTP verification requires Supabase to be configured.');
    }
    const { data, error } = await supabase.auth.verifyOtp({
      phone: phone.trim(),
      token: token.trim(),
      type: 'sms',
    });
    if (error) throw new Error(error.message);
    localStorage.removeItem('ecopulse_demo_mode');
    if (data.user) {
      const profile = await fetchSupabaseProfile(
        data.user.id,
        data.user.email || `${data.user.id}@phone.ecopulse.local`,
        data.user.user_metadata?.name
      );
      setUser(profile);
      setIsDemoMode(false);
    }
  }

  async function register(data: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    country?: string;
    region?: string;
    city?: string;
  }) {
    if (isSupabaseConfigured && supabase) {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: { data: { name: data.name, phone: data.phone || null } },
      });
      if (error) throw new Error(error.message);
      localStorage.removeItem('ecopulse_demo_mode');
      if (authData.user?.email) {
        if (data.phone || data.country || data.region || data.city) {
          await supabase
            .from('profiles')
            .update({
              phone: data.phone || null,
              country: data.country ?? null,
              region: data.region ?? null,
              city: data.city ?? null,
            })
            .eq('id', authData.user.id);
        }
        const profile = await fetchSupabaseProfile(authData.user.id, authData.user.email, data.name);
        setUser(profile);
        setIsDemoMode(false);
      }
      return;
    }

    try {
      const res = await api.post<{ user: UserProfile; token: string }>('/auth/register', data);
      localStorage.removeItem('ecopulse_demo_mode');
      localStorage.setItem('ecopulse_token', res.data.token);
      setUser(res.data.user);
      setIsDemoMode(false);
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Unable to create account.'));
    }
  }

  function enterDemoMode() {
    localStorage.removeItem('ecopulse_token');
    localStorage.setItem('ecopulse_demo_mode', 'true');
    setUser(DEMO_USER);
    setIsDemoMode(true);
  }

  function logout() {
    localStorage.removeItem('ecopulse_token');
    localStorage.removeItem('ecopulse_demo_mode');
    setUser(null);
    setIsDemoMode(false);
    if (isSupabaseConfigured && supabase) {
      void supabase.auth.signOut();
    } else {
      void api.post('/auth/logout').catch(() => {});
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        usingSupabase: isSupabaseConfigured,
        login,
        sendPhoneOtp,
        verifyPhoneOtp,
        register,
        logout,
        refreshUser,
        enterDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
