import { Leaf } from 'lucide-react';

interface LogoProps {
  compact?: boolean;
  dark?: boolean;
}

export function Logo({ compact = false, dark = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="relative grid place-items-center w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#25834D] border border-[#25834D]/15 shadow-xs">
        <Leaf className="w-5 h-5" strokeWidth={2.3} />
        <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#F2A762]" />
      </span>
      {!compact && (
        <span className={`font-display font-extrabold text-xl tracking-tight ${dark ? 'text-white' : 'text-[#123D30]'}`}>
          eco<span className={dark ? 'text-[#A4E5B6]' : 'text-[#25834D]'}>pulse</span>
        </span>
      )}
    </span>
  );
}
