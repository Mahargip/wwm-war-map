import type { BoardSnapshot, BoardState, GuidePost, MapPreset, MarkerMeta, PlacedUnit, Point, Role, Team } from '../types/board';

export const MAP_WIDTH = 1430;
export const MAP_HEIGHT = 1100;

export const MAP_PRESETS: { id: MapPreset; label: string; src: string }[] = [
  { id: 'war-council', label: 'War Council', src: '/art/arena-council.jpg' },
  { id: 'arena-dark', label: 'Arena (Dark)', src: '/art/arena-classic.jpg' },
  { id: 'arena-classic', label: 'Arena (Classic)', src: '/art/arena-classic.jpg' },
];

export const DEFAULT_MAP_SRC = MAP_PRESETS[0].src;

export function getMapPresetSrc(preset: MapPreset | undefined): string {
  return MAP_PRESETS.find((p) => p.id === preset)?.src ?? DEFAULT_MAP_SRC;
}

export const TEAM_COLORS = [
  '#5fa8ff',
  '#ffcf70',
  '#59d39c',
  '#d28aff',
  '#ff8a65',
  '#4dd0e1',
  '#f48fb1',
  '#aed581',
];

export const ROLE_META: Record<Role, { label: string; color: string; bg: string; ring: string }> = {
  Tank: { label: 'Tank', color: '#78b8ff', bg: 'rgba(65, 134, 224, 0.22)', ring: 'rgba(95, 168, 255, 0.25)' },
  DPS: { label: 'DPS', color: '#ff8a6e', bg: 'rgba(229, 98, 72, 0.22)', ring: 'rgba(255, 122, 92, 0.24)' },
  Healer: { label: 'Healer', color: '#69e0a3', bg: 'rgba(62, 196, 125, 0.22)', ring: 'rgba(89, 211, 156, 0.25)' },
};

export const MARKER_CATALOG: MarkerMeta[] = [
  { type: 'attack', label: 'Attack', shortLabel: 'ATK', group: 'command', color: '#ff7d66', bg: '#3b1e1b' },
  { type: 'defend', label: 'Defend', shortLabel: 'DEF', group: 'command', color: '#74b9ff', bg: '#192a3d' },
  { type: 'hold', label: 'Hold', shortLabel: 'HLD', group: 'command', color: '#ffcf70', bg: '#382e18' },
  { type: 'danger', label: 'Danger', shortLabel: 'DGR', group: 'command', color: '#ff5252', bg: '#3a1618' },
  { type: 'yes', label: 'Yes', shortLabel: 'YES', group: 'command', color: '#5be09d', bg: '#173324' },
  { type: 'no', label: 'No', shortLabel: 'NO', group: 'command', color: '#ff6b78', bg: '#381a1e' },
  { type: 'enemy_dps', label: 'Enemy DPS / Tank', shortLabel: 'ED', group: 'enemy', color: '#ff5d5d', bg: '#3a1414' },
  { type: 'enemy_healer', label: 'Enemy Healer', shortLabel: 'EH', group: 'enemy', color: '#63e39c', bg: '#133020' },
  { type: 'tank', label: 'Tank', shortLabel: 'TNK', group: 'role', color: '#78b8ff', bg: '#182b42' },
  { type: 'dps', label: 'DPS', shortLabel: 'DPS', group: 'role', color: '#ff8a6e', bg: '#3d201a' },
  { type: 'healer', label: 'Healer', shortLabel: 'HLR', group: 'role', color: '#69e0a3', bg: '#183626' },
  { type: 'enemy_group', label: 'Enemy group', shortLabel: 'E5', group: 'enemy', color: '#ff7566', bg: '#361918' },
  { type: 'note', label: 'Note', shortLabel: 'NT', group: 'note', color: '#ffcf70', bg: '#272318' },
];

export const MARKER_MAP = new Map<string, MarkerMeta>(MARKER_CATALOG.map((m) => [m.type, m]));

// Calibrated static objective positions (normalized 0..1) for Roti GvG Arena (Blue = West, Red = East)
export const BOSS_POINTS: { id: string; label: string; x: number; y: number }[] = [
  { id: 'boss-north', label: 'North Boss', x: 0.422, y: 0.122 },
  { id: 'boss-south', label: 'South Boss', x: 0.576, y: 0.878 },
];

export const OUTPOST_POINTS: { id: string; label: string; x: number; y: number }[] = [
  { id: 'outpost-north', label: 'North Outpost', x: 0.576, y: 0.122 },
  { id: 'outpost-south', label: 'South Outpost', x: 0.424, y: 0.878 },
];

export const TOWER_POINTS: { id: string; side: 'blue' | 'red'; label: string; x: number; y: number }[] = [
  { id: 'b-top', side: 'blue', label: 'Blue Top Tower', x: 0.388, y: 0.315 },
  { id: 'b-mid', side: 'blue', label: 'Blue Mid Tower', x: 0.388, y: 0.498 },
  { id: 'b-bot', side: 'blue', label: 'Blue Bot Tower', x: 0.388, y: 0.682 },
  { id: 'r-top', side: 'red', label: 'Red Top Tower', x: 0.606, y: 0.315 },
  { id: 'r-mid', side: 'red', label: 'Red Mid Tower', x: 0.606, y: 0.498 },
  { id: 'r-bot', side: 'red', label: 'Red Bot Tower', x: 0.606, y: 0.682 },
];

