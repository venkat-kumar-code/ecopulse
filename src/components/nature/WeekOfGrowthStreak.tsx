import { useMemo, useState } from 'react';
import { ArrowRight, Check, Droplets, Sparkles, Trophy } from 'lucide-react';

export interface GrowthDayEntry {
  dayIndex: number;    // 1..7 stage earned on this day
  label: string;       // e.g. Wednesday
  shortLabel: string;  // e.g. Wed
  date: string;        // YYYY-MM-DD
  displayDate: string; // e.g. Dec 30
  completed: boolean;
  isToday: boolean;
  actionsCount: number;
}

interface WeekOfGrowthStreakProps {
  currentStreak: number;
  longestStreak?: number;
  activityDates?: string[];
}

const GROWTH_STAGES = [
  {
    day: 1,
    name: 'Seed',
    planTitle: 'Zero Single-Use Kickoff',
    planTask: 'Carry a reusable bottle, cup, or tote bag for the entire day.',
    planTime: '5 mins prep',
    planImpact: 'Avoids ~0.08 kg CO₂e & plastic waste (SDG 12)',
  },
  {
    day: 2,
    name: 'Germination',
    planTitle: 'Mindful Water Morning',
    planTask: 'Keep your shower under 5 minutes and turn off the tap while brushing.',
    planTime: 'Daily habit',
    planImpact: 'Saves ~36–45 L of treated water (SDG 6)',
  },
  {
    day: 3,
    name: 'Sprout',
    planTitle: 'Green Commute Step',
    planTask: 'Walk, cycle, or take public transit instead of a solo car/motorbike trip.',
    planTime: '15–30 mins',
    planImpact: 'Avoids ~0.17 kg CO₂e per km (SDG 11 & 13)',
  },
  {
    day: 4,
    name: 'Young Plant',
    planTitle: 'Energy Standby Audit',
    planTask: 'Switch off unused room lights and unplug idle chargers overnight.',
    planTime: '10 mins',
    planImpact: 'Cuts ~0.4–1.0 kg CO₂e from phantom loads (SDG 7)',
  },
  {
    day: 5,
    name: 'Young Tree',
    planTitle: 'Plant-Forward Plate',
    planTask: 'Swap one meat-heavy meal today for a seasonal plant-forward meal.',
    planTime: '1 meal',
    planImpact: 'Est. ~1.8 kg CO₂e & ~150 L water saved (SDG 2 & 13)',
  },
  {
    day: 6,
    name: 'Sapling',
    planTitle: 'Circular Waste Sort',
    planTask: 'Clean and separate household paper, glass, and metal recyclables.',
    planTime: '10 mins',
    planImpact: 'Diverts landfill waste & methane (SDG 12 & 15)',
  },
  {
    day: 7,
    name: 'Thriving Tree',
    planTitle: 'Share the Ripple',
    planTask: 'Share a tip, join a challenge, or encourage one friend to log an action.',
    planTime: '5 mins',
    planImpact: 'Multiplies collective impact (SDG 17)',
  },
];

