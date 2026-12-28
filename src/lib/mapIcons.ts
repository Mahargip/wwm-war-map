import type { MarkerType } from '../types/board';

export type MapIconKey =
  | 'boss'
  | 'outpost'
  | 'tower_blue'
  | 'tower_red'
  | 'jungle_mob'
  | 'tree_blue'
  | 'tree_red'
  | 'goose_blue'
  | 'goose_red';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Original vector SVG objective icons matching the wuxia War Council tactical style
export const MAP_ICON_SVGS: Record<MapIconKey, string> = {
  // Golden horned Chinese dragon/beast crest
  boss: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="gBoss" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffe175"/>
        <stop offset="60%" stop-color="#e8b838"/>
        <stop offset="100%" stop-color="#b98316"/>
      </linearGradient>
    </defs>
    <g stroke="#2a1a05" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <!-- Swept dragon horns -->
      <path d="M22 20 C16 11, 10 8, 6 10 C10 14, 13 18, 15 24 Z" fill="url(#gBoss)"/>
      <path d="M42 20 C48 11, 54 8, 58 10 C54 14, 51 18, 49 24 Z" fill="url(#gBoss)"/>
      <!-- Side mane spikes -->
      <path d="M16 25 L5 23 L13 31 L4 35 L15 39 L8 45 L20 44 Z" fill="url(#gBoss)"/>
      <path d="M48 25 L59 23 L51 31 L60 35 L49 39 L56 45 L44 44 Z" fill="url(#gBoss)"/>
      <!-- Main face shield -->
      <path d="M32 10 L42 18 L48 28 L46 41 L38 50 L32 56 L26 50 L18 41 L16 28 L22 18 Z" fill="url(#gBoss)"/>
      <!-- Brow ridges & eyes -->
      <path d="M20 27 L30 31 L26 35 L20 33 Z" fill="#2a1a05" stroke="none"/>
      <path d="M44 27 L34 31 L38 35 L44 33 Z" fill="#2a1a05" stroke="none"/>
      <circle cx="25.5" cy="31.5" r="1.8" fill="#fff4b8" stroke="none"/>
      <circle cx="38.5" cy="31.5" r="1.8" fill="#fff4b8" stroke="none"/>
      <!-- Snout & nostrils -->
      <path d="M27 39 L32 36 L37 39 L35 44 L32 42 L29 44 Z" fill="#3a2306" stroke="none"/>
      <!-- Forehead flame crest -->
      <path d="M32 15 L36 22 L32 25 L28 22 Z" fill="#fff2a6" stroke="#2a1a05" stroke-width="1.4"/>
      <!-- Jaw / fangs -->
      <path d="M24 46 L27 51 L30 47 L32 52 L34 47 L37 51 L40 46" fill="none" stroke="#2a1a05" stroke-width="2.2"/>
    </g>
  </svg>`,

  // Octagonal slate-and-gold outpost crest
  outpost: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <polygon points="20,6 44,6 58,20 58,44 44,58 20,58 6,44 6,20" fill="#1e2430" stroke="#e2e8f0" stroke-width="3"/>
    <polygon points="22,11 42,11 53,22 53,42 42,53 22,53 11,42 11,22" fill="none" stroke="#d9b45a" stroke-width="1.8"/>
    <path d="M20 42 L20 26 L26 22 L32 16 L38 22 L44 26 L44 42 Z" fill="#374151" stroke="#f3e5ab" stroke-width="2" stroke-linejoin="round"/>
    <path d="M16 26 Q32 20 48 26" fill="none" stroke="#ffcf70" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="28" y="31" width="8" height="11" rx="2" fill="#111827" stroke="#f3e5ab" stroke-width="1.4"/>
  </svg>`,

  // Tiered Chinese pagoda watchtower (Blue)
  tower_blue: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <g stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
      <!-- Outer white silhouette glow -->
      <path d="M15 56 L19 37 L13 35 L20 29 L17 20 L12 17 L18 11 L25 11 L26 15 L38 15 L39 11 L46 11 L52 17 L47 20 L44 29 L51 35 L45 37 L49 56 Z" fill="#ffffff"/>
    </g>
    <g stroke="#113462" stroke-width="1.8" stroke-linejoin="round">
      <!-- Base trapezoid -->
      <path d="M17 55 L21 37 L43 37 L47 55 Z" fill="#2d76d2"/>
      <!-- Mid eave -->
      <path d="M14 35 L21 30 L43 30 L50 35 L44 37 L20 37 Z" fill="#3b8bf0"/>
      <!-- Upper shaft -->
      <path d="M22 30 L21 20 L43 20 L42 30 Z" fill="#2567ba"/>
      <!-- Top crenellated crown -->
      <path d="M14 16 L19 11 L25 11 L26 15 L38 15 L39 11 L45 11 L50 16 L44 21 L20 21 Z" fill="#4696f7"/>
      <!-- Gate arch -->
      <path d="M27 55 L27 45 Q32 41 37 45 L37 55 Z" fill="#173d70"/>
      <!-- Highlight windows -->
      <rect x="29" y="23" width="6" height="5" rx="1" fill="#cfe6ff" stroke="none"/>
    </g>
  </svg>`,

  // Tiered Chinese pagoda watchtower (Red)
  tower_red: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <g stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
      <path d="M15 56 L19 37 L13 35 L20 29 L17 20 L12 17 L18 11 L25 11 L26 15 L38 15 L39 11 L46 11 L52 17 L47 20 L44 29 L51 35 L45 37 L49 56 Z" fill="#ffffff"/>
    </g>
    <g stroke="#641616" stroke-width="1.8" stroke-linejoin="round">
      <path d="M17 55 L21 37 L43 37 L47 55 Z" fill="#c93636"/>
      <path d="M14 35 L21 30 L43 30 L50 35 L44 37 L20 37 Z" fill="#e24a4a"/>
      <path d="M22 30 L21 20 L43 20 L42 30 Z" fill="#b32d2d"/>
      <path d="M14 16 L19 11 L25 11 L26 15 L38 15 L39 11 L45 11 L50 16 L44 21 L20 21 Z" fill="#ee5757"/>
      <path d="M27 55 L27 45 Q32 41 37 45 L37 55 Z" fill="#6f1919"/>
      <rect x="29" y="23" width="6" height="5" rx="1" fill="#ffd6d6" stroke="none"/>
    </g>
  </svg>`,

  // Golden martial bandit/warrior raising a curved saber/dao
  jungle_mob: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <g stroke="#1b1810" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <!-- Raised curved saber/dao -->
      <path d="M40 24 C45 12, 52 7, 59 6 C57 14, 51 22, 44 28 Z" fill="#e6cf65"/>
      <!-- Sword arm -->
      <path d="M35 30 L46 21 L49 25 L39 36 Z" fill="#d9b941"/>
      <!-- Head & headscarf/topknot -->
      <circle cx="29" cy="21" r="7" fill="#ebd26b"/>
      <path d="M22 19 Q29 12 36 19" fill="#1b1810" stroke="none"/>
      <path d="M23 19 L14 23 L17 26 L24 22 Z" fill="#1b1810" stroke="none"/>
      <!-- Torso & broad shoulders -->
      <path d="M18 30 C23 26, 35 26, 39 31 L37 45 L19 45 Z" fill="#d8b73e"/>
      <!-- Sash -->
      <path d="M19 37 L38 38 L37 43 L19 42 Z" fill="#1b1810" stroke="none"/>
      <!-- Left fist -->
      <path d="M18 30 L10 38 L14 42 L21 35 Z" fill="#ebd26b"/>
      <!-- Wide stance legs -->
      <path d="M20 45 L11 56 L19 56 L27 48 L36 56 L45 56 L36 44 Z" fill="#1b1810"/>
    </g>
  </svg>`,

  // Stylized wuxia spirit tree (Blue)
  tree_blue: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <g stroke="#ffffff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M28 56 L27 42 C18 42, 11 36, 13 28 C10 22, 16 14, 24 14 C27 8, 39 8, 43 15 C51 15, 55 24, 51 31 C52 38, 45 43, 37 42 L38 56 Z" fill="#ffffff"/>
    </g>
    <g stroke="#113462" stroke-width="2" stroke-linejoin="round">
      <!-- Trunk & roots -->
      <path d="M26 55 C28 49, 28 42, 26 36 L36 36 C34 42, 35 49, 39 55 L34 54 L31 50 L29 55 Z" fill="#1d569e"/>
      <!-- Cloud-layered canopy -->
      <path d="M15 34 C9 30, 10 21, 18 19 C17 12, 26 8, 33 11 C39 7, 48 11, 48 19 C55 21, 56 30, 49 35 C47 41, 39 43, 33 40 C26 43, 17 41, 15 34 Z" fill="#3280dc"/>
      <!-- Inner foliage highlights -->
      <path d="M20 26 C20 20, 26 17, 31 19 C33 15, 41 16, 42 22 C46 23, 47 28, 43 31" fill="none" stroke="#99cbff" stroke-width="2.2" stroke-linecap="round"/>
    </g>
  </svg>`,

  // Stylized wuxia spirit tree (Red)
  tree_red: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <g stroke="#ffffff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M28 56 L27 42 C18 42, 11 36, 13 28 C10 22, 16 14, 24 14 C27 8, 39 8, 43 15 C51 15, 55 24, 51 31 C52 38, 45 43, 37 42 L38 56 Z" fill="#ffffff"/>
    </g>
    <g stroke="#641616" stroke-width="2" stroke-linejoin="round">
      <path d="M26 55 C28 49, 28 42, 26 36 L36 36 C34 42, 35 49, 39 55 L34 54 L31 50 L29 55 Z" fill="#8f2121"/>
      <path d="M15 34 C9 30, 10 21, 18 19 C17 12, 26 8, 33 11 C39 7, 48 11, 48 19 C55 21, 56 30, 49 35 C47 41, 39 43, 33 40 C26 43, 17 41, 15 34 Z" fill="#ce3b3b"/>
      <path d="M20 26 C20 20, 26 17, 31 19 C33 15, 41 16, 42 22 C46 23, 47 28, 43 31" fill="none" stroke="#ffadad" stroke-width="2.2" stroke-linecap="round"/>
    </g>
  </svg>`,

  // Stylized standing goose facing right (East) — Blue West base
  goose_blue: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <g stroke="#ffffff" stroke-width="5.2" stroke-linejoin="round" stroke-linecap="round">
      <path d="M12 36 C16 32, 24 31, 31 32 C36 27, 37 19, 37 14 C37 9, 43 8, 46 11 L53 14 L46 17 C45 24, 46 31, 44 38 C42 44, 35 47, 29 48 L29 55 L24 55 L24 48 L19 48 L18 55 L14 55 L15 46 C11 43, 10 39, 12 36 Z" fill="#ffffff"/>
    </g>
    <g stroke="#113462" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
      <path d="M12 36 C16 32, 24 31, 31 32 C36 27, 37 19, 37 14 C37 9, 43 8, 46 11 L53 14 L46 17 C45 24, 46 31, 44 38 C42 44, 35 47, 29 48 L29 55 L24 55 L24 48 L19 48 L18 55 L14 55 L15 46 C11 43, 10 39, 12 36 Z" fill="#2f79d4"/>
      <!-- Wing accent -->
      <path d="M17 38 C23 36, 30 37, 36 41" fill="none" stroke="#99cbff" stroke-width="2"/>
      <!-- Eye -->
      <circle cx="42" cy="13.5" r="1.4" fill="#ffffff" stroke="none"/>
    </g>
  </svg>`,

  // Stylized standing goose facing left (West) — Red East base
  goose_red: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <g transform="translate(64,0) scale(-1,1)">
      <g stroke="#ffffff" stroke-width="5.2" stroke-linejoin="round" stroke-linecap="round">
        <path d="M12 36 C16 32, 24 31, 31 32 C36 27, 37 19, 37 14 C37 9, 43 8, 46 11 L53 14 L46 17 C45 24, 46 31, 44 38 C42 44, 35 47, 29 48 L29 55 L24 55 L24 48 L19 48 L18 55 L14 55 L15 46 C11 43, 10 39, 12 36 Z" fill="#ffffff"/>
      </g>
      <g stroke="#641616" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
        <path d="M12 36 C16 32, 24 31, 31 32 C36 27, 37 19, 37 14 C37 9, 43 8, 46 11 L53 14 L46 17 C45 24, 46 31, 44 38 C42 44, 35 47, 29 48 L29 55 L24 55 L24 48 L19 48 L18 55 L14 55 L15 46 C11 43, 10 39, 12 36 Z" fill="#cb3737"/>
        <path d="M17 38 C23 36, 30 37, 36 41" fill="none" stroke="#ffadad" stroke-width="2"/>
        <circle cx="42" cy="13.5" r="1.4" fill="#ffffff" stroke="none"/>
      </g>
    </g>
  </svg>`,
};

// Tactical marker SVGs used in both ToolsSidebar and BattlefieldCanvas
const MARKER_GLYPH_PATHS: Partial<Record<MarkerType, string>> = {
  attack: `<path d="M10 10 L38 38 M38 10 L10 38 M15 41 L7 33 M33 41 L41 33" stroke="#ff9a85" stroke-width="4" stroke-linecap="round"/>`,
  defend: `<path d="M24 7 L39 13 V25 C39 34 32 40 24 43 C16 40 9 34 9 25 V13 Z" fill="#234a78" stroke="#7ec0ff" stroke-width="3" stroke-linejoin="round"/>`,
  hold: `<path d="M16 26 V13 M22 24 V9 M28 24 V11 M34 26 V16 M12 24 L15 36 C17 41 29 42 33 36 L36 24" fill="none" stroke="#ffcf70" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  danger: `<path d="M24 9 L41 39 H7 Z" fill="#5e191d" stroke="#ff6b6b" stroke-width="3" stroke-linejoin="round"/><path d="M24 19 V29 M24 34 V35" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`,
  yes: `<path d="M10 25 L20 35 L38 14" fill="none" stroke="#5be09d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  no: `<path d="M12 12 L36 36 M36 12 L12 36" stroke="#ff6b78" stroke-width="5" stroke-linecap="round"/>`,
  enemy_dps: `<circle cx="24" cy="24" r="13" fill="#d94444" stroke="#ffb0b0" stroke-width="3"/>`,
  enemy_healer: `<circle cx="24" cy="24" r="13" fill="#28a967" stroke="#92f5bf" stroke-width="3"/>`,
  tank: `<path d="M24 8 L38 14 V25 C38 33 31 39 24 42 C17 39 10 33 10 25 V14 Z" fill="#235799" stroke="#9ad0ff" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 16 V32 M17 24 H31" stroke="#e0f2ff" stroke-width="2.6" stroke-linecap="round"/>`,
  dps: `<path d="M11 37 L34 14 M29 10 L38 19 M14 28 L20 34" stroke="#ff9a80" stroke-width="3.6" stroke-linecap="round"/><path d="M34 14 L38 10 L37 18 Z" fill="#ff9a80"/>`,
  healer: `<path d="M24 11 V37 M11 24 H37" stroke="#69e0a3" stroke-width="6.5" stroke-linecap="round"/>`,
  enemy_group: `<circle cx="17" cy="18" r="5" fill="#e04f4f"/><circle cx="31" cy="18" r="5" fill="#e04f4f"/><circle cx="14" cy="30" r="5" fill="#e04f4f"/><circle cx="24" cy="32" r="5" fill="#28a967"/><circle cx="34" cy="30" r="5" fill="#e04f4f"/>`,
  note: `<rect x="9" y="10" width="30" height="28" rx="4" fill="#3a3019" stroke="#ffcf70" stroke-width="2.8"/><path d="M15 19 H33 M15 26 H29" stroke="#ffcf70" stroke-width="2.6" stroke-linecap="round"/>`,
};

