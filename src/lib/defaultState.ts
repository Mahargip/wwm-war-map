import type { BoardSnapshot, BoardState, GuidePost, LabelStyle, MapPreset, MarkerMeta, PlacedUnit, Point, Role, Team } from '../types/board';

export const DEFAULT_LABEL_STYLE: LabelStyle = {
  fontSize: 11,
  color: '#eef0f6',
  bgColor: '#111114',
  bgOpacity: 88,
  textOpacity: 100,
  bold: true,
};

export const DEFAULT_NOTE_STYLE = {
  title: 'NOTE',
  width: 210,
  height: 86,
  fontSize: 12,
  textColor: '#eef0f6',
  bgColor: '#191610',
  borderColor: '#d9a441',
  bgOpacity: 92,
  textAlign: 'left' as const,
  bold: false,
};

export const NOTE_THEME_PRESETS: Array<{
  id: string;
  label: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  bgOpacity: number;
}> = [
  { id: 'gold', label: 'Gold', bgColor: '#191610', borderColor: '#d9a441', textColor: '#eef0f6', bgOpacity: 92 },
  { id: 'blue', label: 'Blue', bgColor: '#121926', borderColor: '#6ca6ea', textColor: '#eaf2ff', bgOpacity: 92 },
  { id: 'red', label: 'Red', bgColor: '#241316', borderColor: '#e5566f', textColor: '#ffeef0', bgOpacity: 92 },
  { id: 'green', label: 'Green', bgColor: '#12211b', borderColor: '#5fc39c', textColor: '#ebfbf4', bgOpacity: 92 },
  { id: 'clear', label: 'Clear', bgColor: '#131217', borderColor: '#d9a441', textColor: '#ffffff', bgOpacity: 0 },
];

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
  { id: 'b-top', side: 'blue', label: 'Top Bulwark', x: 0.388, y: 0.315 },
  { id: 'b-mid', side: 'blue', label: 'Mid Bulwark', x: 0.388, y: 0.498 },
  { id: 'b-bot', side: 'blue', label: 'Bot Bulwark', x: 0.388, y: 0.682 },
  { id: 'r-top', side: 'red', label: 'Top Bulwark', x: 0.606, y: 0.315 },
  { id: 'r-mid', side: 'red', label: 'Mid Bulwark', x: 0.606, y: 0.498 },
  { id: 'r-bot', side: 'red', label: 'Bot Bulwark', x: 0.606, y: 0.682 },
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
      showLabels: false,
      blueTree: { x: 0.165, y: 0.498 },
      blueGoose: { x: 0.205, y: 0.498 },
      redGoose: { x: 0.795, y: 0.498 },
      redTree: { x: 0.835, y: 0.498 },
    },
    mapPreset: 'war-council',
    sidesSwapped: false,
    customMapDataUrl: null,
    gvgPhase: 0,
    labelStyle: { ...DEFAULT_LABEL_STYLE },
    customPathways: [],
    customWeapons: [],
    guides: createDefaultGuides(),
  };
}

const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_CUSTOM_MAP_CHARS = 450_000;

export function sanitizeCustomMapDataUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > MAX_CUSTOM_MAP_CHARS) return null;
  return SAFE_DATA_IMAGE_RE.test(trimmed) ? trimmed : null;
}

function capStr(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? value.slice(0, maxLen) : '';
}

function clampCoord(value: unknown, fallback = 0.5): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(0, Math.min(1, n));
}

function sanitizePoint(raw: unknown, fallback: Point): Point {
  if (!raw || typeof raw !== 'object') return fallback;
  const p = raw as Partial<Point>;
  return { x: clampCoord(p.x, fallback.x), y: clampCoord(p.y, fallback.y) };
}

