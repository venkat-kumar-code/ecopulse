import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Clock, Droplets, Leaf, Send, Sparkles, Sprout, Zap } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { LogActivityModal } from '../components/LogActivityModal';
import { NatureAtmosphere } from '../components/nature/NatureAtmosphere';
import { OrganicCard } from '../components/nature/OrganicCard';
import { WaterRippleButton } from '../components/nature/WaterRippleButton';
import { DAILY_SDG_ACTIONS } from '../data/sdgs';
import { useReducedMotion } from '../config/animations';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { api, getApiErrorMessage } from '../services/api';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  suggestedAction?: string;
  relatedSdgs?: number[];
}

const SUGGESTED_PROMPTS = [
  { label: 'Reduce my water consumption', icon: Droplets },
  { label: 'Suggest today’s eco action', icon: Sprout },
  { label: 'Help me build sustainable habits', icon: Leaf },
  { label: 'Ideas to lower electricity use', icon: Zap },
];

export function AiCoachPage() {
  const { user, isDemoMode } = useAuth();
  const reduced = useReducedMotion();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: `Welcome to your Digital Greenhouse${user?.name ? `, ${user.name.split(' ')[0]}` : ''}! Ask me for personalized sustainability habits based on your actual activity history, or log an action naturally with AI.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const dailyAction = DAILY_SDG_ACTIONS[new Date().getDate() % DAILY_SDG_ACTIONS.length];

  async function sendPrompt(textToSend: string) {
    const text = textToSend.trim().slice(0, 500);
    if (!text || loading) return;
    if (Date.now() < cooldownUntil) {
      const waitSec = Math.ceil((cooldownUntil - Date.now()) / 1000);
      setError(`Please wait ${waitSec}s before sending another message.`);
      return;
    }

    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setError('');
    setCooldownUntil(Date.now() + 5000);

    if (isDemoMode) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'In Demo Mode, live Gemini API calls are disabled. Sign in with your account on a server configured with GEMINI_API_KEY to chat with your personalized AI Eco Coach.',
          suggestedAction: dailyAction.title,
          relatedSdgs: [dailyAction.sdg],
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        let recentActivities = '';
        if (user) {
          const { data: recentRows } = await supabase
            .from('activities')
            .select('title, category, quantity, unit, performed_at')
            .eq('user_id', user.id)
            .order('performed_at', { ascending: false })
            .limit(8);
          if (recentRows && recentRows.length > 0) {
            recentActivities = recentRows
              .map((r) => `${r.title} (${r.quantity} ${r.unit}, ${r.category})`)
              .join('; ');
          }
        }

        const { data, error: fnErr } = await supabase.functions.invoke<{
          reply?: string;
          suggestedAction?: string;
          relatedSdgs?: number[];
          error?: string;
        }>('ai-eco-coach', {
          body: { message: text, recentActivities },
        });
        if (fnErr) {
          let detailed = fnErr.message;
          try {
            const ctx = (fnErr as unknown as { context?: Response }).context;
            if (ctx && typeof ctx.json === 'function') {
              const errJson = (await ctx.json()) as { error?: string };
              if (errJson?.error) detailed = errJson.error;
            }
          } catch {
            // Keep default message
          }
          throw new Error(detailed);
        }
        if (data?.error) throw new Error(data.error);
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: data?.reply || 'Great step! Keep building consistent sustainable habits.',
            suggestedAction: data?.suggestedAction,
            relatedSdgs: Array.isArray(data?.relatedSdgs) ? data.relatedSdgs : [],
          },
        ]);
        return;
      }

      const res = await api.post<{ reply: string; suggestedAction: string; relatedSdgs: number[] }>('/ai/coach', {
        message: text,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.reply,
          suggestedAction: res.data.suggestedAction,
          relatedSdgs: res.data.relatedSdgs,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendPrompt(input);
  }

  return (
    <AppLayout onQuickLog={() => setModalOpen(true)}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Digital Greenhouse Hero */}
        <section className="relative overflow-hidden rounded-3xl text-[#F7F5EA] p-6 sm:p-8 shadow-sm">
          <NatureAtmosphere variant="greenhouse" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#B9D9A8]/30 text-[#B9D9A8] text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Digital Greenhouse · Powered by Gemini
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">AI Eco Coach</h1>
              <p className="text-xs sm:text-sm text-[#DCE8D5] leading-relaxed">
                Your personal sustainability companion. Current level:{' '}
                <strong className="text-white">{user?.level?.name || 'Seedling'}</strong> ·{' '}
                {(user?.ecoPoints ?? 0).toLocaleString()} EcoPoints.
              </p>
            </div>
            <WaterRippleButton
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(true)}
              className="px-5 py-3 rounded-2xl text-xs font-bold shrink-0 min-h-[44px]"
            >
              <Sparkles className="w-4 h-4" /> Log Activity with AI
            </WaterRippleButton>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Daily Eco Action & Suggested Prompts */}
          <div className="lg:col-span-4 space-y-4">
            <OrganicCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#245A3B]">Daily Eco Action</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#DCE8D5] text-[#163D2B] text-[11px] font-bold">
                  SDG {dailyAction.sdg}
                </span>
              </div>
              <h2 className="text-base font-extrabold text-[#163D2B]">{dailyAction.title}</h2>
              <div className="flex items-center gap-3 text-[11px] text-[#5C6E63]">
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#245A3B]" /> ~5 mins</span>
                <span>· Easy</span>
              </div>
              <WaterRippleButton
                type="button"
                variant="outline"
                onClick={() => setModalOpen(true)}
                className="w-full py-2.5 rounded-xl text-xs font-bold min-h-[40px]"
              >
                Log This Action
              </WaterRippleButton>
            </OrganicCard>

            <div className="rounded-3xl bg-white border border-[#DCE8D5] p-5 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6E63]">Suggested Topics</h3>
              <div className="space-y-2">
                {SUGGESTED_PROMPTS.map(({ label, icon: PromptIcon }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendPrompt(label)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F7F5EA] hover:bg-[#DCE8D5]/60 text-left text-xs font-semibold text-[#163D2B] transition-colors min-h-[42px]"
                  >
                    <PromptIcon className="w-4 h-4 text-[#245A3B] shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Conversational Greenhouse Interface */}
          <div className="lg:col-span-8 rounded-3xl bg-white border border-[#DCE8D5] flex flex-col h-[540px] shadow-xs overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((m, idx) => (
                <motion.div
                  key={idx}
                  initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xl rounded-2xl px-4 py-3.5 text-sm space-y-2 ${
                      m.role === 'user'
                        ? 'bg-[#163D2B] text-[#F7F5EA] rounded-tr-sm'
                        : 'bg-[#F7F5EA] border border-[#DCE8D5] text-[#17251E] rounded-tl-sm'
                    }`}
                  >
                    <p className="leading-relaxed">{m.text}</p>
                    {m.suggestedAction && (
                      <p className="text-xs font-semibold text-[#245A3B]">Suggested next step: {m.suggestedAction}</p>
                    )}
                    {m.relatedSdgs && m.relatedSdgs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.relatedSdgs.map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-0.5 rounded-full bg-white border border-[#DCE8D5] text-[11px] font-bold text-[#163D2B]"
                          >
                            SDG {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              {loading && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#F7F5EA] border border-[#DCE8D5] text-xs text-[#5C6E63]">
                  <Sprout className="w-3.5 h-3.5 text-[#245A3B] animate-pulse" /> Growing a personalized recommendation...
                </div>
              )}
            </div>

            {error && (
              <div role="alert" className="mx-5 mb-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-4 border-t border-[#DCE8D5] bg-[#FCFDF9] flex gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for habit ideas, weekly feedback, or low-waste tips..."
                aria-label="Message AI Eco Coach"
                className="eco-input flex-1"
              />
              <WaterRippleButton
                type="submit"
                variant="primary"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold min-h-[44px]"
              >
                <Send className="w-4 h-4" /> Send
              </WaterRippleButton>
            </form>
          </div>
        </div>
      </div>
      <LogActivityModal open={modalOpen} onClose={() => setModalOpen(false)} onLogged={() => {}} />
    </AppLayout>
  );
}
