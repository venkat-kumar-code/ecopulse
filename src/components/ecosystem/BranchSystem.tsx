import type { BranchPathSpec } from './ecosystemData';

interface BranchSystemProps {
  branches: BranchPathSpec[];
  layer: 'bg' | 'mid' | 'fg';
  registerRef: (el: SVGPathElement | null, idx: number) => void;
  startIndex: number;
}

export function BranchSystem({ branches, layer, registerRef, startIndex }: BranchSystemProps) {
  const strokeColor =
    layer === 'bg' ? 'url(#ecoBarkBg)' : layer === 'fg' ? 'url(#ecoBarkFg)' : 'url(#ecoBarkMid)';
  const baseOpacity = layer === 'bg' ? 0.24 : layer === 'fg' ? 0.42 : 0.42;

  return (
    <g>
      {branches.map((branch, i) => (
        <g key={branch.id}>
          {/* Soft ambient shadow behind primary/secondary branches */}
          {branch.tier !== 'tertiary' && layer !== 'bg' && (
            <path
              d={branch.d}
              fill="none"
              stroke="#0F2A1D"
              strokeOpacity="0.08"
              strokeWidth={branch.strokeWidth + 6}
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(4 6)"
            />
          )}
          <path
            ref={(el) => registerRef(el, startIndex + i)}
            d={branch.d}
            fill="none"
            stroke={strokeColor}
            strokeOpacity={baseOpacity}
            strokeWidth={branch.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle sunlit bark ridge highlight on thick primary branches */}
          {branch.tier === 'primary' && layer === 'mid' && (
            <path
              d={branch.d}
              fill="none"
              stroke="#DCE8D5"
              strokeOpacity="0.16"
              strokeWidth={Math.max(2, branch.strokeWidth * 0.16)}
              strokeLinecap="round"
              transform="translate(-4 -2)"
            />
          )}
        </g>
      ))}
    </g>
  );
}
