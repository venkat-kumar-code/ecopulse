import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Droplets,
  Flame,
  Globe2,
  HeartHandshake,
  Leaf,
  Recycle,
  Scale,
  Shield,
  Sprout,
  Sun,
  Trees,
  Users,
  Waves,
  Zap,
} from 'lucide-react';
import { OFFICIAL_SDGS } from '../../data/sdgs';
import { useReducedMotion } from '../../config/animations';
import { usePageTransition } from './GlobalPageTransition';

const SDG_ICONS: Record<number, typeof Leaf> = {
  1: Users,
  2: Sprout,
  3: HeartHandshake,
  4: BookOpen,
  5: Scale,
  6: Droplets,
  7: Sun,
  8: Compass,
  9: Zap,
  10: Users,
  11: Trees,
  12: Recycle,
  13: Flame,
  14: Waves,
  15: Leaf,
  16: Shield,
  17: Globe2,
};

function GoalEditorialArtwork({ goalNumber, color, isActive }: { goalNumber: number; color: string; isActive: boolean }) {
  const scaleClass = isActive ? 'scale-105 opacity-45' : 'scale-100 opacity-30';
  return (
    <svg
      viewBox="0 0 260 180"
      className={`absolute inset-0 w-full h-full pointer-events-none transition-all duration-700 ${scaleClass}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`sdg-glow-${goalNumber}`} cx="75%" cy="25%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="260" height="180" fill={`url(#sdg-glow-${goalNumber})`} />
      {goalNumber === 1 && (
        <g fill="#FFFFFF" fillOpacity="0.35">
          <circle cx="170" cy="60" r="22" />
          <circle cx="212" cy="72" r="16" />
          <path d="M136 140 C136 108, 204 108, 204 140 Z" />
        </g>
      )}
      {goalNumber === 2 && (
        <g stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M175 155 C175 110, 185 75, 205 40" />
          <ellipse cx="170" cy="85" rx="14" ry="7" transform="rotate(-30 170 85)" fill="#FFFFFF" fillOpacity="0.3" />
          <ellipse cx="195" cy="72" rx="14" ry="7" transform="rotate(28 195 72)" fill="#FFFFFF" fillOpacity="0.3" />
        </g>
      )}
      {goalNumber === 3 && (
        <path d="M30 115 L95 115 L115 70 L135 140 L155 95 L175 115 L240 115" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {goalNumber === 4 && (
        <g fill="#FFFFFF" fillOpacity="0.28">
          <path d="M110 60 Q150 48 180 65 L180 135 Q150 118 110 130 Z" />
          <path d="M180 65 Q210 48 245 60 L245 130 Q210 118 180 135 Z" />
        </g>
      )}
      {goalNumber === 5 && (
        <g stroke="#FFFFFF" strokeWidth="2.5" fill="none">
          <line x1="175" y1="45" x2="175" y2="145" />
          <line x1="130" y1="70" x2="220" y2="70" />
          <path d="M130 70 L118 105 L142 105 Z" fill="#FFFFFF" fillOpacity="0.25" />
          <path d="M220 70 L208 105 L232 105 Z" fill="#FFFFFF" fillOpacity="0.25" />
        </g>
      )}
      {goalNumber === 6 && (
        <g fill="#FFFFFF" fillOpacity="0.32">
          <path d="M185 35 C165 70, 155 95, 185 120 C215 95, 205 70, 185 35 Z" />
          <path d="M0 145 Q65 125 130 145 T260 145 L260 180 L0 180 Z" />
        </g>
      )}
      {goalNumber === 7 && (
        <g stroke="#FFFFFF" strokeWidth="2.5">
          <circle cx="190" cy="65" r="26" fill="#FFFFFF" fillOpacity="0.35" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="190"
              y1="22"
              x2="190"
              y2="32"
              transform={`rotate(${deg} 190 65)`}
              strokeLinecap="round"
            />
          ))}
        </g>
      )}
      {goalNumber === 8 && (
        <g fill="#FFFFFF" fillOpacity="0.3">
          <rect x="120" y="105" width="22" height="50" rx="4" />
          <rect x="155" y="82" width="22" height="73" rx="4" />
          <rect x="190" y="55" width="22" height="100" rx="4" />
        </g>
      )}
      {goalNumber === 9 && (
        <g stroke="#FFFFFF" strokeWidth="2.5" fill="none">
          <polygon points="180,40 220,65 220,115 180,140 140,115 140,65" fill="#FFFFFF" fillOpacity="0.2" />
          <circle cx="180" cy="90" r="16" />
        </g>
      )}
      {goalNumber === 10 && (
        <g stroke="#FFFFFF" strokeWidth="3" fill="none">
          <circle cx="180" cy="90" r="52" strokeDasharray="8 6" />
          <circle cx="180" cy="90" r="30" />
          <circle cx="180" cy="90" r="10" fill="#FFFFFF" fillOpacity="0.4" />
        </g>
      )}
      {goalNumber === 11 && (
        <g fill="#FFFFFF" fillOpacity="0.28">
          <rect x="95" y="85" width="26" height="80" rx="3" />
          <rect x="130" y="58" width="32" height="107" rx="3" />
          <rect x="172" y="75" width="28" height="90" rx="3" />
          <circle cx="222" cy="115" r="24" />
        </g>
      )}
      {goalNumber === 12 && (
        <g stroke="#FFFFFF" strokeWidth="3.5" fill="none">
          <path d="M135 90 C135 60, 175 60, 185 90 C195 120, 235 120, 235 90 C235 60, 195 60, 185 90 C175 120, 135 120, 135 90 Z" />
        </g>
      )}
      {goalNumber === 13 && (
        <g fill="none" stroke="#FFFFFF" strokeWidth="2.5">
          <circle cx="185" cy="95" r="46" fill="#FFFFFF" fillOpacity="0.22" />
          <path d="M145 85 Q185 65 225 85 M145 110 Q185 130 225 110" />
        </g>
      )}
      {goalNumber === 14 && (
        <g fill="#FFFFFF" fillOpacity="0.3">
          <path d="M0 105 Q65 80 130 105 T260 105 L260 180 L0 180 Z" />
          <path d="M0 130 Q65 110 130 130 T260 130 L260 180 L0 180 Z" fillOpacity="0.45" />
        </g>
      )}
      {goalNumber === 15 && (
        <g fill="#FFFFFF" fillOpacity="0.32">
          <polygon points="150,145 178,60 206,145" />
          <polygon points="190,145 214,80 238,145" />
        </g>
      )}
      {goalNumber === 16 && (
        <g stroke="#FFFFFF" strokeWidth="2.5" fill="#FFFFFF" fillOpacity="0.22">
          <path d="M180 40 L220 58 L220 102 C220 130, 180 148, 180 148 C180 148, 140 130, 140 102 L140 58 Z" />
        </g>
      )}
      {goalNumber === 17 && (
        <g stroke="#FFFFFF" strokeWidth="2" fill="#FFFFFF" fillOpacity="0.38">
          <circle cx="145" cy="65" r="10" />
          <circle cx="215" cy="65" r="10" />
          <circle cx="180" cy="120" r="12" />
          <line x1="145" y1="65" x2="215" y2="65" />
          <line x1="145" y1="65" x2="180" y2="120" />
          <line x1="215" y1="65" x2="180" y2="120" />
        </g>
      )}
    </svg>
  );
}

export function SdgGallery() {
  const [activeGoal, setActiveGoal] = useState<number>(13);
  const reduced = useReducedMotion();
  const { navigateWithLeaves } = usePageTransition();

  const rows = [OFFICIAL_SDGS.slice(0, 9), OFFICIAL_SDGS.slice(9, 17)];

  return (
    <div className="space-y-4">
      {/* Desktop: Editorial Horizontal Expanding Gallery */}
      <div className="hidden lg:block space-y-3">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="flex gap-2.5 h-[260px]">
            {row.map((goal) => {
              const isActive = activeGoal === goal.number;
              const GoalIcon = SDG_ICONS[goal.number] ?? Leaf;

              return (
                <div
                  key={goal.number}
                  onMouseEnter={() => setActiveGoal(goal.number)}
                  onFocus={() => setActiveGoal(goal.number)}
                  className={`group relative overflow-hidden rounded-2xl border border-[#DCE8D5]/70 transition-all ${
                    reduced ? 'duration-150' : 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
                  } ${isActive ? 'flex-[3.4] shadow-lg opacity-100' : 'flex-1 opacity-85 hover:opacity-100'}`}
                  style={{
                    background: isActive
                      ? `linear-gradient(155deg, ${goal.color} 0%, #163D2B 100%)`
                      : `linear-gradient(180deg, ${goal.color}E6 0%, #122E21 100%)`,
                  }}
                >
                  <GoalEditorialArtwork goalNumber={goal.number} color={goal.color} isActive={isActive} />

                  <button
                    type="button"
                    onClick={() => navigateWithLeaves(`/sdgs/${goal.number}`)}
                    aria-label={`SDG ${goal.number}: ${goal.title}. Explore goal`}
                    className="relative z-10 w-full h-full p-4 flex flex-col justify-between text-left text-white cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center justify-center w-9 h-9 rounded-xl font-extrabold text-sm shadow-xs shrink-0 border border-white/25"
                        style={{ backgroundColor: goal.color }}
                      >
                        {String(goal.number).padStart(2, '0')}
                      </span>
                      <GoalIcon className={`w-4 h-4 text-white/90 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`} />
                    </div>

                    <div className="space-y-2">
                      <h3 className={`font-bold leading-snug transition-all duration-300 ${isActive ? 'text-lg' : 'text-xs line-clamp-3'}`}>
                        {goal.title}
                      </h3>

                      {isActive && (
                        <div className="space-y-2.5">
                          <p className="text-xs text-[#F7F5EA]/90 line-clamp-2 leading-relaxed">
                            {goal.shortDesc}
                          </p>
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B9D9A8]">
                            Explore Goal {goal.number} <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Mobile & Tablet: Touch-friendly Tap-to-Expand Gallery */}
      <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
        {OFFICIAL_SDGS.map((goal) => {
          const isSelected = activeGoal === goal.number;
          const GoalIcon = SDG_ICONS[goal.number] ?? Leaf;

          return (
            <div
              key={goal.number}
              className={`relative overflow-hidden rounded-2xl border transition-all duration-300 ${
                isSelected ? 'border-[#163D2B] shadow-md sm:col-span-2' : 'border-[#DCE8D5]'
              }`}
              style={{
                background: `linear-gradient(135deg, ${goal.color} 0%, #163D2B 100%)`,
              }}
            >
              <GoalEditorialArtwork goalNumber={goal.number} color={goal.color} isActive={isSelected} />

              <div className="relative z-10 p-4 text-white space-y-3">
                <button
                  type="button"
                  onClick={() => setActiveGoal(goal.number)}
                  aria-expanded={isSelected}
                  className="w-full flex items-center justify-between gap-3 text-left min-h-[44px]"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-9 h-9 rounded-xl font-extrabold text-sm grid place-items-center shrink-0 border border-white/25"
                      style={{ backgroundColor: goal.color }}
                    >
                      {String(goal.number).padStart(2, '0')}
                    </span>
                    <span className="font-bold text-sm">{goal.title}</span>
                  </div>
                  <GoalIcon className="w-4 h-4 text-white/85 shrink-0" />
                </button>

                {isSelected && (
                  <div className="pt-2 border-t border-white/20 space-y-3">
                    <p className="text-xs text-[#F7F5EA]/90 leading-relaxed">{goal.shortDesc}</p>
                    <button
                      type="button"
                      onClick={() => navigateWithLeaves(`/sdgs/${goal.number}`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#163D2B] text-xs font-bold min-h-[40px]"
                    >
                      Explore Goal {goal.number} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
