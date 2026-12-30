import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Leaf, Sparkles } from 'lucide-react';
import { z } from 'zod';
import { Logo } from '../components/Logo';
import { WaterRippleButton } from '../components/nature/WaterRippleButton';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { api, getApiErrorMessage } from '../services/api';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your full name.'),
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export function LoginPage() {
  const { login, sendPhoneOtp, verifyPhoneOtp, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (authMethod === 'phone') {
      if (!phone.trim() || phone.trim().length < 8) {
        setError('Enter a valid phone number including country code (e.g. +919876543210).');
        return;
      }
      setLoading(true);
      try {
        if (!otpSent) {
          await sendPhoneOtp(phone);
          setOtpSent(true);
          setInfo('OTP sent! Check your SMS messages and enter the code below.');
        } else {
          await verifyPhoneOtp(phone, otp);
          navigate('/app');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Phone sign in failed.');
      } finally {
        setLoading(false);
      }
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Check your inputs.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      navigate('/app');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign in failed.';
      setError(
        msg.toLowerCase().includes('email not confirmed')
          ? 'Email not confirmed. Open your confirmation email, or turn off "Confirm email" in Supabase Dashboard → Authentication → Providers → Email.'
          : msg
      );
    } finally {
      setLoading(false);
    }
  }

  function handleDemo() {
    enterDemoMode();
    navigate('/app');
  }

  return (
    <div className="min-h-screen bg-[#F7F8F3] flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block"><Logo /></Link>
          <h1 className="text-2xl font-extrabold text-[#123D30]">Welcome back</h1>
          <p className="text-sm text-[#68776D]">Sign in to continue tracking your sustainability ripple.</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-[#DCE8D5] p-6 sm:p-8 shadow-sm space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F5EA] border border-[#DCE8D5]">
            <button
              type="button"
              onClick={() => { setAuthMethod('email'); setError(''); setInfo(''); }}
              className={`py-2 rounded-lg text-xs font-bold min-h-[38px] ${
                authMethod === 'email' ? 'bg-white text-[#163D2B] shadow-xs' : 'text-[#5C6E63]'
              }`}
            >
              Email
            </button>
            <button
              type="button"
              onClick={() => { setAuthMethod('phone'); setError(''); setInfo(''); }}
              className={`py-2 rounded-lg text-xs font-bold min-h-[38px] ${
                authMethod === 'phone' ? 'bg-white text-[#163D2B] shadow-xs' : 'text-[#5C6E63]'
              }`}
            >
              Phone (OTP)
            </button>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="p-3 rounded-xl bg-[#E8F5EC] border border-[#B9D9A8] text-xs text-[#163D2B] font-medium">
              {info}
            </div>
          )}

          {authMethod === 'email' ? (
            <>
              <label className="block text-xs font-semibold text-[#17251E]">
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="eco-input mt-1.5"
                  required
                />
              </label>

              <label className="block text-xs font-semibold text-[#17251E]">
                Password
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="eco-input pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#5C6E63] hover:text-[#163D2B] rounded-lg"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>
            </>
          ) : (
            <>
              <label className="block text-xs font-semibold text-[#17251E]">
                Phone number (with country code)
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="eco-input mt-1.5"
                  required
                />
              </label>
              {otpSent && (
                <label className="block text-xs font-semibold text-[#17251E]">
                  Verification code (OTP)
                  <input
                    type="text"
                    inputMode="numeric"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    className="eco-input mt-1.5"
                    required
                  />
                </label>
              )}
            </>
          )}

          <WaterRippleButton
            type="submit"
            variant="primary"
            disabled={loading}
            className="w-full py-3 rounded-xl font-semibold text-sm min-h-[44px]"
          >
            {loading
              ? 'Please wait...'
              : authMethod === 'phone'
              ? otpSent
                ? 'Verify OTP & Sign In'
                : 'Send OTP'
              : 'Sign In'}
          </WaterRippleButton>

          <div className="relative py-2 text-center">
            <span className="bg-white px-2 text-[11px] text-[#68776D] relative z-10">or</span>
            <div className="absolute inset-x-0 top-1/2 border-t border-[#E5EAE2]" />
          </div>

          <button
            type="button"
            onClick={handleDemo}
            className="w-full py-3 rounded-xl bg-[#E8F5EC] text-[#123D30] font-semibold text-sm hover:bg-[#d6eedc] transition-colors inline-flex items-center justify-center gap-2 min-h-[44px]"
          >
            <Sparkles className="w-4 h-4 text-[#25834D]" /> Preview Interactive Demo Mode
          </button>
        </form>

        <p className="text-center text-xs text-[#68776D]">
          New to EcoPulse?{' '}
          <Link to="/register" className="font-bold text-[#25834D] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = registerSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Check your registration details.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await register({ name, email, phone: phone.trim() || undefined, password, country: country || undefined, city: city || undefined });
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8F3] flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block"><Logo /></Link>
          <h1 className="text-2xl font-extrabold text-[#123D30]">Start your EcoPulse journey</h1>
          <p className="text-sm text-[#68776D]">Create your account to track habits, earn EcoPoints, and join communities.</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-[#DCE8D5] p-6 sm:p-8 shadow-sm space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <label className="block text-xs font-semibold text-[#17251E]">
            Full name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="eco-input mt-1.5"
              required
            />
          </label>

          <label className="block text-xs font-semibold text-[#17251E]">
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="eco-input mt-1.5"
              required
            />
          </label>

          <label className="block text-xs font-semibold text-[#17251E]">
            Phone number (optional)
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="eco-input mt-1.5"
            />
          </label>

          <label className="block text-xs font-semibold text-[#17251E]">
            Password (minimum 8 characters)
            <div className="relative mt-1.5">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="eco-input pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#5C6E63] hover:text-[#163D2B] rounded-lg"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#17251E]">
              Country (optional)
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. India"
                className="mt-1.5 w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#17251E]">
              City (optional)
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="mt-1.5 w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#25834D] text-white font-semibold text-sm hover:bg-[#123D30] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 min-h-[44px]"
          >
            {loading ? 'Creating account...' : 'Create Account'} <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-xs text-[#68776D]">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#25834D] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

const INTEREST_OPTIONS = [
  'Sustainable Commuting',
  'Zero Waste',
  'Water Conservation',
  'Clean Energy',
  'Plant-Forward Food',
  'Urban Trees & Nature',
  'UN SDGs Education',
];

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [country, setCountry] = useState(user?.country || '');
  const [region, setRegion] = useState(user?.region || '');
  const [city, setCity] = useState(user?.city || '');
  const [interests, setInterests] = useState<string[]>(user?.interests || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleInterest(item: string) {
    setInterests((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));
  }

  async function saveOnboarding(skip = false) {
    setSaving(true);
    setError('');
    try {
      if (isSupabaseConfigured && supabase && user) {
        const { error: supaError } = await supabase.from('profiles').upsert({
          id: user.id,
          email: user.email,
          name: user.name,
          ...(skip
            ? {}
            : {
                country: country || null,
                region: region || null,
                city: city || null,
                interests,
              }),
          onboarding_done: true,
          updated_at: new Date().toISOString(),
        });
        if (supaError) {
          throw new Error(supaError.message);
        }
        await refreshUser();
        navigate('/app');
        return;
      }

      await api.patch('/users/me', {
        ...(skip ? {} : { country: country || null, region: region || null, city: city || null, interests }),
        onboardingDone: true,
      });
      await refreshUser();
      navigate('/app');
    } catch (err) {
      setError(
        err instanceof Error && isSupabaseConfigured
          ? `Could not save to Supabase: ${err.message}. Make sure you ran supabase/migrations/20261230_initial_ecopulse.sql in the Supabase SQL Editor.`
          : getApiErrorMessage(err)
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8F3] flex flex-col justify-center px-4 py-12">
      <div className="max-w-lg w-full mx-auto rounded-2xl bg-white border border-[#E5EAE2] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#25834D] grid place-items-center">
            <Leaf className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-[#123D30]">Personalize your EcoPulse space</h1>
            <p className="text-xs text-[#68776D]">All fields are optional — you can update them anytime in Settings.</p>
          </div>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block text-xs font-semibold text-[#17251E]">
            Country
            <input value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DFD4] px-3 py-2 text-sm min-h-[44px]" />
          </label>
          <label className="block text-xs font-semibold text-[#17251E]">
            State / Region
            <input value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DFD4] px-3 py-2 text-sm min-h-[44px]" />
          </label>
          <label className="block text-xs font-semibold text-[#17251E]">
            City
            <input value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DFD4] px-3 py-2 text-sm min-h-[44px]" />
          </label>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#17251E]">Sustainability interests</span>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => {
              const active = interests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors min-h-[40px] inline-flex items-center gap-1.5 ${
                    active ? 'bg-[#123D30] text-white border-[#123D30]' : 'bg-[#F7F8F3] text-[#17251E] border-[#E5EAE2]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveOnboarding(false)}
            className="flex-1 py-3 rounded-xl bg-[#25834D] text-white font-semibold text-sm hover:bg-[#123D30] min-h-[44px]"
          >
            {saving ? 'Saving...' : 'Save & Continue'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveOnboarding(true)}
            className="px-5 py-3 rounded-xl border border-[#D4DFD4] text-sm font-semibold text-[#68776D] hover:bg-[#F7F8F3] min-h-[44px]"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
