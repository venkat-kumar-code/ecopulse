const TONE_PALETTES = {
  deep: ['#0F2A1D', '#163D2B', '#1E4C35'],
  forest: ['#163D2B', '#245A3B', '#316E48'],
  leaf: ['#245A3B', '#4A8B5C', '#65A765'],
  sunlit: ['#4F9660', '#65A765', '#B9D9A8'],
};

interface LeafClusterProps {
  x: number;
  y: number;
  scale?: number;
  rot?: number;
  tone?: 'deep' | 'forest' | 'leaf' | 'sunlit';
  opacity?: number;
  className?: string;
}

/**
 * Botanical multi-leaf cluster with central midribs, secondary veins, and shaded overlap.
 */
export function LeafCluster({
  x,
  y,
  scale = 1,
  rot = 0,
  tone = 'forest',
  opacity = 1,
  className = '',
}: LeafClusterProps) {
  const [dark, mid, light] = TONE_PALETTES[tone];

  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}
      opacity={opacity}
      className={className}
    >
      {/* Back left broad leaf */}
      <path d="M0 0 C -26 -8, -42 -36, -24 -64 C -6 -52, 6 -24, 0 0 Z" fill={dark} />
      <path
        d="M-2 -4 C -10 -22, -16 -40, -22 -58 M-11 -26 L -24 -32 M-14 -38 L -4 -44"
        stroke="#DCE8D5"
        strokeOpacity="0.22"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Mid right pointed leaf */}
      <path d="M2 -2 C 28 -16, 48 -44, 34 -72 C 12 -58, -4 -30, 2 -2 Z" fill={mid} />
      <path
        d="M4 -6 C 14 -24, 24 -44, 32 -66 M14 -26 L 28 -30 M20 -40 L 8 -46"
        stroke="#F7F5EA"
        strokeOpacity="0.26"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Center sunlit leaf */}
      <path d="M0 4 C -18 -20, -14 -54, 4 -80 C 20 -54, 22 -20, 0 4 Z" fill={light} />
      <path
        d="M0 -2 L 3 -74 M1 -24 L -9 -34 M2 -36 L 12 -46 M2 -50 L -6 -58"
        stroke="#F7F5EA"
        strokeOpacity="0.35"
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
      />

      {/* Side accent twig leaf */}
      <path d="M-4 6 C -26 4, -46 -8, -56 -28 C -36 -30, -16 -18, -4 6 Z" fill={mid} opacity="0.92" />
      <path
        d="M-8 4 C -24 -4, -38 -12, -52 -25"
        stroke="#DCE8D5"
        strokeOpacity="0.24"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
      />

      {/* Right lower accent leaf */}
      <path d="M6 6 C 28 6, 48 -6, 60 -24 C 40 -28, 20 -16, 6 6 Z" fill={dark} opacity="0.88" />
    </g>
  );
}
