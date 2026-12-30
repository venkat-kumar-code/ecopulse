import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SDG_QUIZ_QUESTIONS } from '../data/sdgs';

export function SdgQuizPage() {
  const [difficulty, setDifficulty] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions =
    difficulty === 'All'
      ? SDG_QUIZ_QUESTIONS
      : SDG_QUIZ_QUESTIONS.filter((q) => q.difficulty === difficulty);

  const current = questions[index];

  function handleSelect(optIdx: number) {
    if (selected !== null || !current) return;
    setSelected(optIdx);
    if (optIdx === current.correctIndex) {
      setScore((s) => s + 1);
    }
  }

  function nextQuestion() {
    if (index + 1 >= questions.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  }

  function resetQuiz(newDiff = difficulty) {
    setDifficulty(newDiff);
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  }

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <Link to="/sdgs" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#25834D]">
          <ArrowLeft className="w-4 h-4" /> Back to Explore SDGs
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#123D30]">SDG Knowledge Quiz</h1>
            <p className="text-sm text-[#68776D] mt-1">
              Test your understanding of the UN Sustainable Development Goals. (Educational quiz — separate from activity EcoPoints.)
            </p>
          </div>
          <select
            value={difficulty}
            onChange={(e) => resetQuiz(e.target.value as typeof difficulty)}
            aria-label="Filter quiz difficulty"
            className="rounded-xl border border-[#D4DFD4] bg-white px-3.5 py-2 text-sm min-h-[44px]"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        {finished ? (
          <div className="rounded-2xl bg-white border border-[#E5EAE2] p-8 text-center space-y-4">
            <span className="w-14 h-14 mx-auto rounded-2xl bg-[#E8F5EC] text-[#25834D] grid place-items-center">
              <Trophy className="w-7 h-7" />
            </span>
            <h2 className="text-2xl font-extrabold text-[#123D30]">
              You scored {score} out of {questions.length}
            </h2>
            <p className="text-sm text-[#68776D]">
              Keep exploring the 17 goals and turning knowledge into everyday sustainable habits.
            </p>
            <button
              type="button"
              onClick={() => resetQuiz()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25834D] text-white text-sm font-semibold hover:bg-[#123D30] min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" /> Try Again
            </button>
          </div>
        ) : current ? (
          <div className="rounded-2xl bg-white border border-[#E5EAE2] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between text-xs font-bold text-[#68776D]">
              <span>Question {index + 1} of {questions.length}</span>
              <span className="px-2.5 py-1 rounded-full bg-[#E8F5EC] text-[#123D30]">
                SDG {current.sdg} · {current.difficulty}
              </span>
            </div>

            <h2 className="text-xl font-bold text-[#123D30]">{current.question}</h2>

            <div className="space-y-2.5">
              {current.options.map((opt, idx) => {
                const isPicked = selected === idx;
                const isCorrect = idx === current.correctIndex;
                let style = 'border-[#E5EAE2] bg-[#F7F8F3] hover:bg-[#E8F5EC]/60';
                if (selected !== null) {
                  if (isCorrect) style = 'border-[#25834D] bg-[#E8F5EC] text-[#123D30] font-semibold';
                  else if (isPicked) style = 'border-red-300 bg-red-50 text-red-900';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handleSelect(idx)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm flex items-center justify-between gap-3 transition-colors min-h-[48px] ${style}`}
                  >
                    <span>{opt}</span>
                    {selected !== null && isCorrect && <CheckCircle2 className="w-5 h-5 text-[#25834D] shrink-0" />}
                    {selected !== null && isPicked && !isCorrect && <XCircle className="w-5 h-5 text-red-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] p-4 space-y-3">
                <p className="text-sm text-[#17251E]">{current.explanation}</p>
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="px-5 py-2.5 rounded-xl bg-[#123D30] text-white text-sm font-semibold hover:bg-[#25834D] min-h-[44px]"
                >
                  {index + 1 >= questions.length ? 'See Results' : 'Next Question'}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </PublicLayout>
  );
}