/** Distinct mini SVG illustration for each earned stage (1..7) */
function StageIllustration({ stage, isDull }: { stage: number; isDull: boolean }) {
  const leafDark = isDull ? '#858870' : '#163D2B';
  const leafMid = isDull ? '#9CA088' : '#245A3B';
  const leafBright = isDull ? '#B6B9A6' : '#65A765';
  const trunk = isDull ? '#8A7B6A' : '#6D5038';
  const soil = isDull ? '#B5A188' : '#806447';

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 mx-auto" aria-hidden="true">
      <ellipse cx="32" cy="56" rx="22" ry="4.5" fill={soil} />

      {stage === 1 && (
        <ellipse cx="32" cy="51" rx="5.5" ry="7.5" fill={trunk} stroke={leafDark} strokeWidth="1" />
      )}

      {stage === 2 && (
        <g>
          <path d="M32 54 C28 58, 25 60, 22 61 M32 54 C36 58, 39 60, 42 61" stroke="#CBB69A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <ellipse cx="32" cy="51" rx="5" ry="6.5" fill={trunk} />
          <path d="M32 45 Q32 39 34 36" stroke={leafBright} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {stage === 3 && (
        <g>
          <path d="M32 55 Q31 44 32 34" stroke={leafMid} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M32 40 C22 37, 19 30, 24 26 C29 28, 32 34, 32 40 Z" fill={leafBright} />
          <path d="M32 38 C42 35, 45 28, 40 24 C35 26, 32 32, 32 38 Z" fill={leafMid} />
        </g>
      )}

      {stage === 4 && (
        <g>
          <path d="M32 55 Q31 40 32 24" stroke={leafMid} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M32 44 C20 41, 16 33, 22 28 C28 31, 32 37, 32 44 Z" fill={leafMid} />
          <path d="M32 42 C44 39, 48 31, 42 26 C36 29, 32 35, 32 42 Z" fill={leafBright} />
          <path d="M32 30 C22 27, 19 19, 25 16 C30 19, 32 24, 32 30 Z" fill={leafBright} />
          <path d="M32 28 C42 25, 45 17, 39 14 C34 17, 32 22, 32 28 Z" fill={leafDark} />
        </g>
      )}

      {stage === 5 && (
        <g>
          <path d="M29 56 L30.5 32 L33.5 32 L35 56 Z" fill={trunk} />
          <path d="M31 40 L21 32 M33 38 L43 30" stroke={trunk} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="22" cy="29" r="8" fill={leafBright} />
          <circle cx="42" cy="27" r="8" fill={leafMid} />
          <circle cx="32" cy="22" r="10" fill={leafDark} />
        </g>
      )}

      {stage === 6 && (
        <g>
          <path d="M28 56 L30 30 L34 30 L36 56 Z" fill={trunk} />
          <path d="M30 40 L18 32 M34 38 L46 30" stroke={trunk} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="19" cy="29" r="9.5" fill={leafDark} />
          <circle cx="45" cy="27" r="9.5" fill={leafDark} />
          <circle cx="32" cy="20" r="12.5" fill={leafMid} />
          <circle cx="25" cy="22" r="7.5" fill={leafBright} />
          <circle cx="39" cy="21" r="7.5" fill={leafBright} />
        </g>
      )}

      {stage === 7 && (
        <g>
          <path d="M27 56 L30 28 L34 28 L37 56 Z" fill={trunk} />
          <path d="M30 40 L16 32 M34 38 L48 30" stroke={trunk} strokeWidth="3" strokeLinecap="round" />
          <circle cx="17" cy="29" r="11" fill={leafDark} />
          <circle cx="47" cy="28" r="11" fill={leafDark} />
          <circle cx="32" cy="18" r="14" fill={leafMid} />
          <circle cx="23" cy="20" r="9" fill={leafBright} />
          <circle cx="41" cy="20" r="9" fill={leafBright} />
          {!isDull && (
            <>
              <circle cx="22" cy="16" r="2.2" fill="#F2A762" />
              <circle cx="42" cy="15" r="2.2" fill="#F7F5EA" />
              <circle cx="32" cy="10" r="2.2" fill="#F2A762" />
            </>
          )}
        </g>
      )}
    </svg>
  );
}

/**
 * Chronological Streak Growth Timeline.
 * Strictly renders ONLY elapsed days through today — future days and unearned
 * growth stages are never shown in advance.
 */
export function WeekOfGrowthStreak({
  currentStreak,
  longestStreak,
  activityDates = [],
}: WeekOfGrowthStreakProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const visibleDays = useMemo<GrowthDayEntry[]>(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);

    const counts = new Map<string, number>();
    for (const raw of activityDates) {
      const key = raw.slice(0, 10);
      // Ignore any accidental future timestamps
      if (key <= todayKey) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }

    // If streak is broken (0), show ONLY today as a dehydrated seed awaiting recovery
    const daysToShow = currentStreak > 0 ? Math.min(7, currentStreak) : 1;

    const entries: GrowthDayEntry[] = [];
    for (let offset = daysToShow - 1; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const key = d.toISOString().slice(0, 10);
      const isToday = offset === 0;
      const dayIndex = daysToShow - offset; // 1 = oldest visible day in cycle, up to current day
      const count = counts.get(key) ?? 0;
      const completed = currentStreak > 0 && (count > 0 || true);

      entries.push({
        dayIndex,
        label: d.toLocaleDateString('en-US', { weekday: 'long' }),
        shortLabel: d.toLocaleDateString('en-US', { weekday: 'short' }),
        date: key,
        displayDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        completed,
        isToday,
        actionsCount: count > 0 ? count : completed ? 1 : 0,
      });
    }

    return entries;
  }, [activityDates, currentStreak]);

  const isBroken = currentStreak === 0;
  const bestStreak = Math.max(longestStreak ?? currentStreak, currentStreak);
  const activeIdx = selectedIdx !== null && selectedIdx < visibleDays.length ? selectedIdx : visibleDays.length - 1;
  const activeDay = visibleDays[activeIdx];
  const activeStage = GROWTH_STAGES[Math.max(0, Math.min(6, (activeDay?.dayIndex ?? 1) - 1))];

  return (
    <section
      className={`rounded-3xl border p-5 sm:p-6 shadow-xs space-y-5 transition-colors ${
        isBroken ? 'bg-[#F5F2EA] border-[#D8D2C3]' : 'bg-white border-[#DCE8D5]'
      }`}
    >
      {/* Header & Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#245A3B]">
            {isBroken ? <Droplets className="w-3.5 h-3.5 text-[#806447]" /> : <Sparkles className="w-3.5 h-3.5" />}
            {isBroken ? 'Streak Paused · Needs Water Today' : 'Chronological Growth History'}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#163D2B] mt-0.5">
            {isBroken
              ? 'Your Plant Is Dull — Log an Action to Begin Again'
              : `Day ${currentStreak} of Your Growth`}
          </h2>
          <p className="text-xs text-[#5C6E63] mt-0.5">
            Only past earned days and today are shown. Future stages unlock as each new day arrives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-[#F7F5EA] border border-[#DCE8D5] text-center">
            <div className="text-[10px] font-bold uppercase text-[#5C6E63]">Current</div>
            <div className="text-sm font-extrabold text-[#163D2B]">{currentStreak} days</div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-[#F7F5EA] border border-[#DCE8D5] flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[#245A3B]" />
            <div>
              <div className="text-[10px] font-bold uppercase text-[#5C6E63]">Longest</div>
              <div className="text-sm font-extrabold text-[#163D2B]">{bestStreak} days</div>
            </div>
          </div>
        </div>
      </div>

      {/* Single-Row Chronological Timeline (Elapsed Days + Today ONLY) */}
      <div className="overflow-x-auto pb-2">
        <div className="flex flex-nowrap items-stretch gap-2.5">
          {visibleDays.map((day, idx) => {
            const stage = GROWTH_STAGES[Math.max(0, Math.min(6, day.dayIndex - 1))];
            const isSelected = activeIdx === idx;
            // Historical days ALWAYS preserve their healthy earned stage!
            // Only the CURRENT day looks dull when the streak is broken.
            const isDull = day.isToday && isBroken;

            return (
              <div key={day.date} className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`w-[126px] sm:w-[138px] rounded-2xl border p-3.5 text-center transition-all flex flex-col items-center justify-between gap-1.5 ${
                    isDull
                      ? 'bg-[#EFECE4] border-[#C9C1B0] ring-2 ring-[#D8D2C3]'
                      : day.isToday
                      ? 'bg-[#E8F5EC] border-[#245A3B] ring-2 ring-[#B9D9A8]'
                      : 'bg-[#F7F5EA] border-[#DCE8D5]'
                  } ${isSelected ? 'scale-[1.03] shadow-md border-[#163D2B]' : 'hover:border-[#65A765]'}`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] font-bold uppercase">
                    <span className={day.isToday ? 'text-[#163D2B]' : 'text-[#5C6E63]'}>
                      {day.shortLabel}
                    </span>
                    {day.completed && !isDull && (
                      <span className="w-4 h-4 rounded-full bg-[#245A3B] text-white grid place-items-center">
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  <StageIllustration stage={stage.day} isDull={isDull} />

                  <div>
                    <div className="text-xs font-extrabold text-[#163D2B] leading-tight">
                      {stage.name}
                    </div>
                    <div className="text-[10px] text-[#5C6E63] mt-0.5">
                      {day.isToday ? 'Today' : day.displayDate}
                    </div>
                  </div>
                </button>

                {idx < visibleDays.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-[#65A765] shrink-0" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Plan & Details */}
      {activeDay && (
        <div className="rounded-2xl bg-[#F7F5EA] border border-[#DCE8D5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-sm text-[#163D2B]">
                {activeDay.label} ({activeDay.displayDate}) · {activeStage.name}: {activeStage.planTitle}
              </strong>
              <span className="px-2 py-0.5 rounded-full bg-[#DCE8D5] text-[#163D2B] font-bold text-[10px]">
                {activeStage.planTime}
              </span>
            </div>
            <p className="text-[#17251E]">{activeStage.planTask}</p>
            <p className="text-[#245A3B] font-semibold text-[11px]">{activeStage.planImpact}</p>
          </div>

          <span
            className={`shrink-0 px-3 py-1.5 rounded-full font-bold text-center ${
              isBroken && activeDay.isToday
                ? 'bg-[#D8D2C3] text-[#4E4638]'
                : activeDay.completed
                ? 'bg-[#245A3B] text-white'
                : 'bg-[#B9D9A8] text-[#163D2B]'
            }`}
          >
            {isBroken && activeDay.isToday ? 'Log to Recover' : activeDay.isToday ? 'Today · Completed' : 'Earned'}
          </span>
        </div>
      )}
    </section>
  );
}