export const JUNGLE_MOB_POINTS: { id: string; side: 'west' | 'east'; x: number; y: number }[] = [
  { id: 'jw-1', side: 'west', x: 0.362, y: 0.426 },
  { id: 'jw-2', side: 'west', x: 0.44, y: 0.426 },
  { id: 'jw-3', side: 'west', x: 0.362, y: 0.572 },
  { id: 'jw-4', side: 'west', x: 0.436, y: 0.612 },
  { id: 'je-1', side: 'east', x: 0.562, y: 0.386 },
  { id: 'je-2', side: 'east', x: 0.634, y: 0.426 },
  { id: 'je-3', side: 'east', x: 0.558, y: 0.572 },
  { id: 'je-4', side: 'east', x: 0.634, y: 0.572 },
];

// West / East base courtyard bounding boxes for Geese
export const WEST_BASE_BOUNDS = { minX: 0.14, maxX: 0.24, minY: 0.42, maxY: 0.58 };
export const EAST_BASE_BOUNDS = { minX: 0.76, maxX: 0.86, minY: 0.42, maxY: 0.58 };

export function clampGoosePosition(side: 'blue' | 'red', p: Point, sidesSwapped = false): Point {
  const useWest = sidesSwapped ? side === 'red' : side === 'blue';
  const b = useWest ? WEST_BASE_BOUNDS : EAST_BASE_BOUNDS;
  return {
    x: Math.max(b.minX, Math.min(b.maxX, p.x)),
    y: Math.max(b.minY, Math.min(b.maxY, p.y)),
  };
}

export const QUICK_POPULATE_ENEMIES: { refId: string; label: string; x: number; y: number }[] = [
  { refId: 'enemy-q1', label: 'Enemy 1', x: 0.66, y: 0.3 },
  { refId: 'enemy-q2', label: 'Enemy 2', x: 0.66, y: 0.5 },
  { refId: 'enemy-q3', label: 'Enemy 3', x: 0.66, y: 0.7 },
  { refId: 'enemy-q4', label: 'Enemy 4', x: 0.545, y: 0.355 },
  { refId: 'enemy-q5', label: 'Enemy 5', x: 0.545, y: 0.645 },
  { refId: 'enemy-q6', label: 'Enemy 6', x: 0.745, y: 0.5 },
];

export function getQuickPopulateEnemies(sidesSwapped: boolean): { refId: string; label: string; x: number; y: number }[] {
  if (!sidesSwapped) return QUICK_POPULATE_ENEMIES;
  return QUICK_POPULATE_ENEMIES.map((e) => ({
    ...e,
    x: Number((1 - e.x).toFixed(3)),
  }));
}

export function createEnemyMembers(): { id: string; role: 'dps' | 'healer' }[] {
  return [
    { id: crypto.randomUUID(), role: 'dps' },
    { id: crypto.randomUUID(), role: 'dps' },
    { id: crypto.randomUUID(), role: 'dps' },
    { id: crypto.randomUUID(), role: 'dps' },
    { id: crypto.randomUUID(), role: 'healer' },
  ];
}

export function createEnemyPlacement(x: number, y: number, refId?: string, label = 'Enemy 5'): PlacedUnit {
  return {
    id: crypto.randomUUID(),
    kind: 'enemy_group',
    refId: refId ?? `enemy-${crypto.randomUUID().slice(0, 6)}`,
    label,
    x,
    y,
    shape: 'round',
    enemyMembers: createEnemyMembers(),
  };
}

export function createDefaultGuides(): GuidePost[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'guide-basics',
      title: 'GvG Basics for New Members',
      category: 'Newbie Guide',
      pinned: true,
      author: 'Guild Lead',
      updatedAt: now,
      content: `Welcome to **Roti**. Read this quick checklist before your first Guild War.

## Before the match
- Check the **Roster Sheet** tab to confirm your team, role, and weapons.
- Open the **War Map** tab and listen to your team shotcaller in voice.
- Be in position 5 minutes before the gate opens.

## Core objectives
1. **Towers (6 total):** Three Blue on our side, three Red on the enemy side. Protect mid tower first.
2. **Bosses (2 total):** Located in the North-West and South-East alcoves. Rotate together when called.
3. **Jungle camps (8 total):** Clear camps on timer to stay ahead in pressure. Use the **Jungle timer** on the War Map for cues.
4. **Geese & Spirit Trees:** Keep an eye on enemy dives into our base courtyard.

## Quick comms tips
- Call out enemy healers first (` + '`ED` / `EH`' + ` markers on the map).
- Stay compacted with your squad during pushes so heals land on everyone.`,
    },
    {
      id: 'guide-pathways',
      title: 'Roles, Pathways & Jungle Timing',
      category: 'Build & Roles',
      pinned: false,
      author: 'Guild Lead',
      updatedAt: now,
      content: `Use the **Roster Sheet** to pick a full pathway or mix weapons for a **Hybrid** setup.

## Recommended roles
- **Tank:** Stonesplit Strength or Stonesplit Might. Hold choke points and peel for healers.
- **Healer:** Silkbind Deluge or Silkbind Wings. Stay behind frontline and track burst windows.
- **DPS:** Bellstrike Splendor/Umbra/Bolt, Silkbind Jade, or Bamboocut pathways. Focus enemy healers and backline.

## Jungle timer rhythm
- Camps spawn every **5:00** (300 seconds).
- Start the floating **Jungle timer** when the match begins.
- A cue plays **10 seconds before** spawn so squads can reposition early.`,
    },
  ];
}

