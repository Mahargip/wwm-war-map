export type Role = 'DPS' | 'Tank' | 'Healer';

export type FormationShape = 'triangle' | 'round' | 'clumped' | 'compact';

export type MarkerType =
  | 'attack'
  | 'defend'
  | 'hold'
  | 'danger'
  | 'yes'
  | 'no'
  | 'enemy_dps'
  | 'enemy_healer'
  | 'tank'
  | 'dps'
  | 'healer'
  | 'enemy_group'
  | 'note';

export type ToolMode = 'select' | 'freehand' | 'arrow' | 'marker';

export type GvgPhase = 0 | 5 | 10 | 15 | 20 | 25;

export type MapPreset = 'war-council' | 'arena-dark' | 'arena-classic';

export interface Point {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface Player {
  id: string;
  name: string;
  role: Role;
  teamId: string | null;
  weapon1: string;
  weapon2: string;
  notes: string;
}

export interface Team {
  id: string;
  name: string;
  color: string;
}

export interface EnemyMember {
  id: string;
  role: 'dps' | 'healer';
}

export interface PlacedUnit {
  id: string;
  kind: 'player' | 'team' | 'enemy_group';
  refId: string; // player.id, team.id, or preset enemy key
  label: string;
  x: number;
  y: number;
  shape?: FormationShape;
  enemyMembers?: EnemyMember[];
}

export interface TacticalMarker {
  id: string;
  type: MarkerType;
  x: number;
  y: number;
  text?: string;
  collapsed?: boolean;
  title?: string;
  width?: number;
  height?: number;
  fontSize?: number;
  textColor?: string;
  bgColor?: string;
  borderColor?: string;
  bgOpacity?: number;
  textAlign?: 'left' | 'center' | 'right';
  bold?: boolean;
}

export interface DrawingStroke {
  id: string;
  kind: 'freehand' | 'arrow';
  color: string;
  width: number;
  points: Point[];
}

export interface ObjectiveLayers {
  bosses: boolean;
  outposts: boolean;
  towers: boolean;
  jungleMobs: boolean;
  trees: boolean;
  geese: boolean;
  showLabels: boolean;
  blueTree: Point;
  redTree: Point;
  blueGoose: Point;
  redGoose: Point;
}

export interface LabelStyle {
  fontSize: number;
  color: string;
  bgColor: string;
  bgOpacity: number;
  textOpacity: number;
  bold: boolean;
}

export interface CustomPathway {
  id: string;
  name: string;
  weapon1: string;
  weapon2: string;
  color: string;
}

export type GuideCategory = 'Newbie Guide' | 'GvG Rules' | 'Build & Roles' | 'Announcements' | 'Other';

export interface GuidePost {
  id: string;
  title: string;
  category: GuideCategory;
  pinned: boolean;
  author: string;
  content: string;
  updatedAt: string;
}

export interface BoardSnapshot {
  players: Player[];
  teams: Team[];
  placements: PlacedUnit[];
  markers: TacticalMarker[];
  strokes: DrawingStroke[];
  objectives: ObjectiveLayers;
  mapPreset: MapPreset;
  sidesSwapped: boolean;
  customMapDataUrl: string | null;
  gvgPhase: GvgPhase;
  labelStyle: LabelStyle;
  customPathways: CustomPathway[];
  customWeapons: string[];
  guides: GuidePost[];
}

export interface StrategySlot {
  slot: number; // 1..5
  name: string;
  updatedAt: string;
  snapshot: BoardSnapshot;
}

export interface OnlinePeer {
  clientId: string;
  name: string;
  joinedAt: string;
}

export interface RemoteCursor {
  clientId: string;
  name: string;
  x: number; // normalized 0..1 map coords
  y: number; // normalized 0..1 map coords
  color: string;
  updatedAt: number; // epoch ms
}

export type ActivityArea = 'War Map' | 'Roster Sheet' | 'Guide' | 'Board';

export interface ActivityEntry {
  id: string;
  timestamp: string;
  user: string;
  area: ActivityArea;
  action: string;
  groupKey?: string;
  snapshot?: Omit<BoardSnapshot, 'customMapDataUrl'>;
}

export interface BoardState extends BoardSnapshot {
  strategySlots: StrategySlot[];
  activityLog: ActivityEntry[];
  updatedAt: string;
  updatedBy: string;
}

export type SyncStatus = 'local' | 'connecting' | 'cloud-connected' | 'syncing' | 'error';

export interface CloudConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface SelectionState {
  kind: 'placement' | 'marker' | 'stroke';
  id: string;
}

export interface MarkerMeta {
  type: MarkerType;
  label: string;
  shortLabel: string;
  group: 'command' | 'enemy' | 'role' | 'note';
  color: string;
  bg: string;
}
