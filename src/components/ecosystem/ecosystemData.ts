export interface BranchPathSpec {
  id: string;
  tier: 'primary' | 'secondary' | 'tertiary';
  layer: 'bg' | 'mid' | 'fg';
  d: string;
  strokeWidth: number;
  stage: number; // 0..4 scroll stage
}

export interface ClusterSpec {
  id: string;
  x: number;
  y: number;
  scale: number;
  rot: number;
  layer: 'bg' | 'mid' | 'fg';
  tone: 'deep' | 'forest' | 'leaf' | 'sunlit';
  stage: number;
}

export interface DiscoveryFact {
  id: string;
  x: number;
  y: number;
  title: string;
  fact: string;
  sdg: string;
}

/**
 * Full-viewport (viewBox 0 0 1440 2400) twisting, asymmetrical,
 * interconnected tree branch system.
 * Branches sweep left-to-right, right-to-left, and extend off-screen edges.
 */
export const TREE_BRANCHES: BranchPathSpec[] = [
  // === BACKGROUND LAYER (distant, atmospheric branches) ===
  {
    id: 'bg-left-sweep',
    tier: 'primary',
    layer: 'bg',
    d: 'M680 340 C 520 290, 320 350, 140 260 C 40 210, -40 240, -90 190',
    strokeWidth: 26,
    stage: 0,
  },
  {
    id: 'bg-right-sweep',
    tier: 'primary',
    layer: 'bg',
    d: 'M760 440 C 960 360, 1140 420, 1340 310 C 1420 265, 1480 280, 1540 240',
    strokeWidth: 24,
    stage: 1,
  },
  {
    id: 'bg-mid-cross',
    tier: 'primary',
    layer: 'bg',
    d: 'M660 1120 C 480 1020, 260 1100, 60 980 C -40 920, -100 940, -160 890',
    strokeWidth: 22,
    stage: 2,
  },
  {
    id: 'bg-lower-right',
    tier: 'primary',
    layer: 'bg',
    d: 'M770 1560 C 980 1470, 1180 1540, 1390 1420 C 1460 1380, 1500 1390, 1560 1350',
    strokeWidth: 20,
    stage: 3,
  },

  // === MIDDLE LAYER (massive trunk + sweeping primary/secondary/tertiary) ===
  // Massive twisting central trunk (spans bottom to top)
  {
    id: 'main-trunk-core',
    tier: 'primary',
    layer: 'mid',
    d: 'M700 2420 C 660 2140, 770 1860, 680 1540 C 610 1290, 790 1040, 710 740 C 655 520, 745 260, 720 -40',
    strokeWidth: 64,
    stage: 0,
  },
  {
    id: 'main-trunk-twist',
    tier: 'primary',
    layer: 'mid',
    d: 'M735 2420 C 790 2120, 650 1820, 730 1510 C 795 1260, 635 1010, 735 720 C 790 540, 695 280, 715 -40',
    strokeWidth: 32,
    stage: 0,
  },

  // Branch 1: Leftward sweeping primary (Personal Impact -> Activities)
  {
    id: 'mid-p1-left',
    tier: 'primary',
    layer: 'mid',
    d: 'M695 660 C 560 560, 410 610, 230 500 C 110 425, 20 455, -80 390',
    strokeWidth: 28,
    stage: 1,
  },
  {
    id: 'mid-s1-left-up',
    tier: 'secondary',
    layer: 'mid',
    d: 'M430 562 C 370 465, 290 420, 195 340 C 135 290, 90 265, 45 205',
    strokeWidth: 14,
    stage: 1,
  },
  {
    id: 'mid-s1-left-down',
    tier: 'secondary',
    layer: 'mid',
    d: 'M310 535 C 245 615, 165 655, 70 725',
    strokeWidth: 11,
    stage: 1,
  },
  {
    id: 'mid-t1-twig-a',
    tier: 'tertiary',
    layer: 'mid',
    d: 'M255 395 C 225 340, 210 290, 175 245',
    strokeWidth: 5,
    stage: 1,
  },
  {
    id: 'mid-t1-twig-b',
    tier: 'tertiary',
    layer: 'mid',
    d: 'M185 470 C 145 430, 105 405, 65 380',
    strokeWidth: 4.5,
    stage: 1,
  },

  // Branch 2: Rightward sweeping primary (Knowledge Canopy / 17 SDGs)
  {
    id: 'mid-p2-right',
    tier: 'primary',
    layer: 'mid',
    d: 'M725 920 C 890 810, 1050 870, 1240 760 C 1360 690, 1440 720, 1520 650',
    strokeWidth: 26,
    stage: 2,
  },
  {
    id: 'mid-s2-right-up',
    tier: 'secondary',
    layer: 'mid',
    d: 'M985 835 C 1060 720, 1140 660, 1245 585 C 1315 535, 1365 505, 1410 445',
    strokeWidth: 13,
    stage: 2,
  },
  {
    id: 'mid-s2-right-low',
    tier: 'secondary',
    layer: 'mid',
    d: 'M1120 815 C 1185 900, 1265 945, 1365 1015',
    strokeWidth: 10,
    stage: 2,
  },
  {
    id: 'mid-t2-twig-a',
    tier: 'tertiary',
    layer: 'mid',
    d: 'M1135 670 C 1165 615, 1175 565, 1215 515',
    strokeWidth: 4.5,
    stage: 2,
  },

  // Branch 3: Left-crossing organic arch (Ripple Simulator)
  {
    id: 'mid-p3-left',
    tier: 'primary',
    layer: 'mid',
    d: 'M680 1380 C 510 1280, 340 1360, 150 1250 C 40 1185, -30 1210, -100 1140',
    strokeWidth: 24,
    stage: 3,
  },
  {
    id: 'mid-s3-left-arch',
    tier: 'secondary',
    layer: 'mid',
    d: 'M420 1315 C 350 1205, 250 1155, 155 1085',
    strokeWidth: 12,
    stage: 3,
  },
  {
    id: 'mid-t3-twig-a',
    tier: 'tertiary',
    layer: 'mid',
    d: 'M265 1170 C 215 1110, 185 1070, 135 1030',
    strokeWidth: 4.5,
    stage: 3,
  },

  // Branch 4: Grand Canopy Spread (Community & Forest Ecosystem)
  {
    id: 'mid-p4-right',
    tier: 'primary',
    layer: 'mid',
    d: 'M715 1860 C 900 1750, 1090 1820, 1290 1700 C 1390 1640, 1450 1665, 1540 1600',
    strokeWidth: 28,
    stage: 4,
  },
  {
    id: 'mid-p4-left',
    tier: 'primary',
    layer: 'mid',
    d: 'M690 2020 C 500 1920, 310 1990, 120 1870 C 20 1810, -50 1840, -120 1775',
    strokeWidth: 26,
    stage: 4,
  },
  {
    id: 'mid-s4-up-right',
    tier: 'secondary',
    layer: 'mid',
    d: 'M1020 1785 C 1085 1675, 1165 1625, 1255 1555',
    strokeWidth: 13,
    stage: 4,
  },
  {
    id: 'mid-s4-up-left',
    tier: 'secondary',
    layer: 'mid',
    d: 'M380 1955 C 315 1845, 240 1795, 145 1730',
    strokeWidth: 12,
    stage: 4,
  },

  // === FOREGROUND EDGE-FRAMING BRANCHES ===
  {
    id: 'fg-top-left',
    tier: 'secondary',
    layer: 'fg',
    d: 'M-30 120 C 90 175, 185 145, 285 215',
    strokeWidth: 12,
    stage: 0,
  },
  {
    id: 'fg-mid-right',
    tier: 'secondary',
    layer: 'fg',
    d: 'M1480 1080 C 1350 1135, 1255 1105, 1150 1175',
    strokeWidth: 12,
    stage: 2,
  },
  {
    id: 'fg-low-left',
    tier: 'secondary',
    layer: 'fg',
    d: 'M-30 1660 C 95 1605, 190 1635, 290 1565',
    strokeWidth: 11,
    stage: 3,
  },
];