export function getMarkerSvgDataUrl(type: MarkerType): string | null {
  const inner = MARKER_GLYPH_PATHS[type];
  if (!inner) return null;
  return svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${inner}</svg>`);
}

let cachedObjectiveIcons: Partial<Record<MapIconKey, HTMLImageElement>> | null = null;
let cachedMarkerIcons: Partial<Record<MarkerType, HTMLImageElement>> | null = null;

export function loadAllCanvasIcons(onReady: () => void): void {
  const pending: Promise<void>[] = [];

  if (!cachedObjectiveIcons) {
    cachedObjectiveIcons = {};
    (Object.keys(MAP_ICON_SVGS) as MapIconKey[]).forEach((key) => {
      const img = new Image();
      pending.push(
        new Promise((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }),
      );
      img.src = svgToDataUrl(MAP_ICON_SVGS[key]);
      cachedObjectiveIcons![key] = img;
    });
  }

  if (!cachedMarkerIcons) {
    cachedMarkerIcons = {};
    (Object.keys(MARKER_GLYPH_PATHS) as MarkerType[]).forEach((type) => {
      const url = getMarkerSvgDataUrl(type);
      if (!url) return;
      const img = new Image();
      pending.push(
        new Promise((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }),
      );
      img.src = url;
      cachedMarkerIcons![type] = img;
    });
  }

  if (pending.length > 0) {
    void Promise.all(pending).then(onReady);
  }
}

export function getObjectiveIcon(key: MapIconKey): HTMLImageElement | undefined {
  const img = cachedObjectiveIcons?.[key];
  return img && img.complete && img.naturalWidth > 0 ? img : undefined;
}

export function getMarkerIcon(type: MarkerType): HTMLImageElement | undefined {
  const img = cachedMarkerIcons?.[type];
  return img && img.complete && img.naturalWidth > 0 ? img : undefined;
}
