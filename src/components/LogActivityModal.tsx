import { useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { CLIENT_FACTORS } from '../data/sdgs';
import { api, getApiErrorMessage } from '../services/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { syncAndLoadUserBadges } from '../lib/achievements';
import { useAuth } from '../context/AuthContext';

interface LogActivityModalProps {
  open: boolean;
  onClose: () => void;
  onLogged: (message: string) => void;
}

interface ParsedPreview {
  parsed: {
    category: 'transport' | 'water' | 'waste' | 'energy' | 'food' | 'nature';
    activity: string;
    quantity: number | null;
    unit: string;
    baseline: string;
    factorKey: string | null;
    missing_information: string[];
    sdgs: number[];
    message: string;
  };
  previewImpact: {
    co2eKgSaved: number;
    waterLitresSaved: number;
    wasteKgAvoided: number;
    ecoPoints: number;
    factorSource: string;
    assumptions: string;
    estimateAvailable: boolean;
  } | null;
}

export function LogActivityModal({ open, onClose, onLogged }: LogActivityModalProps) {
  const { user, isDemoMode, refreshUser } = useAuth();
  const [mode, setMode] = useState<'ai' | 'manual'>('ai');
  const [naturalText, setNaturalText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [preview, setPreview] = useState<ParsedPreview | null>(null);

  // Editable confirmation fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('transport');
  const [factorKey, setFactorKey] = useState(CLIENT_FACTORS[0].key);
  const [quantity, setQuantity] = useState('5');
  const [unit, setUnit] = useState('km');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const selectedFactor = CLIENT_FACTORS.find((f) => f.key === factorKey) ?? CLIENT_FACTORS[0];

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!naturalText.trim()) return;
    setAnalyzing(true);
    setError('');
    try {
      if (isSupabaseConfigured && supabase && user) {
        const availableFactors = CLIENT_FACTORS.map(
          (f) => `${f.key} (${f.category}): ${f.label} [unit: ${f.unit}]`
        ).join('\n');

        const { data, error: fnErr } = await supabase.functions.invoke('ai-eco-coach', {
          body: {
            mode: 'analyze',
            text: naturalText.trim(),
            availableFactors,
          },
        });

        if (fnErr) {
          let detail = fnErr.message;
          try {
            const ctx = (fnErr as { context?: Response }).context;
            if (ctx && typeof ctx.json === 'function') {
              const body = await ctx.json();
              if (body?.error) detail = String(body.error);
            }
          } catch {
            // keep default error message
          }
          throw new Error(detail);
        }

        const parsed = data as ParsedPreview['parsed'];
        const matchedFactor =
          (parsed.factorKey ? CLIENT_FACTORS.find((f) => f.key === parsed.factorKey) : undefined) ??
          CLIENT_FACTORS.find((f) => f.category === parsed.category) ??
          CLIENT_FACTORS[0];
        const qty = parsed.quantity && parsed.quantity > 0 ? parsed.quantity : 1;

        setPreview({
          parsed: {
            ...parsed,
            factorKey: matchedFactor.key,
          },
          previewImpact: {
            co2eKgSaved: Number((matchedFactor.co2eKgPerUnit * qty).toFixed(3)),
            waterLitresSaved: Number((matchedFactor.waterLitresPerUnit * qty).toFixed(1)),
            wasteKgAvoided: Number((matchedFactor.wasteKgPerUnit * qty).toFixed(3)),
            ecoPoints: Math.min(150, Math.max(5, Math.round(matchedFactor.ecoPointsPerUnit * qty))),
            factorSource: matchedFactor.source,
            assumptions: matchedFactor.assumptions,
            estimateAvailable: true,
          },
        });
        setTitle(parsed.activity || matchedFactor.label);
        setCategory(parsed.category || matchedFactor.category);
        setFactorKey(matchedFactor.key);
        setQuantity(parsed.quantity ? String(parsed.quantity) : '1');
        setUnit(parsed.unit || matchedFactor.unit);
        return;
      }

      const res = await api.post<ParsedPreview>('/ai/analyze', { text: naturalText });
      setPreview(res.data);
      setTitle(res.data.parsed.activity);
      setCategory(res.data.parsed.category);
      if (res.data.parsed.factorKey) setFactorKey(res.data.parsed.factorKey);
      setQuantity(res.data.parsed.quantity ? String(res.data.parsed.quantity) : '1');
      setUnit(res.data.parsed.unit || 'times');
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleConfirmSave(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Enter a positive quantity.');
      return;
    }

    if (isDemoMode) {
      try {
        const factor = CLIENT_FACTORS.find((item) => item.key === factorKey) ?? selectedFactor;
        const raw = localStorage.getItem('ecopulse-demo-activities');
        const records = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(records)) throw new Error('Stored demo records could not be read.');
        records.unshift({
          id: crypto.randomUUID(),
          title: title.trim() || factor.label,
          category: mode === 'manual' ? factor.category : category,
          quantity: qty,
          unit: mode === 'manual' ? factor.unit : unit,
          co2eKgSaved: Number((factor.co2eKgPerUnit * qty).toFixed(3)),
          waterLitresSaved: Number((factor.waterLitresPerUnit * qty).toFixed(1)),
          ecoPoints: Math.round(factor.ecoPointsPerUnit * qty),
          performedAt: new Date().toISOString(),
        });
        localStorage.setItem('ecopulse-demo-activities', JSON.stringify(records));
        onLogged(`Saved locally! +${Math.round(factor.ecoPointsPerUnit * qty)} EcoPoints earned.`);
        setNaturalText('');
        setPreview(null);
        onClose();
      } catch {
        setError('Your action could not be saved in this browser. Check storage access and try again.');
      }
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      if (isSupabaseConfigured && supabase && user) {
        const factor = CLIENT_FACTORS.find((item) => item.key === factorKey) ?? selectedFactor;
        const co2 = Number((factor.co2eKgPerUnit * qty).toFixed(3));
        const water = Number((factor.waterLitresPerUnit * qty).toFixed(1));
        const waste = Number((factor.wasteKgPerUnit * qty).toFixed(3));
        const pts = Math.min(150, Math.max(5, Math.round(factor.ecoPointsPerUnit * qty)));

        const { error: actErr } = await supabase.from('activities').insert({
          user_id: user.id,
          category: mode === 'manual' ? factor.category : category,
          title: title.trim() || factor.label,
          quantity: qty,
          unit: mode === 'manual' ? factor.unit : unit,
          co2e_kg_estimate: co2,
          water_litres_saved: water,
          waste_kg_avoided: waste,
          eco_points: pts,
          sdg_numbers: factor.sdgNumbers,
          is_public: true,
          performed_at: new Date().toISOString(),
        });
        if (actErr) throw new Error(actErr.message);

        await supabase
          .from('profiles')
          .update({ eco_points: (user.ecoPoints ?? 0) + pts })
          .eq('id', user.id);

        // Update streak record
        const { data: sr } = await supabase
          .from('streak_records')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
        const today = new Date().toISOString().slice(0, 10);
        const lastDay = sr?.last_completed_at ? String(sr.last_completed_at).slice(0, 10) : null;
        if (lastDay !== today) {
          const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
          const nextStreak = lastDay === yesterday ? (sr?.current_streak ?? 0) + 1 : 1;
          const longest = Math.max(sr?.longest_streak ?? 0, nextStreak);
          await supabase.from('streak_records').upsert({
            user_id: user.id,
            current_streak: nextStreak,
            longest_streak: longest,
            growth_stage: Math.min(7, ((nextStreak - 1) % 7) + 1),
            status: 'active',
            last_completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }

        let badgeNote = '';
        try {
          const { newlyUnlocked } = await syncAndLoadUserBadges(user.id);
          if (newlyUnlocked.length > 0) {
            badgeNote = ` Unlocked badge: ${newlyUnlocked.join(', ')}!`;
          }
        } catch {
          // Badge sync failure should never block saving an activity
        }

        await refreshUser();
        onLogged(`Saved to Supabase! +${pts} EcoPoints earned.${badgeNote}`);
        setNaturalText('');
        setPreview(null);
        onClose();
        return;
      }

      const res = await api.post<{ ecoPointsAwarded: number; newlyEarnedBadges: string[] }>('/activities', {
        title: title.trim() || selectedFactor.label,
        category: mode === 'manual' ? selectedFactor.category : category,
        quantity: qty,
        unit: mode === 'manual' ? selectedFactor.unit : unit,
        factorKey: mode === 'manual' ? selectedFactor.key : factorKey,
      });
      const badgeNote =
        res.data.newlyEarnedBadges.length > 0
          ? ` Unlocked badge: ${res.data.newlyEarnedBadges.join(', ')}!`
          : '';
      onLogged(`Saved! +${res.data.ecoPointsAwarded} EcoPoints earned.${badgeNote}`);
      void refreshUser().catch(() => {});
      setNaturalText('');
      setPreview(null);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#123D30]/50 backdrop-blur-xs grid place-items-center p-4 overflow-y-auto"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-[#E5EAE2] p-6 shadow-xl relative my-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 rounded-lg text-[#68776D] hover:bg-[#F7F8F3] min-w-[40px] min-h-[40px] grid place-items-center"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-xl font-extrabold text-[#123D30]">Log a Sustainable Activity</h2>
        <p className="text-xs text-[#68776D] mt-1">Use AI natural-language parsing or pick a verified factor directly.</p>

        <div className="grid grid-cols-2 gap-2 mt-4 p-1 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2]">
          <button
            type="button"
            onClick={() => { setMode('ai'); setError(''); }}
            className={`py-2 rounded-lg text-xs font-bold min-h-[40px] inline-flex items-center justify-center gap-1.5 ${
              mode === 'ai' ? 'bg-white text-[#123D30] shadow-xs' : 'text-[#68776D]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#25834D]" /> AI Natural Input
          </button>
          <button
            type="button"
            onClick={() => { setMode('manual'); setError(''); }}
            className={`py-2 rounded-lg text-xs font-bold min-h-[40px] ${
              mode === 'manual' ? 'bg-white text-[#123D30] shadow-xs' : 'text-[#68776D]'
            }`}
          >
            Quick Manual Log
          </button>
        </div>

        {error && <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

        {mode === 'ai' ? (
          <div className="mt-4 space-y-4">
            <form onSubmit={handleAnalyze} className="space-y-3">
              <label className="block text-xs font-semibold text-[#17251E]">
                What did you do today?
                <textarea
                  rows={2}
                  value={naturalText}
                  onChange={(e) => setNaturalText(e.target.value)}
                  placeholder="e.g. I cycled 8 km instead of using my petrol bike."
                  className="mt-1.5 w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={analyzing || isDemoMode}
                className="w-full py-2.5 rounded-xl bg-[#123D30] text-white text-xs font-bold hover:bg-[#25834D] disabled:opacity-60 min-h-[44px]"
              >
                {isDemoMode
                  ? 'Sign in with Gemini configured to use AI parsing (or use Quick Manual Log)'
                  : analyzing
                  ? 'Analyzing with Gemini...'
                  : 'Analyze with AI'}
              </button>
            </form>

            {preview && (
              <form onSubmit={handleConfirmSave} className="rounded-xl bg-[#F7F8F3] border border-[#DCE6DA] p-4 space-y-3">
                <div className="text-xs font-bold text-[#25834D]">Review & Confirm Before Saving</div>
                <p className="text-xs text-[#17251E]">{preview.parsed.message}</p>

                {preview.parsed.missing_information.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-[#FFF8E6] border border-[#F2DFB3] text-xs text-[#7A571A]">
                    Missing details: {preview.parsed.missing_information.join(', ')}. Please verify quantity below.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block text-[11px] font-semibold">
                    Activity
                    <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]" required />
                  </label>
                  <label className="block text-[11px] font-semibold">
                    Quantity ({unit})
                    <input type="number" step="any" min="0.1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]" required />
                  </label>
                </div>

                {preview.previewImpact && (
                  <div className="text-[11px] text-[#68776D] bg-white rounded-lg p-2.5 border border-[#E5EAE2]">
                    Estimated impact: <strong>{preview.previewImpact.co2eKgSaved} kg CO₂e</strong> ·{' '}
                    <strong>{preview.previewImpact.waterLitresSaved} L water</strong> ·{' '}
                    Source: {preview.previewImpact.factorSource}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#25834D] text-white text-xs font-bold hover:bg-[#123D30] inline-flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <Check className="w-4 h-4" /> {submitting ? 'Saving...' : 'Confirm & Save Activity'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleConfirmSave} className="mt-4 space-y-4">
            <label className="block text-xs font-semibold text-[#17251E]">
              Action type
              <select
                value={factorKey}
                onChange={(e) => {
                  const f = CLIENT_FACTORS.find((x) => x.key === e.target.value);
                  setFactorKey(e.target.value);
                  if (f) {
                    setTitle(f.label);
                    setUnit(f.unit);
                    setCategory(f.category);
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-[#D4DFD4] bg-white px-3 py-2.5 text-sm min-h-[44px]"
              >
                {CLIENT_FACTORS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label} ({f.unit})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#17251E]">
              Quantity ({selectedFactor.unit})
              <input
                type="number"
                step="any"
                min="0.1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]"
                required
              />
            </label>

            <div className="rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] p-3 text-xs text-[#68776D]">
              <strong className="text-[#123D30]">Estimated impact:</strong>{' '}
              {(selectedFactor.co2eKgPerUnit * (Number(quantity) || 0)).toFixed(2)} kg CO₂e ·{' '}
              {Math.round(selectedFactor.waterLitresPerUnit * (Number(quantity) || 0))} L water
              <div className="mt-1 text-[11px]">Source: {selectedFactor.source} ({selectedFactor.version})</div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#25834D] text-white text-sm font-bold hover:bg-[#123D30] inline-flex items-center justify-center gap-2 min-h-[44px]"
            >
              <Check className="w-4 h-4" /> {submitting ? 'Saving...' : 'Confirm & Save'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
