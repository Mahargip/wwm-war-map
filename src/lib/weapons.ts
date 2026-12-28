export interface WeaponInfo {
  name: string;
  pathway: string;
  color: string;
  short: string;
}

export const PATHWAYS: Record<string, { color: string; short: string }> = {
  'Bellstrike – Splendor': { color: '#f0b85a', short: 'BS-S' },
  'Bellstrike – Umbra': { color: '#d98a4a', short: 'BS-U' },
  'Stonesplit – Might': { color: '#7ea6e0', short: 'SS-M' },
  'Silkbind – Jade': { color: '#58c4a6', short: 'SB-J' },
  'Silkbind – Deluge': { color: '#6fd38a', short: 'SB-D' },
  'Bamboocut – Wind': { color: '#c48de8', short: 'BC-W' },
};

export const WEAPONS: WeaponInfo[] = [
  // Bellstrike – Splendor
  { name: 'Nameless Sword', pathway: 'Bellstrike – Splendor', ...PATHWAYS['Bellstrike – Splendor'] },
  { name: 'Nameless Spear', pathway: 'Bellstrike – Splendor', ...PATHWAYS['Bellstrike – Splendor'] },
  { name: 'Trialedge Spear', pathway: 'Bellstrike – Splendor', ...PATHWAYS['Bellstrike – Splendor'] },
  { name: 'Peakwane Spear', pathway: 'Bellstrike – Splendor', ...PATHWAYS['Bellstrike – Splendor'] },
  // Bellstrike – Umbra
  { name: 'Strategic Sword', pathway: 'Bellstrike – Umbra', ...PATHWAYS['Bellstrike – Umbra'] },
  { name: 'Heavenquaker Spear', pathway: 'Bellstrike – Umbra', ...PATHWAYS['Bellstrike – Umbra'] },
  { name: 'Heavenwill Gauntlets', pathway: 'Bellstrike – Umbra', ...PATHWAYS['Bellstrike – Umbra'] },
  { name: 'Skygrasp Rope Dart', pathway: 'Bellstrike – Umbra', ...PATHWAYS['Bellstrike – Umbra'] },
  // Bamboocut – Wind
  { name: 'Infernal Twinblades', pathway: 'Bamboocut – Wind', ...PATHWAYS['Bamboocut – Wind'] },
  { name: 'Riven Twinblades', pathway: 'Bamboocut – Wind', ...PATHWAYS['Bamboocut – Wind'] },
  { name: 'Mortal Rope Dart', pathway: 'Bamboocut – Wind', ...PATHWAYS['Bamboocut – Wind'] },
  { name: 'Unfettered Rope Dart', pathway: 'Bamboocut – Wind', ...PATHWAYS['Bamboocut – Wind'] },
  { name: 'Skystrike Gauntlets', pathway: 'Bamboocut – Wind', ...PATHWAYS['Bamboocut – Wind'] },
  // Silkbind – Jade
  { name: 'Vernal Umbrella', pathway: 'Silkbind – Jade', ...PATHWAYS['Silkbind – Jade'] },
  { name: 'Inkwell Fan', pathway: 'Silkbind – Jade', ...PATHWAYS['Silkbind – Jade'] },
  { name: 'Everspring Umbrella', pathway: 'Silkbind – Jade', ...PATHWAYS['Silkbind – Jade'] },
  { name: 'Willowbend Fan', pathway: 'Silkbind – Jade', ...PATHWAYS['Silkbind – Jade'] },
  // Silkbind – Deluge
  { name: 'Panacea Fan', pathway: 'Silkbind – Deluge', ...PATHWAYS['Silkbind – Deluge'] },
  { name: 'Soulshade Umbrella', pathway: 'Silkbind – Deluge', ...PATHWAYS['Silkbind – Deluge'] },
  { name: 'Museflow Waist Drum', pathway: 'Silkbind – Deluge', ...PATHWAYS['Silkbind – Deluge'] },
  // Stonesplit – Might
  { name: 'Stormbreaker Spear', pathway: 'Stonesplit – Might', ...PATHWAYS['Stonesplit – Might'] },
  { name: 'Thundercry Blade', pathway: 'Stonesplit – Might', ...PATHWAYS['Stonesplit – Might'] },
  { name: 'Snowparting Blade', pathway: 'Stonesplit – Might', ...PATHWAYS['Stonesplit – Might'] },
  { name: 'Phalanxbane Blade', pathway: 'Stonesplit – Might', ...PATHWAYS['Stonesplit – Might'] },
];

export const WEAPON_MAP = new Map<string, WeaponInfo>(WEAPONS.map((w) => [w.name.toLowerCase(), w]));

export function getWeaponInfo(name: string): WeaponInfo | undefined {
  if (!name) return undefined;
  return WEAPON_MAP.get(name.trim().toLowerCase());
}

export function getPlayerPathway(weapon1: string, weapon2: string): { label: string; color: string } | null {
  const w1 = getWeaponInfo(weapon1);
  const w2 = getWeaponInfo(weapon2);
  if (w1 && w2) {
    if (w1.pathway === w2.pathway) {
      return { label: w1.pathway, color: w1.color };
    }
    return { label: `${w1.short} / ${w2.short}`, color: w1.color };
  }
  const single = w1 || w2;
  if (single) {
    return { label: single.pathway, color: single.color };
  }
  return null;
}
