import type { CustomPathway } from '../types/board';

export interface PathwayDef {
  id?: string;
  name: string;
  weapon1: string;
  weapon2: string;
  color: string;
  isCustom?: boolean;
}

export const HYBRID_COLOR = '#9a9ca2';

export const BUILTIN_PATHWAYS: PathwayDef[] = [
  { name: 'Bamboocut Draught', weapon1: 'Skystrike Gauntlets', weapon2: 'Riven Twinblades', color: '#a573d8' },
  { name: 'Bamboocut Dust', weapon1: 'Everspring Umbrella', weapon2: 'Unfettered Rope Dart', color: '#b17ce0' },
  { name: 'Bamboocut Kite', weapon1: 'Heavenwill Gauntlet', weapon2: 'Skygrasp Rope Dart', color: '#d49ef0' },
  { name: 'Bamboocut Wind', weapon1: 'Mortal Rope Dart', weapon2: 'Infernal Twinblades', color: '#c48de8' },
  { name: 'Bellstrike Bolt', weapon1: 'Trialedge Spear', weapon2: 'Peakwane Spear', color: '#f0a44b' },
  { name: 'Bellstrike Splendor', weapon1: 'Nameless Sword', weapon2: 'Nameless Spear', color: '#e8b85a' },
  { name: 'Bellstrike Umbra', weapon1: 'Strategic Sword', weapon2: 'Heavenquaker Spear', color: '#d98a4a' },
  { name: 'Silkbind Deluge', weapon1: 'Panacea Fan', weapon2: 'Soulshade Umbrella', color: '#5fc39c' },
  { name: 'Silkbind Jade', weapon1: 'Inkwell Fan', weapon2: 'Vernal Umbrella', color: '#58c4a6' },
  { name: 'Silkbind Wings', weapon1: 'Willowbend Fan', weapon2: 'Museflow Waist Drum', color: '#7cd6b8' },
  { name: 'Stonesplit Might', weapon1: 'Thundercry Blade', weapon2: 'Stormbreaker Spear', color: '#82b8f5' },
  { name: 'Stonesplit Strength', weapon1: 'Phalanxbane Blade', weapon2: 'Snowparting Blade', color: '#6ca6ea' },
];

export const PATHWAY_COLORS = [
  '#e8b85a',
  '#d98a4a',
  '#6ca6ea',
  '#58c4a6',
  '#5fc39c',
  '#c48de8',
  '#e5566f',
  '#82b8f5',
];

export function getAllPathways(customPathways: CustomPathway[] = []): PathwayDef[] {
  const custom: PathwayDef[] = customPathways.map((cp) => ({
    id: cp.id,
    name: cp.name,
    weapon1: cp.weapon1,
    weapon2: cp.weapon2,
    color: cp.color || '#d9a441',
    isCustom: true,
  }));
  return [...BUILTIN_PATHWAYS, ...custom].sort((a, b) => a.name.localeCompare(b.name));
}

export function getAllWeaponNames(customPathways: CustomPathway[] = [], customWeapons: string[] = []): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  const add = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    list.push(clean);
  };
  for (const pw of BUILTIN_PATHWAYS) {
    add(pw.weapon1);
    add(pw.weapon2);
  }
  for (const cp of customPathways) {
    add(cp.weapon1);
    add(cp.weapon2);
  }
  for (const cw of customWeapons) {
    add(cw);
  }
  return list.sort((a, b) => a.localeCompare(b));
}

export function findPathwayByName(name: string, customPathways: CustomPathway[] = []): PathwayDef | undefined {
  const key = name.trim().toLowerCase();
  if (!key) return undefined;
  return getAllPathways(customPathways).find((p) => p.name.toLowerCase() === key);
}

export function getPlayerPathway(
  weapon1: string,
  weapon2: string,
  customPathways: CustomPathway[] = [],
): { label: string; color: string; isHybrid: boolean } | null {
  const w1 = weapon1.trim().toLowerCase();
  const w2 = weapon2.trim().toLowerCase();
  if (!w1 && !w2) return null;

  const all = getAllPathways(customPathways);

  if (w1 && w2) {
    const exact = all.find((p) => {
      const a = p.weapon1.trim().toLowerCase();
      const b = p.weapon2.trim().toLowerCase();
      return (w1 === a && w2 === b) || (w1 === b && w2 === a);
    });
    if (exact) {
      return { label: exact.name, color: exact.color, isHybrid: false };
    }
    return { label: 'Hybrid', color: HYBRID_COLOR, isHybrid: true };
  }

  const single = w1 || w2;
  const partial = all.find(
    (p) => p.weapon1.trim().toLowerCase() === single || p.weapon2.trim().toLowerCase() === single,
  );
  if (partial) {
    return { label: partial.name, color: partial.color, isHybrid: false };
  }
  return { label: 'Hybrid', color: HYBRID_COLOR, isHybrid: true };
}