export function normalizeBoardState(raw: Partial<BoardState> | null | undefined, fallback: BoardState): BoardState {
  if (!raw || typeof raw !== 'object') return fallback;
  const preset: MapPreset =
    raw.mapPreset === 'war-council' || raw.mapPreset === 'arena-classic' || raw.mapPreset === 'arena-dark'
      ? raw.mapPreset
      : 'war-council';

  const players = Array.isArray(raw.players)
    ? raw.players
        .slice(0, 200)
        .filter((p) => p && typeof p === 'object')
        .map((p) => ({
          id: capStr(p.id, 64) || `p-${crypto.randomUUID().slice(0, 8)}`,
          name: capStr(p.name, 80),
          role: p.role === 'Tank' || p.role === 'Healer' || p.role === 'DPS' ? p.role : 'DPS',
          teamId: typeof p.teamId === 'string' ? p.teamId.slice(0, 64) : null,
          weapon1: capStr(p.weapon1, 80),
          weapon2: capStr(p.weapon2, 80),
          notes: capStr(p.notes, 200),
        }))
    : fallback.players;

  const teams = Array.isArray(raw.teams)
    ? raw.teams
        .slice(0, 30)
        .filter((t) => t && typeof t === 'object')
        .map((t) => ({
          id: capStr(t.id, 64) || `team-${crypto.randomUUID().slice(0, 8)}`,
          name: capStr(t.name, 80) || 'Team',
          color: typeof t.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(t.color) ? t.color : '#5fa8ff',
        }))
    : fallback.teams;

  const placements = Array.isArray(raw.placements)
    ? raw.placements
        .slice(0, 250)
        .filter((pl) => pl && typeof pl === 'object')
        .map((pl) => ({
          ...pl,
          id: capStr(pl.id, 64) || `pl-${crypto.randomUUID().slice(0, 8)}`,
          kind: (
            pl.kind === 'player' || pl.kind === 'team' || pl.kind === 'enemy_group'
              ? pl.kind
              : 'player'
          ) as 'player' | 'team' | 'enemy_group',
          refId: capStr(pl.refId, 64),
          label: capStr(pl.label, 80),
          x: clampCoord(pl.x),
          y: clampCoord(pl.y),
        }))
    : fallback.placements;

  const HEX6_RE = /^#[0-9a-fA-F]{6}$/;
  const markers = Array.isArray(raw.markers)
    ? raw.markers
        .slice(0, 300)
        .filter((m) => m && typeof m === 'object')
        .map((m) => ({
          id: capStr(m.id, 64) || `mk-${crypto.randomUUID().slice(0, 8)}`,
          type: MARKER_MAP.has(m.type) ? m.type : 'attack',
          x: clampCoord(m.x),
          y: clampCoord(m.y),
          ...(typeof m.text === 'string' ? { text: m.text.slice(0, 500) } : {}),
          ...(typeof m.collapsed === 'boolean' ? { collapsed: m.collapsed } : {}),
          ...(typeof m.title === 'string' ? { title: capStr(m.title, 60) } : {}),
          ...(typeof m.width === 'number' && Number.isFinite(m.width)
            ? { width: Math.round(Math.max(110, Math.min(480, m.width))) }
            : {}),
          ...(typeof m.height === 'number' && Number.isFinite(m.height)
            ? { height: Math.round(Math.max(56, Math.min(380, m.height))) }
            : {}),
          ...(typeof m.fontSize === 'number' && Number.isFinite(m.fontSize)
            ? { fontSize: Math.round(Math.max(9, Math.min(24, m.fontSize))) }
            : {}),
          ...(typeof m.textColor === 'string' && HEX6_RE.test(m.textColor)
            ? { textColor: m.textColor }
            : {}),
          ...(typeof m.bgColor === 'string' && HEX6_RE.test(m.bgColor)
            ? { bgColor: m.bgColor }
            : {}),
          ...(typeof m.borderColor === 'string' && HEX6_RE.test(m.borderColor)
            ? { borderColor: m.borderColor }
            : {}),
          ...(typeof m.bgOpacity === 'number' && Number.isFinite(m.bgOpacity)
            ? { bgOpacity: Math.round(Math.max(0, Math.min(100, m.bgOpacity))) }
            : {}),
          ...(m.textAlign === 'left' || m.textAlign === 'center' || m.textAlign === 'right'
            ? { textAlign: m.textAlign }
            : {}),
          ...(typeof m.bold === 'boolean' ? { bold: m.bold } : {}),
        }))
    : fallback.markers;

  const strokes = Array.isArray(raw.strokes)
    ? raw.strokes
        .slice(0, 500)
        .filter((s) => s && typeof s === 'object' && Array.isArray(s.points))
        .map((s) => ({
          id: capStr(s.id, 64) || `st-${crypto.randomUUID().slice(0, 8)}`,
          kind: (s.kind === 'arrow' ? 'arrow' : 'freehand') as 'arrow' | 'freehand',
          color: typeof s.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(s.color) ? s.color : '#ffcf70',
          width: typeof s.width === 'number' && Number.isFinite(s.width) ? Math.max(1, Math.min(20, s.width)) : 3,
          points: s.points.slice(0, 500).map((pt) => sanitizePoint(pt, { x: 0.5, y: 0.5 })),
        }))
    : fallback.strokes;

  const customPathways = Array.isArray(raw.customPathways)
    ? raw.customPathways
        .slice(0, 50)
        .filter((cp) => cp && typeof cp === 'object')
        .map((cp) => ({
          id: capStr(cp.id, 64) || `pw-${crypto.randomUUID().slice(0, 8)}`,
          name: capStr(cp.name, 80),
          weapon1: capStr(cp.weapon1, 80),
          weapon2: capStr(cp.weapon2, 80),
          color: typeof cp.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(cp.color) ? cp.color : '#d9a441',
        }))
        .filter((cp) => cp.name && cp.weapon1 && cp.weapon2)
    : [];

  const customWeapons = Array.isArray(raw.customWeapons)
    ? raw.customWeapons
        .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
        .slice(0, 50)
        .map((w) => w.trim().slice(0, 80))
    : [];

  const validCats = new Set(['Newbie Guide', 'GvG Rules', 'Build & Roles', 'Announcements', 'Other']);
  const guides = Array.isArray(raw.guides)
    ? raw.guides
        .slice(0, 50)
        .filter((g) => g && typeof g === 'object')
        .map((g) => ({
          id: capStr(g.id, 64) || `guide-${crypto.randomUUID().slice(0, 8)}`,
          title: capStr(g.title, 120) || 'Untitled Guide',
          category: validCats.has(g.category) ? g.category : 'Other',
          pinned: Boolean(g.pinned),
          author: capStr(g.author, 60) || 'Guild Member',
          content: capStr(g.content, 20_000),
          updatedAt: typeof g.updatedAt === 'string' ? g.updatedAt : new Date().toISOString(),
        }))
    : createDefaultGuides();

  const strategySlots = Array.isArray(raw.strategySlots) ? raw.strategySlots.slice(0, 5) : [];

  const validAreas = new Set(['War Map', 'Roster Sheet', 'Guide', 'Board']);
  const activityLog = Array.isArray(raw.activityLog)
    ? raw.activityLog
        .slice(0, 40)
        .filter((a) => a && typeof a === 'object')
        .map((a, idx) => ({
          id: capStr(a.id, 64) || `act-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: typeof a.timestamp === 'string' ? a.timestamp : new Date().toISOString(),
          user: capStr(a.user, 40) || 'Guest',
          area: (validAreas.has(a.area) ? a.area : 'Board') as 'War Map' | 'Roster Sheet' | 'Guide' | 'Board',
          action: capStr(a.action, 140) || 'Updated board',
          ...(typeof a.groupKey === 'string' && a.groupKey ? { groupKey: capStr(a.groupKey, 64) } : {}),
          ...(idx < 20 && a.snapshot && typeof a.snapshot === 'object' ? { snapshot: a.snapshot } : {}),
        }))
    : [];

  const rawObj = raw.objectives ?? fallback.objectives;
  const gvgPhase =
    raw.gvgPhase === 0 || raw.gvgPhase === 5 || raw.gvgPhase === 10 || raw.gvgPhase === 15 || raw.gvgPhase === 20 || raw.gvgPhase === 25
      ? raw.gvgPhase
      : 0;

  const rawLs = raw.labelStyle as Partial<LabelStyle> | undefined;
  const labelStyle: LabelStyle = {
    fontSize:
      typeof rawLs?.fontSize === 'number' && Number.isFinite(rawLs.fontSize)
        ? Math.max(8, Math.min(22, Math.round(rawLs.fontSize)))
        : DEFAULT_LABEL_STYLE.fontSize,
    color:
      typeof rawLs?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawLs.color)
        ? rawLs.color
        : DEFAULT_LABEL_STYLE.color,
    bgColor:
      typeof rawLs?.bgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawLs.bgColor)
        ? rawLs.bgColor
        : DEFAULT_LABEL_STYLE.bgColor,
    bgOpacity:
      typeof rawLs?.bgOpacity === 'number' && Number.isFinite(rawLs.bgOpacity)
        ? Math.max(0, Math.min(100, Math.round(rawLs.bgOpacity)))
        : DEFAULT_LABEL_STYLE.bgOpacity,
    textOpacity:
      typeof rawLs?.textOpacity === 'number' && Number.isFinite(rawLs.textOpacity)
        ? Math.max(20, Math.min(100, Math.round(rawLs.textOpacity)))
        : DEFAULT_LABEL_STYLE.textOpacity,
    bold: typeof rawLs?.bold === 'boolean' ? rawLs.bold : DEFAULT_LABEL_STYLE.bold,
  };

  return {
    players,
    teams,
    placements,
    markers,
    strokes,
    mapPreset: preset,
    sidesSwapped: Boolean(raw.sidesSwapped),
    customMapDataUrl: sanitizeCustomMapDataUrl(raw.customMapDataUrl),
    gvgPhase,
    labelStyle,
    customPathways,
    customWeapons,
    guides,
    strategySlots,
    activityLog,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : fallback.updatedAt,
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy.slice(0, 64) : fallback.updatedBy,
    objectives: {
      bosses: rawObj.bosses ?? true,
      outposts: rawObj.outposts ?? false,
      towers: rawObj.towers ?? true,
      jungleMobs: rawObj.jungleMobs ?? true,
      trees: rawObj.trees ?? true,
      geese: rawObj.geese ?? true,
      showLabels: Boolean(rawObj.showLabels),
      blueTree: sanitizePoint(rawObj.blueTree, fallback.objectives.blueTree),
      redTree: sanitizePoint(rawObj.redTree, fallback.objectives.redTree),
      blueGoose: sanitizePoint(rawObj.blueGoose, fallback.objectives.blueGoose),
      redGoose: sanitizePoint(rawObj.redGoose, fallback.objectives.redGoose),
    },
  };
}

export function createDefaultBoardState(clientId: string): BoardState {
  return {
    ...createDefaultSnapshot(),
    strategySlots: [],
    activityLog: [],
    updatedAt: new Date().toISOString(),
    updatedBy: clientId,
  };
}
