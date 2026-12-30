import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../config/animations';

gsap.registerPlugin(ScrollTrigger);

interface LeafClusterSpec {
  cx: number;
  cy: number;
  scale: number;
  rot: number;
  layer: 'bg' | 'mid' | 'fg';
  color: string;
}

const LEAF_CLUSTERS: LeafClusterSpec[] = [
  // Background canopy (darker, softer)
  { cx: 48, cy: 192, scale: 0.9, rot: -32, layer: 'bg', color: '#163D2B' },
  { cx: 138, cy: 168, scale: 1.0, rot: 28, layer: 'bg', color: '#163D2B' },
  { cx: 28, cy: 430, scale: 0.95, rot: -18, layer: 'bg', color: '#1C4B34' },
  { cx: 158, cy: 412, scale: 1.05, rot: 24, layer: 'bg', color: '#163D2B' },
  { cx: 34, cy: 668, scale: 0.92, rot: -26, layer: 'bg', color: '#1C4B34' },
  { cx: 148, cy: 650, scale: 1.0, rot: 19, layer: 'bg', color: '#163D2B' },
  { cx: 42, cy: 892, scale: 1.1, rot: -20, layer: 'bg', color: '#163D2B' },
  { cx: 142, cy: 882, scale: 1.12, rot: 22, layer: 'bg', color: '#1C4B34' },
  { cx: 90, cy: 1090, scale: 1.25, rot: -8, layer: 'bg', color: '#163D2B' },
  // Middle foliage (rich forest & leaf green)
  { cx: 36, cy: 204, scale: 0.85, rot: -45, layer: 'mid', color: '#245A3B' },
  { cx: 148, cy: 190, scale: 0.88, rot: 35, layer: 'mid', color: '#2E6E46' },
  { cx: 18, cy: 446, scale: 0.86, rot: -38, layer: 'mid', color: '#245A3B' },
  { cx: 164, cy: 432, scale: 0.92, rot: 42, layer: 'mid', color: '#2E6E46' },
  { cx: 22, cy: 684, scale: 0.84, rot: -40, layer: 'mid', color: '#3A7D52' },
  { cx: 158, cy: 666, scale: 0.9, rot: 34, layer: 'mid', color: '#245A3B' },
  { cx: 28, cy: 912, scale: 0.95, rot: -28, layer: 'mid', color: '#2E6E46' },
  { cx: 152, cy: 902, scale: 0.98, rot: 30, layer: 'mid', color: '#3A7D52' },
  { cx: 74, cy: 1068, scale: 1.0, rot: -18, layer: 'mid', color: '#245A3B' },
  { cx: 112, cy: 1072, scale: 1.0, rot: 16, layer: 'mid', color: '#2E6E46' },
  // Foreground sunlit leaves
  { cx: 26, cy: 188, scale: 0.72, rot: -52, layer: 'fg', color: '#65A765' },
  { cx: 156, cy: 176, scale: 0.75, rot: 48, layer: 'fg', color: '#8FC486' },
  { cx: 14, cy: 422, scale: 0.7, rot: -48, layer: 'fg', color: '#65A765' },
  { cx: 168, cy: 408, scale: 0.74, rot: 46, layer: 'fg', color: '#B9D9A8' },
  { cx: 20, cy: 658, scale: 0.7, rot: -42, layer: 'fg', color: '#8FC486' },
  { cx: 160, cy: 642, scale: 0.72, rot: 40, layer: 'fg', color: '#65A765' },
  { cx: 32, cy: 880, scale: 0.78, rot: -34, layer: 'fg', color: '#B9D9A8' },
  { cx: 148, cy: 870, scale: 0.8, rot: 36, layer: 'fg', color: '#65A765' },
  { cx: 92, cy: 1044, scale: 0.85, rot: -4, layer: 'fg', color: '#8FC486' },
];

/**
 * Multi-leaf cluster with veins and subtle directional shading.
 */