export const FOLIAGE_CLUSTERS: ClusterSpec[] = [
  // Background distant clusters
  { id: 'c-bg-1', x: 180, y: 270, scale: 1.5, rot: -22, layer: 'bg', tone: 'deep', stage: 0 },
  { id: 'c-bg-2', x: 1280, y: 330, scale: 1.6, rot: 26, layer: 'bg', tone: 'deep', stage: 1 },
  { id: 'c-bg-3', x: 130, y: 1000, scale: 1.55, rot: -18, layer: 'bg', tone: 'deep', stage: 2 },
  { id: 'c-bg-4', x: 1340, y: 1440, scale: 1.65, rot: 20, layer: 'bg', tone: 'deep', stage: 3 },

  // Middle lush clusters attached to primary/secondary/tertiary tips
  { id: 'c-m-1', x: 65, y: 225, scale: 1.2, rot: -35, layer: 'mid', tone: 'forest', stage: 1 },
  { id: 'c-m-2', x: 205, y: 340, scale: 1.15, rot: -18, layer: 'mid', tone: 'leaf', stage: 1 },
  { id: 'c-m-3', x: 85, y: 405, scale: 1.3, rot: -42, layer: 'mid', tone: 'forest', stage: 1 },
  { id: 'c-m-4', x: 95, y: 715, scale: 1.1, rot: -55, layer: 'mid', tone: 'sunlit', stage: 1 },
  { id: 'c-m-5', x: 1390, y: 460, scale: 1.25, rot: 38, layer: 'mid', tone: 'forest', stage: 2 },
  { id: 'c-m-6', x: 1225, y: 550, scale: 1.15, rot: 24, layer: 'mid', tone: 'leaf', stage: 2 },
  { id: 'c-m-7', x: 1350, y: 710, scale: 1.35, rot: 45, layer: 'mid', tone: 'forest', stage: 2 },
  { id: 'c-m-8', x: 1345, y: 995, scale: 1.15, rot: 52, layer: 'mid', tone: 'sunlit', stage: 2 },
  { id: 'c-m-9', x: 145, y: 1085, scale: 1.25, rot: -30, layer: 'mid', tone: 'leaf', stage: 3 },
  { id: 'c-m-10', x: 65, y: 1220, scale: 1.3, rot: -40, layer: 'mid', tone: 'forest', stage: 3 },
  { id: 'c-m-11', x: 1265, y: 1560, scale: 1.35, rot: 28, layer: 'mid', tone: 'leaf', stage: 4 },
  { id: 'c-m-12', x: 1365, y: 1680, scale: 1.4, rot: 42, layer: 'mid', tone: 'forest', stage: 4 },
  { id: 'c-m-13', x: 155, y: 1735, scale: 1.3, rot: -26, layer: 'mid', tone: 'sunlit', stage: 4 },
  { id: 'c-m-14', x: 85, y: 1855, scale: 1.4, rot: -44, layer: 'mid', tone: 'forest', stage: 4 },

  // Foreground sunlit framing clusters
  { id: 'c-fg-1', x: 255, y: 205, scale: 1.05, rot: 14, layer: 'fg', tone: 'sunlit', stage: 0 },
  { id: 'c-fg-2', x: 1175, y: 1165, scale: 1.15, rot: -20, layer: 'fg', tone: 'sunlit', stage: 2 },
  { id: 'c-fg-3', x: 265, y: 1575, scale: 1.1, rot: 18, layer: 'fg', tone: 'leaf', stage: 3 },
];

export const DISCOVERY_FACTS: DiscoveryFact[] = [
  {
    id: 'fact-commute',
    x: 210,
    y: 495,
    title: 'Active Mobility',
    fact: 'Replacing a 5 km solo petrol car trip with cycling avoids roughly 0.85 kg CO₂e (UK DESNZ/DEFRA average).',
    sdg: 'SDG 11 & 13',
  },
  {
    id: 'fact-canopy',
    x: 1215,
    y: 755,
    title: 'Urban Canopy Cooling',
    fact: 'Mature urban tree canopies can noticeably reduce peak summer street temperatures through shade and evapotranspiration.',
    sdg: 'SDG 13 & 15',
  },
  {
    id: 'fact-water',
    x: 175,
    y: 1245,
    title: 'Every Minute Counts',
    fact: 'Shortening a shower on a standard 9 L/min showerhead by 4 minutes saves roughly 36 litres of treated water.',
    sdg: 'SDG 6',
  },
];
