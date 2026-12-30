import { useState } from 'react';
import { Droplets, Users } from 'lucide-react';
import { CLIENT_FACTORS } from '../data/sdgs';
import { WaterRippleButton } from './nature/WaterRippleButton';

const SIM_OPTIONS = CLIENT_FACTORS.filter((f) =>
  ['reusable_bottle_or_cup', 'bike_vs_car', 'shorter_shower', 'plant_forward_meal', 'avoided_plastic_bag'].includes(f.key)
);

export function RippleSimulator() {
  const [selectedKey, setSelectedKey] = useState(SIM_OPTIONS[0].key);
  const [participants, setParticipants] = useState(1000);

  const factor = SIM_OPTIONS.find((f) => f.key === selectedKey) ?? SIM_OPTIONS[0];
  const totalCo2 = (factor.co2eKgPerUnit * participants).toFixed(1);
  const totalWater = Math.round(factor.waterLitresPerUnit * participants);
  const totalWaste = (factor.wasteKgPerUnit * participants).toFixed(1);

  const presets = [10, 100, 1000, 10000];

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-[#B8DCE8] bg-gradient-to-br from-[#F7F5EA] via-[#EBF5F8] to-[#DCE8D5]/70 p-6 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 border border-[#B8DCE8] text-[#163D2B] text-xs font-bold tracking-wide uppercase">
          <Users className="w-3.5 h-3.5 text-[#245A3B]" /> What If Everyone Did This? · Hypothetical Simulation
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#163D2B] tracking-tight">
              One drop creates concentric ripples.
            </h3>
            <p className="text-sm text-[#5C6E63] mt-1.5 leading-relaxed">
              Choose an everyday sustainable habit and slide the participant count to visualize how individual choices multiply across a community.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-xs font-semibold text-[#17251E]">
              Choose a sustainable action (1 {factor.unit})
              <select
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DCE8D5] bg-white px-3.5 py-2.5 text-sm text-[#17251E] min-h-[44px]"
              >
                {SIM_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="block text-xs font-semibold text-[#17251E] mb-1.5">Quick participant presets</span>
              <div className="grid grid-cols-4 gap-1.5">
                {presets.map((p) => (
                  <WaterRippleButton
                    key={p}
                    type="button"
                    variant={participants === p ? 'primary' : 'outline'}
                    onClick={() => setParticipants(p)}
                    className="py-2.5 rounded-xl text-xs font-bold min-h-[44px]"
                  >
                    {p.toLocaleString()}
                  </WaterRippleButton>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-[#163D2B] mb-1.5">
              <span>Participants</span>
              <span>{participants.toLocaleString()} people</span>
            </div>
            <input
              type="range"
              min={10}
              max={10000}
              step={10}
              value={participants}
              onChange={(e) => setParticipants(Number(e.target.value))}
              aria-label="Number of participants"
              className="w-full accent-[#245A3B] h-2 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#5C6E63] mt-1">
              <span>10 people</span>
              <span>1,000</span>
              <span>10,000 people</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-3xl bg-white/90 border border-[#B8DCE8] text-center relative overflow-hidden">
          <div className="relative w-36 h-36 grid place-items-center mb-4">
            <span className="ripple-ring absolute w-36 h-36 rounded-full border-2 border-[#B8DCE8]" />
            <span className="ripple-ring absolute w-24 h-24 rounded-full border-2 border-[#65A765]/50" style={{ animationDelay: '0.6s' }} />
            <span className="ripple-ring absolute w-16 h-16 rounded-full border border-[#245A3B]/40" style={{ animationDelay: '1.2s' }} />
            <span className="relative z-10 w-12 h-12 rounded-full bg-gradient-to-br from-[#245A3B] to-[#65A765] text-white grid place-items-center shadow-md">
              <Droplets className="w-5 h-5" />
            </span>
          </div>

          <p className="text-xs font-bold uppercase tracking-wider text-[#5C6E63]">Hypothetical Collective Result</p>
          <p className="text-3xl font-extrabold text-[#163D2B] mt-1">
            {Number(totalCo2).toLocaleString()} <span className="text-base font-semibold text-[#245A3B]">kg CO₂e</span>
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-3 text-xs text-[#5C6E63]">
            {totalWater > 0 && <span className="px-2.5 py-1 rounded-full bg-[#B8DCE8]/45 text-[#163D2B] font-semibold">{totalWater.toLocaleString()} L water</span>}
            {Number(totalWaste) > 0 && <span className="px-2.5 py-1 rounded-full bg-[#DCE8D5] text-[#163D2B] font-semibold">{totalWaste} kg waste avoided</span>}
            <span className="px-2.5 py-1 rounded-full bg-[#F7F5EA] border border-[#DCE8D5] font-medium">
              {participants.toLocaleString()} × 1 {factor.unit}
            </span>
          </div>
          <p className="text-[11px] text-[#5C6E63] mt-4 leading-relaxed">
            Hypothetical simulation only — not actual achieved impact. Source: {factor.source} ({factor.version}).
          </p>
        </div>
      </div>
    </div>
  );
}
