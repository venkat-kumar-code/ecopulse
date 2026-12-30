import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, HelpCircle, Search, Sparkles } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { DAILY_SDG_ACTIONS, OFFICIAL_SDGS } from '../data/sdgs';
import { api, getApiErrorMessage } from '../services/api';

export function SdgsPage() {
  const [search, setSearch] = useState('');
  const [dailyDone, setDailyDone] = useState<Record<string, boolean>>({});
  const [question, setQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<{ answer: string; relatedGoals: number[]; practicalAction: string } | null>(null);
  const [aiError, setAiError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const filtered = OFFICIAL_SDGS.filter(
    (g) =>
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      String(g.number).includes(search.trim()) ||
      g.shortDesc.toLowerCase().includes(search.toLowerCase())
  );

  const todayAction = DAILY_SDG_ACTIONS[new Date().getDate() % DAILY_SDG_ACTIONS.length];

  async function askExplainer(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await api.post('/ai/sdg-explain', { question });
      setAiAnswer(res.data);
    } catch (err) {
      setAiError(getApiErrorMessage(err, 'Could not reach AI SDG Explainer.'));
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#25834D]">UN 2030 Agenda</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123D30] mt-2">
              Explore Sustainable Development Goals
            </h1>
            <p className="text-sm sm:text-base text-[#68776D] mt-2 leading-relaxed">
              Adopted by all United Nations Member States in 2015, the 17 Sustainable Development Goals provide a shared blueprint for peace and prosperity for people and the planet.
            </p>
          </div>
          <Link
            to="/sdgs/quiz"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#123D30] text-white text-sm font-semibold hover:bg-[#25834D] transition-colors shrink-0 min-h-[44px]"
          >
            <HelpCircle className="w-4 h-4" /> Take the SDG Quiz
          </Link>
        </div>

        {/* Daily SDG Action + AI SDG Explainer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#25834D]">Daily SDG Action</span>
              <span className="px-2.5 py-1 rounded-full bg-[#E8F5EC] text-[#123D30] text-xs font-bold">
                SDG {todayAction.sdg}
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#123D30]">{todayAction.title}</h2>
            <p className="text-sm text-[#68776D]">
              Small daily habits contribute toward global goals. Mark this action complete today or log it in your dashboard.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDailyDone((d) => ({ ...d, [todayAction.id]: !d[todayAction.id] }))}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] transition-colors ${
                  dailyDone[todayAction.id]
                    ? 'bg-[#25834D] text-white'
                    : 'bg-[#E8F5EC] text-[#123D30] hover:bg-[#d5ecd9]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {dailyDone[todayAction.id] ? 'Completed Today' : 'Mark Completed'}
              </button>
              <Link
                to="/app"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#D4DFD4] text-sm font-semibold text-[#123D30] hover:bg-[#F7F8F3] min-h-[44px]"
              >
                Log in Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#25834D]" />
              <h2 className="text-lg font-bold text-[#123D30]">AI SDG Explainer</h2>
            </div>
            <p className="text-xs text-[#68776D]">
              Ask any question — e.g., “What is SDG 13?”, “Which SDGs relate to recycling?”, or “Why is clean water important?”
            </p>
            <form onSubmit={askExplainer} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about any Sustainable Development Goal..."
                className="flex-1 rounded-xl border border-[#D4DFD4] px-4 py-2.5 text-sm min-h-[44px]"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="px-5 py-2.5 rounded-xl bg-[#25834D] text-white text-sm font-semibold hover:bg-[#123D30] disabled:opacity-60 min-h-[44px]"
              >
                {aiLoading ? 'Thinking...' : 'Ask AI'}
              </button>
            </form>
            {aiError && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{aiError}</p>}
            {aiAnswer && (
              <div className="rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] p-4 space-y-2 text-sm">
                <p className="text-[#17251E] leading-relaxed">{aiAnswer.answer}</p>
                <p className="text-xs text-[#25834D] font-semibold">Practical action: {aiAnswer.practicalAction}</p>
              </div>
            )}
          </div>
        </div>

        {/* Search + 17 Goals Grid */}
        <div className="space-y-5">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#68776D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search goals by name, number, or topic..."
              aria-label="Search Sustainable Development Goals"
              className="w-full rounded-xl border border-[#D4DFD4] bg-white pl-10 pr-4 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((goal) => (
              <Link
                key={goal.number}
                to={`/sdgs/${goal.number}`}
                className="group rounded-2xl bg-white border border-[#E5EAE2] overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                <div style={{ backgroundColor: goal.color }} className="p-4 text-white flex items-center justify-between">
                  <span className="text-2xl font-extrabold">{String(goal.number).padStart(2, '0')}</span>
                  <BookOpen className="w-5 h-5 opacity-80" />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="text-lg font-bold text-[#123D30] group-hover:text-[#25834D] transition-colors">
                      {goal.title}
                    </h3>
                    <p className="text-sm text-[#68776D] mt-1.5 leading-relaxed">{goal.shortDesc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#25834D]">
                    Explore Goal {goal.number} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
