import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Globe2, Sparkles } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CLIENT_FACTORS, OFFICIAL_SDGS } from '../data/sdgs';
import { api, getApiErrorMessage } from '../services/api';

export function SdgDetailPage() {
  const { id } = useParams();
  const goalNumber = Number(id);
  const goal = OFFICIAL_SDGS.find((g) => g.number === goalNumber);

  const [question, setQuestion] = useState('');
  const [aiResponse, setAiResponse] = useState<{ answer: string; practicalAction: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!goal) {
    return (
      <PublicLayout>
        <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#123D30]">Goal not found</h1>
          <Link to="/sdgs" className="inline-flex items-center gap-2 text-sm font-semibold text-[#25834D]">
            <ArrowLeft className="w-4 h-4" /> Back to all 17 goals
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const relatedGoals = OFFICIAL_SDGS.filter((g) => goal.relatedGoals.includes(g.number));
  const linkedFactors = CLIENT_FACTORS.filter((f) => f.sdgNumbers.includes(goal.number));

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/sdg-explain', { question, goalNumber: goal!.number });
      setAiResponse(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div
        style={{ background: `linear-gradient(135deg, ${goal.color} 0%, #163D2B 100%)` }}
        className="relative overflow-hidden text-white"
      >
        <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full opacity-20" aria-hidden="true">
          <circle cx={200 + (goal.number * 47) % 850} cy="40" r="140" fill="#FFFFFF" fillOpacity="0.25" />
          <path d="M0 175 Q300 125 600 175 T1200 160 L1200 220 L0 220 Z" fill="#FFFFFF" fillOpacity="0.16" />
        </svg>
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-4">
          <Link to="/sdgs" className="eco-link text-xs font-semibold text-white/90 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> All 17 Sustainable Development Goals
          </Link>
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-white/20 border border-white/25 grid place-items-center text-2xl font-extrabold">
              {String(goal.number).padStart(2, '0')}
            </span>
            <div>
              <p className="text-xs uppercase tracking-widest font-bold text-white/85">UN Sustainable Development Goal {goal.number}</p>
              <h1 className="text-3xl sm:text-4xl font-extrabold">{goal.title}</h1>
            </div>
          </div>
          <p className="text-base sm:text-lg text-white/95 max-w-3xl">{goal.shortDesc}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-2">
            <h2 className="text-lg font-bold text-[#123D30]">Simple Explanation</h2>
            <p className="text-sm text-[#17251E] leading-relaxed">{goal.simpleExplanation}</p>
          </section>
          <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-2">
            <h2 className="text-lg font-bold text-[#123D30]">Why This Goal Matters</h2>
            <p className="text-sm text-[#17251E] leading-relaxed">{goal.whyItMatters}</p>
          </section>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#123D30]">Major Global Challenges</h2>
            <ul className="space-y-2 text-sm text-[#68776D]">
              {goal.globalChallenges.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Globe2 className="w-4 h-4 text-[#25834D] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#123D30]">Examples of Real-World Problems</h2>
            <ul className="space-y-2 text-sm text-[#68776D]">
              {goal.realWorldProblems.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25834D] mt-2 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-2xl bg-[#E8F5EC]/60 border border-[#CFE5D5] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#123D30]">What Individuals Can Do</h2>
            <ul className="space-y-2 text-sm text-[#17251E]">
              {goal.individualActions.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#25834D] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#123D30]">What Communities Can Do</h2>
            <ul className="space-y-2 text-sm text-[#17251E]">
              {goal.communityActions.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#25834D] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Connection to EcoPulse */}
        <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#123D30]">Connection to EcoPulse</h2>
              <p className="text-xs text-[#68776D] mt-0.5">
                Individual actions do not achieve an SDG alone — they contribute toward relevant goals alongside collective policy and community efforts.
              </p>
            </div>
            <Link
              to="/app"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25834D] text-white text-xs font-semibold hover:bg-[#123D30] min-h-[40px]"
            >
              Log a Contributing Action <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {linkedFactors.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {linkedFactors.map((f) => (
                <div key={f.key} className="p-3.5 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2]">
                  <div className="font-semibold text-sm text-[#123D30]">{f.label}</div>
                  <div className="text-xs text-[#68776D] mt-1">Category: {f.category} · Unit: {f.unit}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#68776D]">
              You can connect community initiatives, awareness actions, and shared challenges to Goal {goal.number} in your EcoPulse community.
            </p>
          )}
        </section>

        {/* AI Explainer scoped to this SDG */}
        <section className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#25834D]" />
            <h2 className="text-lg font-bold text-[#123D30]">Ask AI About Goal {goal.number}</h2>
          </div>
          <form onSubmit={handleAsk} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`e.g. How can students contribute to ${goal.title}?`}
              className="flex-1 rounded-xl border border-[#D4DFD4] px-4 py-2.5 text-sm min-h-[44px]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#123D30] text-white text-sm font-semibold hover:bg-[#25834D] min-h-[44px]"
            >
              {loading ? 'Explaining...' : 'Explain'}
            </button>
          </form>
          {error && <p className="text-xs text-red-700 bg-red-50 rounded-xl p-3">{error}</p>}
          {aiResponse && (
            <div className="rounded-xl bg-[#F7F8F3] p-4 space-y-2 text-sm">
              <p className="text-[#17251E]">{aiResponse.answer}</p>
              <p className="text-xs text-[#25834D] font-semibold">Try this: {aiResponse.practicalAction}</p>
            </div>
          )}
        </section>

        {/* Related Goals */}
        {relatedGoals.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#123D30]">Related Goals</h2>
            <div className="flex flex-wrap gap-2.5">
              {relatedGoals.map((rg) => (
                <Link
                  key={rg.number}
                  to={`/sdgs/${rg.number}`}
                  style={{ backgroundColor: rg.color }}
                  className="px-4 py-2 rounded-xl text-white text-xs font-bold hover:opacity-90"
                >
                  SDG {rg.number}: {rg.title}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicLayout>
  );
}
