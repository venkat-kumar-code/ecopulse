import { motion } from 'framer-motion';

export type ElementKey = 'water' | 'fire' | 'earth' | 'air' | 'sky';

export interface ElementMeta {
  key: ElementKey;
  label: string;
  tagline: string;
  src: string;
  ring: string;
  bg: string;
  glow: string;
  badge: string;
  hoverRotate: number;
}

export const ELEMENTAL_AVATARS: ElementMeta[] = [
  {
    key: 'water',
    label: 'Water',
    tagline: 'Calm & restorative',
    src: '/avatars/water.jpg',
    ring: 'ring-[#38BDF8]',
    bg: 'bg-[#E0F7FA]',
    glow: 'hover:shadow-[0_0_24px_rgba(56,189,248,0.45)]',
    badge: 'bg-[#E0F7FA] text-[#0369A1] border-[#BAE6FD]',
    hoverRotate: -6,
  },
  {
    key: 'fire',
    label: 'Fire',
    tagline: 'Bold & energizing',
    src: '/avatars/fire.jpg',
    ring: 'ring-[#FB923C]',
    bg: 'bg-[#FFF3E0]',
    glow: 'hover:shadow-[0_0_24px_rgba(251,146,60,0.45)]',
    badge: 'bg-[#FFF3E0] text-[#C2410C] border-[#FED7AA]',
    hoverRotate: 7,
  },
  {
    key: 'earth',
    label: 'Earth',
    tagline: 'Grounded & growing',
    src: '/avatars/earth.jpg',
    ring: 'ring-[#25834D]',
    bg: 'bg-[#E8F5EC]',
    glow: 'hover:shadow-[0_0_24px_rgba(37,131,77,0.45)]',
    badge: 'bg-[#E8F5EC] text-[#123D30] border-[#B9D9A8]',
    hoverRotate: -4,
  },
  {
    key: 'air',
    label: 'Air',
    tagline: 'Light & breezy',
    src: '/avatars/air.jpg',
    ring: 'ring-[#5EEAD4]',
    bg: 'bg-[#E6FAF7]',
    glow: 'hover:shadow-[0_0_24px_rgba(94,234,212,0.5)]',
    badge: 'bg-[#E6FAF7] text-[#0F766E] border-[#99F6E4]',
    hoverRotate: 6,
  },
  {
    key: 'sky',
    label: 'Sky',
    tagline: 'Bright & dreaming',
    src: '/avatars/sky.jpg',
    ring: 'ring-[#818CF8]',
    bg: 'bg-[#EEF2FF]',
    glow: 'hover:shadow-[0_0_24px_rgba(129,140,248,0.45)]',
    badge: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]',
    hoverRotate: -5,
  },
];

export function parseElementAvatar(avatarUrl?: string | null): ElementKey | null {
  if (!avatarUrl) return null;
  const match = /^element:(water|fire|earth|air|sky)$/i.exec(avatarUrl.trim());
  return match ? (match[1].toLowerCase() as ElementKey) : null;
}

export function getElementMeta(key?: ElementKey | null): ElementMeta {
  return ELEMENTAL_AVATARS.find((e) => e.key === key) ?? ELEMENTAL_AVATARS[2]; // default earth
}

export function formatElementAvatarValue(key: ElementKey): string {
  return `element:${key}`;
}

interface ElementalAvatarProps {
  avatarUrl?: string | null;
  element?: ElementKey | null;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  interactive?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<ElementalAvatarProps['size']>, string> = {
  xs: 'w-7 h-7',
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

export function ElementalAvatar({
  avatarUrl,
  element,
  name = 'EcoPulse Member',
  size = 'md',
  interactive = true,
  className = '',
}: ElementalAvatarProps) {
  const resolvedKey = element ?? parseElementAvatar(avatarUrl) ?? 'earth';
  const meta = getElementMeta(resolvedKey);

  return (
    <motion.div
      whileHover={interactive ? { scale: 1.12, rotate: meta.hoverRotate, y: -2 } : undefined}
      whileTap={interactive ? { scale: 0.94 } : undefined}
      transition={{ type: 'spring', stiffness: 360, damping: 18 }}
      title={`${name} · ${meta.label} Avatar`}
      className={`relative rounded-full overflow-hidden ring-2 ${meta.ring} ${meta.bg} ${interactive ? meta.glow : ''} shrink-0 select-none ${SIZE_MAP[size]} ${className}`}
    >
      <img
        src={meta.src}
        alt={`${meta.label} avatar`}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    </motion.div>
  );
}

interface ElementalAvatarPickerProps {
  value: ElementKey;
  onChange: (key: ElementKey) => void;
}

export function ElementalAvatarPicker({ value, onChange }: ElementalAvatarPickerProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {ELEMENTAL_AVATARS.map((el) => {
        const selected = value === el.key;
        return (
          <motion.button
            key={el.key}
            type="button"
            onClick={() => onChange(el.key)}
            whileHover={{ y: -4, scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            className={`group rounded-2xl p-3 flex flex-col items-center gap-2 border-2 transition-colors ${
              selected
                ? 'border-[#25834D] bg-[#E8F5EC]/70 shadow-sm'
                : 'border-[#E5EAE2] bg-white hover:border-[#B9D9A8]'
            }`}
          >
            <ElementalAvatar element={el.key} name={el.label} size="lg" interactive={false} />
            <div className="text-center">
              <div className="text-xs font-extrabold text-[#123D30]">{el.label}</div>
              <div className="text-[10px] text-[#68776D]">{el.tagline}</div>
            </div>
            {selected && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#25834D] text-white">
                Active
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
