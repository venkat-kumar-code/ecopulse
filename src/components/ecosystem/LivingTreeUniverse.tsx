import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { X } from 'lucide-react';
import { useReducedMotion } from '../../config/animations';
import {
  DISCOVERY_FACTS,
  FOLIAGE_CLUSTERS,
  TREE_BRANCHES,
  type DiscoveryFact,
} from './ecosystemData';
import { BranchSystem } from './BranchSystem';
import { LeafCluster } from './LeafCluster';
import { FallingLeaves } from './FallingLeaves';

gsap.registerPlugin(ScrollTrigger);

interface LivingTreeUniverseProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Full-viewport interconnected Living Tree Universe.
 * Branches twist, divide, overlap, and expand edge-to-edge behind and around sections
 * with 3-layer depth parallax, organic ScrollTrigger growth, wind sway, and interactive discovery leaves.
 */
export function LivingTreeUniverse({ containerRef }: LivingTreeUniverseProps) {
  const bgLayerRef = useRef<SVGGElement | null>(null);
  const midLayerRef = useRef<SVGGElement | null>(null);
  const fgLayerRef = useRef<SVGGElement | null>(null);
  const trunkLayerRef = useRef<SVGGElement | null>(null);
  const rootLayerRef = useRef<SVGGElement | null>(null);
  const branchRefs = useRef<(SVGPathElement | null)[]>([]);
  const clusterRefs = useRef<(SVGGElement | null)[]>([]);
  const reduced = useReducedMotion();

  const [activeFact, setActiveFact] = useState<DiscoveryFact | null>(null);

  const bgBranches = TREE_BRANCHES.filter((b) => b.layer === 'bg');
  const midBranches = TREE_BRANCHES.filter((b) => b.layer === 'mid');
  const fgBranches = TREE_BRANCHES.filter((b) => b.layer === 'fg');
  const trunkBranches = midBranches.filter((branch) => branch.id.startsWith('main-trunk'));
  const midCanopyBranches = midBranches.filter((branch) => !branch.id.startsWith('main-trunk'));

  const bgClusters = FOLIAGE_CLUSTERS.filter((c) => c.layer === 'bg');
  const midClusters = FOLIAGE_CLUSTERS.filter((c) => c.layer === 'mid');
  const fgClusters = FOLIAGE_CLUSTERS.filter((c) => c.layer === 'fg');

  const registerBranch = (el: SVGPathElement | null, idx: number) => {
    branchRefs.current[idx] = el;
  };

  useEffect(() => {
    if (reduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Progressive organic branch growth from trunk outward
      branchRefs.current.forEach((path, idx) => {
        if (!path) return;
        const spec = TREE_BRANCHES[idx];
        const len = path.getTotalLength();
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });

        gsap.to(path, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: containerRef.current,
            start: `${Math.max(0, spec.stage * 18 - 8)}% 88%`,
            end: `${Math.min(100, spec.stage * 20 + 28)}% 55%`,
            scrub: 0.9,
          },
        });
      });

      // 2. Progressive foliage cluster blooming along branches
      clusterRefs.current.forEach((group, idx) => {
        if (!group) return;
        const spec = FOLIAGE_CLUSTERS[idx];
        gsap.fromTo(
          group,
          { scale: 0.25, opacity: 0, transformOrigin: 'center center' },
          {
            scale: 1,
            opacity: 1,
            duration: 0.85,
            ease: 'back.out(1.4)',
            scrollTrigger: {
              trigger: containerRef.current,
              start: `${Math.max(2, spec.stage * 18)}% 82%`,
              toggleActions: 'play none none reverse',
            },
          }
        );
      });

      // 3. Three-layer depth parallax
      if (bgLayerRef.current) {
        gsap.to(bgLayerRef.current, {
          y: 65,
          ease: 'none',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
      if (fgLayerRef.current) {
        gsap.to(fgLayerRef.current, {
          y: -85,
          ease: 'none',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // Exploded-view journey: the three organic depth groups fan outward,
      // reveal their layered structure, then reconnect as scrolling continues.
      const exploded = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 72%',
          end: 'bottom 18%',
          scrub: 1.1,
        },
      });
      if (bgLayerRef.current && midLayerRef.current && fgLayerRef.current && trunkLayerRef.current && rootLayerRef.current) {
        exploded
          .to(bgLayerRef.current, { x: -36, y: 18, scale: 0.985, transformOrigin: 'center center', ease: 'power1.inOut' }, 0.22)
          .to(midLayerRef.current, { y: -16, scaleY: 1.035, transformOrigin: 'center center', ease: 'power1.inOut' }, 0.22)
          .to(fgLayerRef.current, { x: 40, y: -18, scale: 1.015, transformOrigin: 'center center', ease: 'power1.inOut' }, 0.22)
          .to(trunkLayerRef.current, { x: 8, scaleX: 1.035, transformOrigin: 'center bottom', ease: 'power1.inOut' }, 0.22)
          .to(rootLayerRef.current, { x: -18, scaleX: 1.08, transformOrigin: 'center top', ease: 'power1.inOut' }, 0.22)
          .to(bgLayerRef.current, { x: 0, y: 0, scale: 1, ease: 'power1.inOut' }, 0.72)
          .to(midLayerRef.current, { y: 0, scaleY: 1, ease: 'power1.inOut' }, 0.72)
          .to(fgLayerRef.current, { x: 0, y: 0, scale: 1, ease: 'power1.inOut' }, 0.72)
          .to(trunkLayerRef.current, { x: 0, scaleX: 1, ease: 'power1.inOut' }, 0.72)
          .to(rootLayerRef.current, { x: 0, scaleX: 1, ease: 'power1.inOut' }, 0.72);
      }
    }, containerRef);

    return () => ctx.revert();
  }, [containerRef, reduced]);

  return (
    <>
      <FallingLeaves />

      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <svg
          viewBox="0 0 1440 2520"
          preserveAspectRatio="xMidYMin slice"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="ecoBarkBg" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#245A3B" />
              <stop offset="100%" stopColor="#163D2B" />
            </linearGradient>
            <linearGradient id="ecoBarkMid" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#35251A" />
              <stop offset="38%" stopColor="#7C5C40" />
              <stop offset="68%" stopColor="#5C442F" />
              <stop offset="100%" stopColor="#244630" />
            </linearGradient>
            <linearGradient id="ecoBarkFg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6B4D35" />
              <stop offset="100%" stopColor="#1A442E" />
            </linearGradient>
            <linearGradient id="ecoSunShaft" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF5D6" stopOpacity="0.24" />
              <stop offset="48%" stopColor="#B9D9A8" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#B9D9A8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* CINEMATIC SUNLIGHT SHAFTS filtering through canopy gaps */}
          <g className="sunbeam-ray" opacity="0.72">
            <polygon points="180,0 420,0 920,1650 560,1650" fill="url(#ecoSunShaft)" />
            <polygon points="620,0 860,0 1320,1920 980,1920" fill="url(#ecoSunShaft)" />
            <polygon points="960,180 1180,180 1440,1450 1120,1450" fill="url(#ecoSunShaft)" />
          </g>

          {/* BACKGROUND LAYER (distant canopy & branches) */}
          <g ref={bgLayerRef} className="wind-sway-slow">
            <BranchSystem branches={bgBranches} layer="bg" registerRef={registerBranch} startIndex={0} />
            {bgClusters.map((c, i) => (
              <g key={c.id} ref={(el) => { clusterRefs.current[i] = el; }}>
                <LeafCluster x={c.x} y={c.y} scale={c.scale} rot={c.rot} tone={c.tone} opacity={0.42} />
              </g>
            ))}
          </g>

          {/* MIDDLE LAYER (massive trunk + sweeping primary/secondary/tertiary branches) */}
          <g ref={midLayerRef}>
            <BranchSystem
              branches={midCanopyBranches}
              layer="mid"
              registerRef={registerBranch}
              startIndex={bgBranches.length + trunkBranches.length}
            />
            <g className="wind-sway">
              {midClusters.map((c, i) => (
                <g key={c.id} ref={(el) => { clusterRefs.current[bgClusters.length + i] = el; }}>
                  <LeafCluster x={c.x} y={c.y} scale={c.scale} rot={c.rot} tone={c.tone} opacity={0.78} />
                </g>
              ))}
            </g>
          </g>

          {/* Trunk and roots remain joined; scroll gently opens their inner layers. */}
          <g ref={trunkLayerRef}>
            <BranchSystem branches={trunkBranches} layer="mid" registerRef={registerBranch} startIndex={bgBranches.length} />
            <path d="M699 2380 C678 2395 649 2412 611 2428 M704 2392 C711 2410 726 2422 751 2434" fill="none" stroke="#d5b88b" strokeOpacity=".48" strokeWidth="3" strokeLinecap="round" />
            <path d="M708 2328 C688 2260 701 2190 719 2110" fill="none" stroke="#d5b88b" strokeOpacity=".18" strokeWidth="2" />
          </g>
          <g ref={rootLayerRef} className="pointer-events-none">
            <path d="M700 2370 C666 2390 620 2405 568 2438 C535 2457 503 2460 472 2453 M700 2370 C733 2394 773 2408 820 2437 C856 2458 895 2460 929 2449 M689 2383 C653 2418 638 2440 628 2472 M714 2381 C754 2412 772 2444 781 2470 M669 2397 C632 2404 594 2423 570 2451 M734 2398 C775 2402 811 2422 838 2451" fill="none" stroke="#76523a" strokeOpacity=".5" strokeWidth="8" strokeLinecap="round" />
            <path d="M700 2370 C666 2390 620 2405 568 2438 M700 2370 C733 2394 773 2408 820 2437" fill="none" stroke="#cfad7d" strokeOpacity=".62" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* FOREGROUND LAYER (edge-framing sunlit branches & leaves) */}
          <g ref={fgLayerRef} className="wind-sway-slow">
            <BranchSystem
              branches={fgBranches}
              layer="fg"
              registerRef={registerBranch}
              startIndex={bgBranches.length + midBranches.length}
            />
            {fgClusters.map((c, i) => (
              <g key={c.id} ref={(el) => { clusterRefs.current[bgClusters.length + midClusters.length + i] = el; }}>
                <LeafCluster x={c.x} y={c.y} scale={c.scale} rot={c.rot} tone={c.tone} opacity={0.9} />
              </g>
            ))}
          </g>

          {/* Subtle interactive discovery buds (desktop) */}
          <g className="pointer-events-auto hidden lg:block">
            {DISCOVERY_FACTS.map((item) => (
              <g
                key={item.id}
                transform={`translate(${item.x} ${item.y})`}
                onClick={() => setActiveFact(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveFact(item);
                  }
                }}
                tabIndex={0}
                className="cursor-pointer focus:outline-none"
                role="button"
                aria-label={`Discover environmental fact: ${item.title}`}
              >
                <circle r="18" fill="#B9D9A8" fillOpacity="0.32" className="ripple-ring" />
                <circle r="8" fill="#245A3B" stroke="#F7F5EA" strokeWidth="2.5" />
                <circle r="3" fill="#F2A762" />
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Non-intrusive environmental fact toast when user clicks a discovery bud */}
      {activeFact && (
        <div
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl bg-[#163D2B] text-[#F7F5EA] border border-[#B9D9A8]/35 p-4 shadow-2xl space-y-1.5"
          role="dialog"
          aria-label={activeFact.title}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#B9D9A8]">{activeFact.sdg}</span>
              <h4 className="text-sm font-extrabold">{activeFact.title}</h4>
            </div>
            <button
              type="button"
              onClick={() => setActiveFact(null)}
              aria-label="Close fact"
              className="p-1 rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#DCE8D5] leading-relaxed">{activeFact.fact}</p>
        </div>
      )}
    </>
  );
}