export function createDefaultSnapshot(): BoardSnapshot {
  const teams: Team[] = [
    { id: 'team-1', name: 'Team 1 · Vanguard', color: '#5fa8ff' },
    { id: 'team-2', name: 'Team 2 · Flank', color: '#ffcf70' },
  ];

  return {
    teams,
    players: [
      {
        id: 'p-1',
        name: 'LinXiao',
        role: 'Tank',
        teamId: 'team-1',
        weapon1: 'Stormbreaker Spear',
        weapon2: 'Thundercry Blade',
        notes: 'Frontline shotcaller',
      },
      {
        id: 'p-2',
        name: 'SuWan',
        role: 'Healer',
        teamId: 'team-1',
        weapon1: 'Panacea Fan',
        weapon2: 'Soulshade Umbrella',
        notes: 'Main group sustain',
      },
      {
        id: 'p-3',
        name: 'ChenYu',
        role: 'DPS',
        teamId: 'team-1',
        weapon1: 'Nameless Sword',
        weapon2: 'Nameless Spear',
        notes: 'Mid burst',
      },
      {
        id: 'p-4',
        name: 'ShenMo',
        role: 'DPS',
        teamId: 'team-2',
        weapon1: 'Infernal Twinblades',
        weapon2: 'Mortal Rope Dart',
        notes: 'Backline diver',
      },
      {
        id: 'p-5',
        name: 'GuQing',
        role: 'DPS',
        teamId: 'team-2',
        weapon1: 'Strategic Sword',
        weapon2: 'Heavenquaker Spear',
        notes: 'North boss control',
      },
      {
        id: 'p-6',
        name: 'BaiHe',
        role: 'Healer',
        teamId: 'team-2',
        weapon1: 'Soulshade Umbrella',
        weapon2: 'Museflow Waist Drum',
        notes: 'Flank sustain',
      },
    ],
    placements: [
      { id: 'pl-t1', kind: 'team', refId: 'team-1', label: 'Team 1 · Vanguard', x: 0.285, y: 0.5, shape: 'triangle' },
      { id: 'pl-t2', kind: 'team', refId: 'team-2', label: 'Team 2 · Flank', x: 0.305, y: 0.275, shape: 'round' },
    ],
    markers: [
      { id: 'mk-1', type: 'attack', x: 0.422, y: 0.19 },
      { id: 'mk-2', type: 'note', x: 0.5, y: 0.74, text: 'Contest Mid Tower → rotate North Boss at 5m', collapsed: false },
    ],
    strokes: [],
    objectives: {
      bosses: true,
      outposts: false,
      towers: true,
      jungleMobs: true,
      trees: true,
      geese: true,
      blueTree: { x: 0.165, y: 0.498 },
      blueGoose: { x: 0.205, y: 0.498 },
      redGoose: { x: 0.795, y: 0.498 },
      redTree: { x: 0.835, y: 0.498 },
    },
    mapPreset: 'war-council',
    sidesSwapped: false,
    customMapDataUrl: null,
    gvgPhase: 0,
    customPathways: [],
    customWeapons: [],
    guides: createDefaultGuides(),
  };
}

export function normalizeBoardState(raw: Partial<BoardState> | null | undefined, fallback: BoardState): BoardState {
  if (!raw || typeof raw !== 'object') return fallback;
  const preset: MapPreset =
    raw.mapPreset === 'war-council' || raw.mapPreset === 'arena-classic' || raw.mapPreset === 'arena-dark'
      ? raw.mapPreset
      : 'war-council';
  return {
    ...fallback,
    ...raw,
    mapPreset: preset,
    sidesSwapped: Boolean(raw.sidesSwapped),
    customPathways: Array.isArray(raw.customPathways) ? raw.customPathways : [],
    customWeapons: Array.isArray(raw.customWeapons) ? raw.customWeapons : [],
    guides: Array.isArray(raw.guides) ? raw.guides : createDefaultGuides(),
    objectives: {
      ...fallback.objectives,
      ...(raw.objectives ?? {}),
      outposts: raw.objectives?.outposts ?? false,
    },
  };
}

export function createDefaultBoardState(clientId: string): BoardState {
  return {
    ...createDefaultSnapshot(),
    strategySlots: [],
    updatedAt: new Date().toISOString(),
    updatedBy: clientId,
  };
}
