export const LEAF_COLORS = [
  '#163D2B',
  '#245A3B',
  '#3A7D52',
  '#4F9660',
  '#65A765',
  '#8FC486',
  '#B9D9A8',
];

export type LeafVariant = 0 | 1 | 2 | 3;

interface LeafSvgProps {
  variant?: LeafVariant;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Realistic vector leaf silhouettes with central midrib and lateral veins.
 */
export function LeafSilhouette({ variant = 0, color = '#245A3B', className = '', style }: LeafSvgProps) {
  if (variant === 1) {
    // Broad serrated beech/elm leaf
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M54 10C38 11 22 19 14 34C10 41 11 49 14 52C17 55 25 56 32 52C47 44 55 28 54 10Z"
          fill={color}
        />
        <path
          d="M14 52C24 41 36 29 51 13M25 41L23 31M34 32L32 23M29 37L39 39M38 28L46 29"
          stroke="#DCE8D5"
          strokeOpacity="0.45"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === 2) {
    // Slender willow/olive leaf
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M56 16C40 16 20 26 10 44C9 46 11 49 14 48C34 44 50 32 56 16Z"
          fill={color}
        />
        <path
          d="M12 46C26 36 40 26 53 18"
          stroke="#F7F5EA"
          strokeOpacity="0.4"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === 3) {
    // Twin-lobed oak/ginkgo-inspired silhouette
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M48 12C35 12 24 18 18 28C14 34 12 42 15 48C21 51 29 49 36 45C46 39 52 26 48 12Z"
          fill={color}
        />
        <path
          d="M15 48C24 38 35 28 45 16M26 38L20 30M34 30L30 21M29 35L39 36"
          stroke="#B9D9A8"
          strokeOpacity="0.5"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Classic pointed forest leaf
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} style={style} aria-hidden="true">
      <path
        d="M53 11C35 11 18 22 13 40C12 45 13 49 15 51C17 53 21 54 26 53C44 48 53 31 53 11Z"
        fill={color}
      />
      <path
        d="M15 51C25 40 37 28 50 14M27 39L24 29M36 30L34 21M31 35L41 37"
        stroke="#DCE8D5"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