function LeafCluster({ cx, cy, scale, rot, color, opacity = 1 }: {
  cx: number; cy: number; scale: number; rot: number; color: string; opacity?: number;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      <path
        d="M0 0 C -12 -6, -18 -20, -4 -30 C 8 -20, 10 -6, 0 0 Z"
        fill={color}
      />
      <path
        d="M0 -2 C -1 -12, -2 -20, -3.5 -27 M-1 -10 L -6 -15 M-1.5 -16 L 4 -20"
        stroke="#F7F5EA"
        strokeOpacity="0.32"
        strokeWidth="0.9"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M2 -4 C 14 -12, 22 -24, 16 -34 C 4 -28, -2 -14, 2 -4 Z"
        fill={color}
        opacity="0.9"
      />
      <path
        d="M4 -8 C 9 -16, 13 -24, 15 -31"
        stroke="#DCE8D5"
        strokeOpacity="0.28"
        strokeWidth="0.8"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

/**
 * Realistic, mature Living Tree SVG spine connecting Roots -> Trunk -> Multi-level Branches -> Dense Canopy.
 */
export function LivingTreeSpine({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const trunkGroupRef = useRef<SVGGElement | null>(null);
  const bgLeavesRef = useRef<SVGGElement | null>(null);
  const midLeavesRef = useRef<SVGGElement | null>(null);
  const fgLeavesRef = useRef<SVGGElement | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      if (trunkGroupRef.current) {
        gsap.fromTo(
          trunkGroupRef.current,
          { scaleY: 0.25, opacity: 0.4, transformOrigin: 'center top' },
          {
            scaleY: 1,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: containerRef.current,
              start: 'top 75%',
              end: 'bottom 85%',
              scrub: 0.7,
            },
          }
        );
      }

      [bgLeavesRef.current, midLeavesRef.current, fgLeavesRef.current].forEach((group, i) => {
        if (!group) return;
        gsap.fromTo(
          group,
          { opacity: 0.1, scale: 0.94, transformOrigin: 'center center' },
          {
            opacity: 1,
            scale: 1,
            duration: 1.0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: containerRef.current,
              start: `${12 + i * 16}% 80%`,
              toggleActions: 'play none none reverse',
            },
          }
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, [containerRef, reduced]);

  return (
    <div
      className="pointer-events-none absolute inset-y-0 left-0 sm:left-2 lg:left-1/2 lg:-translate-x-1/2 w-20 sm:w-28 lg:w-52 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg viewBox="0 0 180 1200" preserveAspectRatio="none" className="w-full h-full">
        <defs>
          <linearGradient id="barkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4A3525" />
            <stop offset="35%" stopColor="#6D5038" />
            <stop offset="68%" stopColor="#806447" />
            <stop offset="100%" stopColor="#3F2D20" />
          </linearGradient>
          <linearGradient id="branchGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5B422E" />
            <stop offset="100%" stopColor="#2F5D3D" />
          </linearGradient>
        </defs>

        {/* Tapered realistic trunk with organic contours and subtle bark texture */}
        <g ref={trunkGroupRef}>
          <path
            d="M72 0 C 74 160, 78 320, 70 480 C 64 620, 78 780, 73 960 C 69 1060, 58 1140, 46 1200 L 134 1200 C 120 1135, 110 1055, 107 955 C 102 780, 115 620, 108 475 C 102 320, 106 160, 104 0 Z"
            fill="url(#barkGrad)"
            opacity="0.34"
          />
          {/* Bark ridges */}
          <path
            d="M84 40 C 86 240, 82 440, 88 640 C 92 840, 84 1020, 78 1180 M98 90 C 96 310, 102 510, 96 710 C 93 900, 100 1060, 106 1180"
            stroke="#3B291C"
            strokeOpacity="0.28"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />

          {/* Primary -> Secondary -> Tertiary tapered branches */}
          {/* Level 1: Branch 1 (Left & Right) */}
          <path d="M78 245 C 58 228, 38 212, 18 198 C 36 202, 58 214, 80 228 Z" fill="url(#branchGrad)" opacity="0.52" />
          <path d="M46 216 C 34 198, 26 184, 22 174" stroke="#4F3B2B" strokeOpacity="0.45" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M102 222 C 122 204, 144 188, 162 172 C 142 178, 122 192, 100 206 Z" fill="url(#branchGrad)" opacity="0.5" />
          <path d="M132 196 C 144 182, 152 172, 158 160" stroke="#4F3B2B" strokeOpacity="0.42" strokeWidth="2" fill="none" strokeLinecap="round" />

          {/* Level 2: Branch 2 (Left & Right) */}
          <path d="M74 495 C 52 472, 32 454, 12 436 C 34 446, 54 462, 76 476 Z" fill="url(#branchGrad)" opacity="0.52" />
          <path d="M42 464 C 30 448, 22 434, 16 420" stroke="#4F3B2B" strokeOpacity="0.45" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M104 472 C 128 450, 148 432, 170 416 C 148 424, 128 438, 102 454 Z" fill="url(#branchGrad)" opacity="0.52" />
          <path d="M138 442 C 150 426, 158 412, 166 400" stroke="#4F3B2B" strokeOpacity="0.42" strokeWidth="2" fill="none" strokeLinecap="round" />

          {/* Level 3: Branch 3 (Left & Right) */}
          <path d="M76 732 C 54 710, 34 692, 14 676 C 36 686, 56 700, 78 714 Z" fill="url(#branchGrad)" opacity="0.5" />
          <path d="M104 712 C 126 690, 146 672, 166 656 C 144 666, 124 680, 102 694 Z" fill="url(#branchGrad)" opacity="0.5" />

          {/* Level 4: Upper Canopy Branches */}
          <path d="M78 960 C 56 936, 36 916, 18 898 C 40 908, 60 924, 80 940 Z" fill="url(#branchGrad)" opacity="0.55" />
          <path d="M102 945 C 124 920, 146 900, 166 882 C 142 894, 122 910, 100 928 Z" fill="url(#branchGrad)" opacity="0.55" />
        </g>

        {/* Background Foliage Layer */}
        <g ref={bgLeavesRef} className="wind-sway-slow">
          {LEAF_CLUSTERS.filter((l) => l.layer === 'bg').map((l, i) => (
            <LeafCluster key={`bg-${i}`} {...l} opacity={0.48} />
          ))}
        </g>

        {/* Middle Foliage Layer */}
        <g ref={midLeavesRef} className="wind-sway">
          {LEAF_CLUSTERS.filter((l) => l.layer === 'mid').map((l, i) => (
            <LeafCluster key={`mid-${i}`} {...l} opacity={0.72} />
          ))}
        </g>

        {/* Foreground Sunlit Leaves */}
        <g ref={fgLeavesRef} className="wind-sway-slow">
          {LEAF_CLUSTERS.filter((l) => l.layer === 'fg').map((l, i) => (
            <LeafCluster key={`fg-${i}`} {...l} opacity={0.85} />
          ))}
        </g>
      </svg>
    </div>
  );
}
