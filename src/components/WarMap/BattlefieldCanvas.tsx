import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useBoard } from '../../context/BoardContext';
import {
  BOSS_POINTS,
  DEFAULT_NOTE_STYLE,
  JUNGLE_MOB_POINTS,
  MAP_HEIGHT,
  MAP_WIDTH,
  MARKER_CATALOG,
  MARKER_MAP,
  NOTE_THEME_PRESETS,
  OUTPOST_POINTS,
  ROLE_META,
  TOWER_POINTS,
  getMapPresetSrc,
} from '../../lib/defaultState';
import { getPlayerPathway } from '../../lib/weapons';
import { getMarkerIcon, getObjectiveIcon, loadAllCanvasIcons, type MapIconKey } from '../../lib/mapIcons';
import type { FormationShape, MarkerType, Point, SelectionState, TacticalMarker, ToolMode } from '../../types/board';

function hexToRgbaColor(hex: string, alphaPct: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 17;
  const g = parseInt(clean.slice(2, 4), 16) || 17;
  const b = parseInt(clean.slice(4, 6), 16) || 20;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alphaPct / 100))})`;
}

function getNoteRect(m: TacticalMarker, mr: { x: number; y: number; w: number; h: number }, scale: number) {
  const w = Math.max(90, (m.width ?? DEFAULT_NOTE_STYLE.width) * scale);
  const h = Math.max(46, (m.height ?? DEFAULT_NOTE_STYLE.height) * scale);
  const cx = mr.x + m.x * mr.w;
  const cy = mr.y + m.y * mr.h;
  const left = cx - w / 2;
  const top = cy - h / 2;
  return { left, top, w, h, handleX: left + w, handleY: top + h };
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const safeMax = Math.max(24, maxWidth);
  const result: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    if (para === '') {
      result.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= safeMax) {
        line = candidate;
        continue;
      }
      if (line) {
        result.push(line);
        line = '';
      }
      if (ctx.measureText(word).width <= safeMax) {
        line = word;
      } else {
        // Break overly long single word by characters
        let chunk = '';
        for (const ch of word) {
          const next = chunk + ch;
          if (chunk && ctx.measureText(next).width > safeMax) {
            result.push(chunk);
            chunk = ch;
          } else {
            chunk = next;
          }
        }
        line = chunk;
      }
    }
    if (line) result.push(line);
  }
  return result.length > 0 ? result : [''];
}

interface BattlefieldCanvasProps {
  tool: ToolMode;
  setTool: (t: ToolMode) => void;
  activeMarker: MarkerType;
  inkColor: string;
  inkWidth: number;
  zoom: number;
  setZoom: (z: number | ((prev: number) => number)) => void;
  pan: { x: number; y: number };
  setPan: (p: { x: number; y: number } | ((prev: { x: number; y: number }) => { x: number; y: number })) => void;
  showRoleRadius: boolean;
  showHoverCards: boolean;
  showRemoteCursors: boolean;
  selection: SelectionState | null;
  setSelection: (s: SelectionState | null) => void;
}

function getFormationOffsets(count: number, shape: FormationShape, radius: number): Point[] {
  if (count <= 1) return [{ x: 0, y: 0 }];
  const offsets: Point[] = [];
  if (shape === 'compact') {
    const r = radius * 0.24;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 - Math.PI / 2;
      offsets.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return offsets;
  }
  if (shape === 'clumped') {
    const r = radius * 0.45;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 - Math.PI / 2;
      offsets.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return offsets;
  }
  if (shape === 'triangle') {
    const rows: number[][] = [];
    let idx = 0;
    let rowSize = 1;
    while (idx < count) {
      const row: number[] = [];
      for (let j = 0; j < rowSize && idx < count; j++) {
        row.push(idx++);
      }
      rows.push(row);
      rowSize++;
    }
    const rowGap = radius * 0.65;
    const totalH = (rows.length - 1) * rowGap;
    rows.forEach((row, rIdx) => {
      const y = -totalH / 2 + rIdx * rowGap;
      const colGap = radius * 0.72;
      const totalW = (row.length - 1) * colGap;
      row.forEach((_, cIdx) => {
        offsets.push({ x: -totalW / 2 + cIdx * colGap, y });
      });
    });
    return offsets;
  }
  // round
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    offsets.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius });
  }
  return offsets;
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export const BattlefieldCanvas: React.FC<BattlefieldCanvasProps> = ({
  tool,
  setTool,
  activeMarker,
  inkColor,
  inkWidth,
  zoom,
  setZoom,
  pan,
  setPan,
  showRoleRadius,
  showHoverCards,
  showRemoteCursors,
  selection,
  setSelection,
}) => {
  const {
    state,
    remoteCursors,
    shareCursor,
    broadcastCursor,
    placePlayer,
    placeTeam,
    placeEnemyGroup,
    movePlacement,
    addMarker,
    updateMarker,
    addStroke,
    moveObjectivePoint,
    showToast,
  } = useBoard();

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgSize, setImgSize] = useState<{ w: number; h: number }>({ w: MAP_WIDTH, h: MAP_HEIGHT });
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 900, h: 640 });
  const [iconsReady, setIconsReady] = useState(0);

  useEffect(() => {
    loadAllCanvasIcons(() => setIconsReady((n) => n + 1));
  }, []);

  // Active gesture state
  const dragRef = useRef<
    | null
    | { mode: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { mode: 'placement'; id: string; moved: boolean }
    | { mode: 'marker'; id: string; moved: boolean }
    | {
        mode: 'note_resize';
        id: string;
        startClientX: number;
        startClientY: number;
        origW: number;
        origH: number;
        origX: number;
        origY: number;
        moved: boolean;
      }
    | { mode: 'objective'; key: 'blueTree' | 'redTree' | 'blueGoose' | 'redGoose'; moved: boolean }
    | { mode: 'draw'; kind: 'freehand' | 'arrow'; points: Point[] }
  >(null);

  const [draftPoints, setDraftPoints] = useState<Point[] | null>(null);
  const [contextMenu, setContextMenu] = useState<{ clientX: number; clientY: number; mapPt: Point } | null>(null);
  const [hoveredPlayer, setHoveredPlayer] = useState<{
    playerId: string;
    x: number;
    y: number;
  } | null>(null);
  const [hoverResizeHandle, setHoverResizeHandle] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const activeTouchRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ startDist: number; startZoom: number } | null>(null);

  // Hide own broadcast cursor when unmounting War Map
  useEffect(() => {
    return () => {
      broadcastCursor(null);
    };
  }, [broadcastCursor]);

  // Load map artwork
  useEffect(() => {
    const src = state.customMapDataUrl || getMapPresetSrc(state.mapPreset);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth || MAP_WIDTH, h: img.naturalHeight || MAP_HEIGHT });
    };
    img.src = src;
  }, [state.customMapDataUrl, state.mapPreset]);

  // Resize observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        setSize({ w: Math.max(200, rect.width), h: Math.max(200, rect.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute fitted image rectangle inside canvas
  const getMapRect = useCallback(() => {
    const aspect = imgSize.w / imgSize.h;
    const canvasAspect = size.w / size.h;
    let baseW = size.w - 24;
    let baseH = size.h - 24;
    if (canvasAspect > aspect) {
      baseW = baseH * aspect;
    } else {
      baseH = baseW / aspect;
    }
    const w = baseW * zoom;
    const h = baseH * zoom;
    const x = (size.w - w) / 2 + pan.x;
    const y = (size.h - h) / 2 + pan.y;
    return { x, y, w, h };
  }, [imgSize, size, zoom, pan]);

  const clientToMap = useCallback(
    (clientX: number, clientY: number): Point => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0.5, y: 0.5 };
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      const mr = getMapRect();
      return {
        x: Math.max(0, Math.min(1, (mx - mr.x) / mr.w)),
        y: Math.max(0, Math.min(1, (my - mr.y) / mr.h)),
      };
    },
    [getMapRect],
  );

  // Hit-testing helper
  const hitTest = useCallback(
    (canvasX: number, canvasY: number) => {
      const mr = getMapRect();
      const px = (nx: number) => mr.x + nx * mr.w;
      const py = (ny: number) => mr.y + ny * mr.h;
      const scale = Math.min(mr.w / MAP_WIDTH, mr.h / MAP_HEIGHT);

      // 0. Bottom-right resize handle of selected expanded note
      if (selection?.kind === 'marker') {
        const selNote = state.markers.find((m) => m.id === selection.id);
        if (selNote && selNote.type === 'note' && !selNote.collapsed) {
          const nr = getNoteRect(selNote, mr, scale);
          if (Math.hypot(canvasX - nr.handleX, canvasY - nr.handleY) <= 13) {
            return { kind: 'note_resize' as const, id: selNote.id };
          }
        }
      }

      // 1. Markers (reverse order = top first)
      for (let i = state.markers.length - 1; i >= 0; i--) {
        const m = state.markers[i];
        if (m.type === 'note' && !m.collapsed) {
          const nr = getNoteRect(m, mr, scale);
          if (canvasX >= nr.left && canvasX <= nr.left + nr.w && canvasY >= nr.top && canvasY <= nr.top + nr.h) {
            return { kind: 'marker' as const, id: m.id };
          }
        } else {
          const mx = px(m.x);
          const my = py(m.y);
          if (Math.hypot(canvasX - mx, canvasY - my) <= 18) {
            return { kind: 'marker' as const, id: m.id };
          }
        }
      }

      // 2. Placements (solo players, teams, enemy groups)
      for (let i = state.placements.length - 1; i >= 0; i--) {
        const pl = state.placements[i];
        const cx = px(pl.x);
        const cy = py(pl.y);
        const hitR = pl.kind === 'player' ? 20 : 34;
        if (Math.hypot(canvasX - cx, canvasY - cy) <= hitR) {
          return { kind: 'placement' as const, id: pl.id };
        }
      }

      // 3. Draggable objective points (Trees / Geese)
      const obj = state.objectives;
      if (obj.trees) {
        if (Math.hypot(canvasX - px(obj.blueTree.x), canvasY - py(obj.blueTree.y)) <= 18) {
          return { kind: 'objective' as const, key: 'blueTree' as const };
        }
        if (Math.hypot(canvasX - px(obj.redTree.x), canvasY - py(obj.redTree.y)) <= 18) {
          return { kind: 'objective' as const, key: 'redTree' as const };
        }
      }
      if (obj.geese) {
        if (Math.hypot(canvasX - px(obj.blueGoose.x), canvasY - py(obj.blueGoose.y)) <= 18) {
          return { kind: 'objective' as const, key: 'blueGoose' as const };
        }
        if (Math.hypot(canvasX - px(obj.redGoose.x), canvasY - py(obj.redGoose.y)) <= 18) {
          return { kind: 'objective' as const, key: 'redGoose' as const };
        }
      }

      // 4. Strokes & arrows
      for (let i = state.strokes.length - 1; i >= 0; i--) {
        const s = state.strokes[i];
        for (let j = 0; j < s.points.length - 1; j++) {
          const d = pointToSegmentDist(
            canvasX,
            canvasY,
            px(s.points[j].x),
            py(s.points[j].y),
            px(s.points[j + 1].x),
            py(s.points[j + 1].y),
          );
          if (d <= Math.max(8, s.width * 1.5)) {
            return { kind: 'stroke' as const, id: s.id };
          }
        }
      }

      return null;
    },
    [getMapRect, selection, state.markers, state.placements, state.objectives, state.strokes],
  );

  // Render canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear stage background
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0, 0, size.w, size.h);

    const mr = getMapRect();
    const px = (nx: number) => mr.x + nx * mr.w;
    const py = (ny: number) => mr.y + ny * mr.h;
    const scale = Math.min(mr.w / MAP_WIDTH, mr.h / MAP_HEIGHT);

    // Draw battlefield image (apply dark wuxia grading only on Arena (Dark) preset)
    const useDarkGrade = !state.customMapDataUrl && state.mapPreset === 'arena-dark';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 24;
    if (imgRef.current) {
      if (useDarkGrade) {
        ctx.filter = 'brightness(0.52) contrast(1.18) saturate(0.82)';
      }
      ctx.drawImage(imgRef.current, mr.x, mr.y, mr.w, mr.h);
      ctx.filter = 'none';
      if (useDarkGrade) {
        // Subtle slate vignette + West / East courtyard glows respecting sidesSwapped
        const westColor = state.sidesSwapped ? 'rgba(220, 68, 68, ' : 'rgba(66, 146, 255, ';
        const eastColor = state.sidesSwapped ? 'rgba(66, 146, 255, ' : 'rgba(220, 68, 68, ';
        const westGlow = ctx.createRadialGradient(
          px(0.18), py(0.5), 4,
          px(0.18), py(0.5), mr.w * 0.16,
        );
        westGlow.addColorStop(0, `${westColor}0.22)`);
        westGlow.addColorStop(1, `${westColor}0)`);
        ctx.fillStyle = westGlow;
        ctx.fillRect(mr.x, mr.y, mr.w, mr.h);

        const eastGlow = ctx.createRadialGradient(
          px(0.82), py(0.5), 4,
          px(0.82), py(0.5), mr.w * 0.16,
        );
        eastGlow.addColorStop(0, `${eastColor}0.22)`);
        eastGlow.addColorStop(1, `${eastColor}0)`);
        ctx.fillStyle = eastGlow;
        ctx.fillRect(mr.x, mr.y, mr.w, mr.h);

        const vig = ctx.createRadialGradient(
          px(0.5), py(0.5), mr.w * 0.28,
          px(0.5), py(0.5), mr.w * 0.62,
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(8, 10, 16, 0.42)');
        ctx.fillStyle = vig;
        ctx.fillRect(mr.x, mr.y, mr.w, mr.h);
      }
    } else {
      ctx.fillStyle = '#151821';
      ctx.fillRect(mr.x, mr.y, mr.w, mr.h);
    }
    ctx.restore();

    // Subtle map frame border
    ctx.strokeStyle = 'rgba(255, 207, 112, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mr.x, mr.y, mr.w, mr.h);

    // --- Battlefield Objectives (Vector SVG icons) ---
    const { objectives } = state;

  const drawObjIcon = (
      key: MapIconKey,
      nx: number,
      ny: number,
      basePx: number,
      fallbackColor: string,
      fallbackText: string,
      flipX = false,
      objLabel?: string,
    ) => {
      const ix = px(nx);
      const iy = py(ny);
      const iconSize = Math.max(20, basePx * scale);
      const iconImg = getObjectiveIcon(key);
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 2;
      if (flipX) {
        ctx.translate(ix, iy);
        ctx.scale(-1, 1);
        ctx.translate(-ix, -iy);
      }
      if (iconImg) {
        ctx.drawImage(iconImg, ix - iconSize / 2, iy - iconSize / 2, iconSize, iconSize);
      } else {
        ctx.beginPath();
        ctx.arc(ix, iy, iconSize * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = fallbackColor;
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = `700 ${Math.max(8, 10 * scale)}px Public Sans, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fallbackText, ix, iy);
      }
      ctx.restore();
      if (objectives.showLabels && objLabel) {
        const lSize = Math.max(8, Math.min(13, state.labelStyle.fontSize * 0.9 * scale));
        ctx.save();
        ctx.font = `600 ${lSize}px Public Sans, sans-serif`;
        const lw = ctx.measureText(objLabel).width + 8;
        const lh = lSize + 5;
        const ly = iy + iconSize * 0.42;
        ctx.fillStyle = 'rgba(14, 14, 18, 0.86)';
        ctx.fillRect(ix - lw / 2, ly, lw, lh);
        ctx.fillStyle = '#e6e8ef';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(objLabel, ix, ly + lh / 2 + 0.5);
        ctx.restore();
      }
    };

    const hexToRgba = (hex: string, alphaPct: number): string => {
      const clean = hex.replace('#', '');
      const r = parseInt(clean.slice(0, 2), 16) || 17;
      const g = parseInt(clean.slice(2, 4), 16) || 17;
      const b = parseInt(clean.slice(4, 6), 16) || 20;
      return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alphaPct / 100))})`;
    };

    const drawPillLabel = (
      cx: number,
      topY: number,
      text: string,
      borderColor?: string,
    ) => {
      const ls = state.labelStyle;
      const fSize = Math.max(8, ls.fontSize * scale);
      const padX = Math.max(6, fSize * 0.65);
      const boxH = fSize + 6;
      ctx.save();
      ctx.font = `${ls.bold ? 600 : 400} ${fSize}px Public Sans, sans-serif`;
      const tw = ctx.measureText(text).width + padX * 2;
      if (ls.bgOpacity > 0) {
        ctx.fillStyle = hexToRgba(ls.bgColor, ls.bgOpacity);
        ctx.fillRect(cx - tw / 2, topY, tw, boxH);
        if (borderColor) {
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - tw / 2, topY, tw, boxH);
        }
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (ls.bgOpacity < 25) {
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(0, 0, 0, ${Math.min(0.85, ls.textOpacity / 100)})`;
        ctx.strokeText(text, cx, topY + boxH / 2 + 0.5);
      }
      ctx.fillStyle = hexToRgba(ls.color, ls.textOpacity);
      ctx.fillText(text, cx, topY + boxH / 2 + 0.5);
      ctx.restore();
    };

    if (objectives.bosses) {
      for (const b of BOSS_POINTS) {
        drawObjIcon('boss', b.x, b.y, 70, '#e8b838', 'BOSS', false, b.label);
      }
    }

    if (objectives.outposts) {
      for (const o of OUTPOST_POINTS) {
        drawObjIcon('outpost', o.x, o.y, 52, '#374151', 'OUT', false, o.label);
      }
    }

    if (objectives.towers) {
      for (const t of TOWER_POINTS) {
        const effectiveSide = state.sidesSwapped ? (t.side === 'blue' ? 'red' : 'blue') : t.side;
        drawObjIcon(
          effectiveSide === 'blue' ? 'tower_blue' : 'tower_red',
          t.x,
          t.y,
          44,
          effectiveSide === 'blue' ? '#2d76d2' : '#c93636',
          'B',
          false,
          t.label,
        );
      }
    }

    if (objectives.jungleMobs) {
      for (const j of JUNGLE_MOB_POINTS) {
        drawObjIcon('jungle_mob', j.x, j.y, 44, '#d8b73e', 'M', false, 'Mobs');
      }
    }

    if (objectives.trees) {
      drawObjIcon('tree_blue', objectives.blueTree.x, objectives.blueTree.y, 50, '#3280dc', 'T', false, 'Blue Tree');
      drawObjIcon('tree_red', objectives.redTree.x, objectives.redTree.y, 50, '#ce3b3b', 'T', false, 'Red Tree');
    }

    if (objectives.geese) {
      // goose_blue natively faces right (East); goose_red natively faces left (West).
      // Flip horizontally whenever a goose sits on the opposite half so both always face inward.
      drawObjIcon('goose_blue', objectives.blueGoose.x, objectives.blueGoose.y, 50, '#2f79d4', 'G', objectives.blueGoose.x >= 0.5, 'Blue Goose');
      drawObjIcon('goose_red', objectives.redGoose.x, objectives.redGoose.y, 50, '#cb3737', 'G', objectives.redGoose.x < 0.5, 'Red Goose');
    }

    // --- Freehand Strokes & Arrows ---
    const drawStroke = (
      kind: 'freehand' | 'arrow',
      points: Point[],
      color: string,
      width: number,
      selected: boolean,
    ) => {
      if (points.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (selected) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = width + 5;
        ctx.beginPath();
        if (kind === 'arrow') {
          ctx.moveTo(px(points[0].x), py(points[0].y));
          ctx.lineTo(px(points[points.length - 1].x), py(points[points.length - 1].y));
        } else {
          ctx.moveTo(px(points[0].x), py(points[0].y));
          for (let i = 1; i < points.length; i++) ctx.lineTo(px(points[i].x), py(points[i].y));
        }
        ctx.stroke();
      }
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      if (kind === 'arrow') {
        const start = points[0];
        const end = points[points.length - 1];
        const x1 = px(start.x);
        const y1 = py(start.y);
        const x2 = px(end.x);
        const y2 = py(end.y);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headLen = Math.max(10, width * 4);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.moveTo(px(points[0].x), py(points[0].y));
        for (let i = 1; i < points.length; i++) ctx.lineTo(px(points[i].x), py(points[i].y));
        ctx.stroke();
      }
      ctx.restore();
    };

    for (const s of state.strokes) {
      drawStroke(s.kind, s.points, s.color, s.width, selection?.kind === 'stroke' && selection.id === s.id);
    }

    if (draftPoints && dragRef.current?.mode === 'draw') {
      drawStroke(dragRef.current.kind, draftPoints, inkColor, inkWidth, false);
    }

    // --- Placements (Teams, Players, Enemy Groups) ---
    for (const pl of state.placements) {
      const cx = px(pl.x);
      const cy = py(pl.y);
      const isSel = selection?.kind === 'placement' && selection.id === pl.id;

      if (pl.kind === 'player') {
        const player = state.players.find((p) => p.id === pl.refId);
        const role = player?.role ?? 'DPS';
        const meta = ROLE_META[role];
        const r = Math.max(11, 16 * scale);
        if (showRoleRadius) {
          ctx.beginPath();
          ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
          ctx.fillStyle = meta.ring;
          ctx.fill();
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = '#151923';
        ctx.fill();
        ctx.lineWidth = isSel ? 3 : 2;
        ctx.strokeStyle = isSel ? '#fff' : meta.color;
        ctx.stroke();
        ctx.fillStyle = meta.color;
        ctx.font = `700 ${Math.max(8, 11 * scale)}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(role[0], cx, cy + 0.5);
        // Label pill (styled by state.labelStyle)
        drawPillLabel(cx, cy + r + 3, player?.name ?? pl.label);
        ctx.restore();
      } else if (pl.kind === 'team') {
        const team = state.teams.find((t) => t.id === pl.refId);
        const members = state.players.filter((p) => p.teamId === pl.refId);
        const teamColor = team?.color ?? '#5fa8ff';
        const dotR = Math.max(8, 11 * scale);
        const formR = Math.max(20, 30 * scale);
        const isCompact = pl.shape === 'compact';
        const offsets = getFormationOffsets(Math.max(1, members.length), pl.shape ?? 'triangle', formR);
        const auraR = isCompact ? formR * 1.15 : formR * 1.65;
        const ringR = isCompact ? formR * 0.92 : formR * 1.35;

        ctx.save();
        if (showRoleRadius) {
          ctx.beginPath();
          ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
          ctx.fillStyle = isCompact ? 'rgba(95, 168, 255, 0.2)' : 'rgba(95, 168, 255, 0.12)';
          ctx.fill();
        }
        // Dashed selection ring
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = isSel ? 2.2 : 1.2;
        ctx.strokeStyle = isSel ? '#d9a441' : `${teamColor}99`;
        ctx.stroke();
        ctx.setLineDash([]);

        if (members.length === 0) {
          ctx.beginPath();
          ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
          ctx.fillStyle = teamColor;
          ctx.fill();
        } else {
          members.forEach((m, idx) => {
            const off = offsets[idx] ?? { x: 0, y: 0 };
            const mx = cx + off.x;
            const my = cy + off.y;
            const rMeta = ROLE_META[m.role];
            ctx.beginPath();
            ctx.arc(mx, my, dotR, 0, Math.PI * 2);
            ctx.fillStyle = '#141821';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = rMeta.color;
            ctx.stroke();
            ctx.fillStyle = rMeta.color;
            ctx.font = `700 ${Math.max(7, 9 * scale)}px Inter, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(m.role[0], mx, my + 0.5);
          });
        }

        // Team name pill (styled by state.labelStyle)
        drawPillLabel(cx, cy + ringR + 4, team?.name ?? pl.label, isSel ? '#d9a441' : `${teamColor}99`);
        ctx.restore();
      } else if (pl.kind === 'enemy_group') {
        const members = pl.enemyMembers ?? [];
        const dotR = Math.max(7, 9.5 * scale);
        const formR = Math.max(18, 25 * scale);
        const offsets = getFormationOffsets(Math.max(1, members.length), pl.shape ?? 'round', formR);

        ctx.save();
        if (isSel) {
          ctx.beginPath();
          ctx.arc(cx, cy, formR * 1.45, 0, Math.PI * 2);
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = '#ffcf70';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);
        }
        members.forEach((m, idx) => {
          const off = offsets[idx] ?? { x: 0, y: 0 };
          const mx = cx + off.x;
          const my = cy + off.y;
          ctx.beginPath();
          ctx.arc(mx, my, dotR, 0, Math.PI * 2);
          ctx.fillStyle = m.role === 'healer' ? '#28a967' : '#d94444';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = m.role === 'healer' ? '#92f5bf' : '#ffb0b0';
          ctx.stroke();
        });
        drawPillLabel(
          cx,
          cy + formR * 1.38,
          `${pl.label} (${members.length})`,
          isSel ? '#d9a441' : 'rgba(255, 118, 118, 0.55)',
        );
        ctx.restore();
      }
    }

    // --- Tactical Markers & Notes ---
    for (const m of state.markers) {
      const mx = px(m.x);
      const my = py(m.y);
      const isSel = selection?.kind === 'marker' && selection.id === m.id;
      const meta = MARKER_MAP.get(m.type);

      if (m.type === 'note' && !m.collapsed) {
        const nr = getNoteRect(m, mr, scale);
        const title = m.title !== undefined ? m.title : DEFAULT_NOTE_STYLE.title;
        const text = m.text ?? 'Note';
        const fontSize = Math.max(8.5, (m.fontSize ?? DEFAULT_NOTE_STYLE.fontSize) * scale);
        const textColor = m.textColor ?? DEFAULT_NOTE_STYLE.textColor;
        const bgColor = m.bgColor ?? DEFAULT_NOTE_STYLE.bgColor;
        const borderColor = m.borderColor ?? DEFAULT_NOTE_STYLE.borderColor;
        const bgOpacity = m.bgOpacity ?? DEFAULT_NOTE_STYLE.bgOpacity;
        const textAlign = m.textAlign ?? DEFAULT_NOTE_STYLE.textAlign;
        const isBold = m.bold ?? DEFAULT_NOTE_STYLE.bold;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(nr.left, nr.top, nr.w, nr.h, 6);
        if (bgOpacity > 0) {
          ctx.fillStyle = hexToRgbaColor(bgColor, bgOpacity);
          ctx.fill();
        }
        if (bgOpacity > 0 || isSel) {
          ctx.strokeStyle = isSel ? '#ffffff' : borderColor;
          ctx.lineWidth = isSel ? 2 : 1.2;
          if (bgOpacity === 0 && isSel) ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        const padX = Math.max(7, 10 * scale);
        const hasTitle = title.trim().length > 0;
        let bodyTop = nr.top + Math.max(6, 8 * scale);

        if (hasTitle) {
          const titleSize = Math.max(8, 9.5 * scale);
          ctx.fillStyle = borderColor;
          ctx.font = `700 ${titleSize}px Public Sans, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          const titleY = nr.top + Math.max(5, 7 * scale);
          ctx.fillText(title, nr.left + padX, titleY, nr.w - padX * 2);
          bodyTop = titleY + titleSize + Math.max(5, 6 * scale);
          if (bgOpacity > 10) {
            ctx.strokeStyle = hexToRgbaColor(borderColor, 28);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(nr.left + padX, bodyTop - 3);
            ctx.lineTo(nr.left + nr.w - padX, bodyTop - 3);
            ctx.stroke();
          }
        }

        // Clip and draw wrapped multi-line body
        const innerW = nr.w - padX * 2;
        const innerH = Math.max(10, nr.top + nr.h - bodyTop - Math.max(5, 6 * scale));
        const lineHeight = fontSize * 1.32;
        const maxLines = Math.max(1, Math.floor(innerH / lineHeight));

        ctx.save();
        ctx.beginPath();
        ctx.rect(nr.left + padX - 2, bodyTop - 1, innerW + 4, innerH + 2);
        ctx.clip();

        ctx.font = `${isBold ? 600 : 400} ${fontSize}px Public Sans, sans-serif`;
        ctx.textBaseline = 'top';
        ctx.textAlign = textAlign;
        const anchorX =
          textAlign === 'center'
            ? nr.left + nr.w / 2
            : textAlign === 'right'
              ? nr.left + nr.w - padX
              : nr.left + padX;

        const lines = wrapCanvasText(ctx, text, innerW);
        const visibleCount = Math.min(lines.length, maxLines);
        for (let li = 0; li < visibleCount; li++) {
          let lineStr = lines[li];
          if (li === visibleCount - 1 && lines.length > visibleCount) {
            while (lineStr.length > 0 && ctx.measureText(`${lineStr}…`).width > innerW) {
              lineStr = lineStr.slice(0, -1);
            }
            lineStr = `${lineStr}…`;
          }
          const ly = bodyTop + li * lineHeight;
          if (bgOpacity < 25) {
            ctx.lineWidth = 2.6;
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
            ctx.strokeText(lineStr, anchorX, ly);
          }
          ctx.fillStyle = textColor;
          ctx.fillText(lineStr, anchorX, ly);
        }
        ctx.restore();

        // Corner resize grip when selected
        if (isSel) {
          const hs = 10;
          ctx.fillStyle = borderColor;
          ctx.fillRect(nr.handleX - hs / 2, nr.handleY - hs / 2, hs, hs);
          ctx.strokeStyle = '#131217';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(nr.handleX - 2.5, nr.handleY + 2.5);
          ctx.lineTo(nr.handleX + 2.5, nr.handleY - 2.5);
          ctx.moveTo(nr.handleX + 0.5, nr.handleY + 2.5);
          ctx.lineTo(nr.handleX + 2.5, nr.handleY + 0.5);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      const r = Math.max(13, 17 * scale);
      const markerImg = getMarkerIcon(m.type);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fillStyle = meta?.bg ?? '#232838';
      ctx.fill();
      ctx.lineWidth = isSel ? 3 : 1.8;
      ctx.strokeStyle = isSel ? '#ffffff' : meta?.color ?? '#ffcf70';
      ctx.stroke();
      if (markerImg) {
        const gSize = r * 1.4;
        ctx.drawImage(markerImg, mx - gSize / 2, my - gSize / 2, gSize, gSize);
      } else {
        ctx.fillStyle = meta?.color ?? '#ffcf70';
        ctx.font = `700 ${Math.max(8, 10 * scale)}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta?.shortLabel ?? '?', mx, my + 0.5);
      }
      ctx.restore();
    }
  }, [size, state, selection, getMapRect, draftPoints, inkColor, inkWidth, showRoleRadius, iconsReady]);

  // Pointer Down
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setContextMenu(null);
    if (e.button === 2) return;
    if (e.pointerType === 'touch') {
      activeTouchRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchRef.current.size === 2) {
        const pts = Array.from(activeTouchRef.current.values());
        const startDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (startDist > 8) {
          dragRef.current = null;
          setDraftPoints(null);
          pinchRef.current = { startDist, startZoom: zoom };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore capture error
          }
          return;
        }
      }
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const pt = clientToMap(e.clientX, e.clientY);

    if (tool === 'marker') {
      const created = addMarker(activeMarker, pt.x, pt.y);
      setSelection({ kind: 'marker', id: created.id });
      if (activeMarker === 'note') {
        setEditingNoteId(created.id);
      }
      setTool('select');
      return;
    }

    if (tool === 'freehand' || tool === 'arrow') {
      dragRef.current = { mode: 'draw', kind: tool, points: [pt] };
      setDraftPoints([pt]);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // Select / Pan mode
    const hit = hitTest(cx, cy);
    if (hit) {
      if (hit.kind === 'note_resize') {
        const m = state.markers.find((item) => item.id === hit.id);
        if (m) {
          dragRef.current = {
            mode: 'note_resize',
            id: m.id,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origW: m.width ?? DEFAULT_NOTE_STYLE.width,
            origH: m.height ?? DEFAULT_NOTE_STYLE.height,
            origX: m.x,
            origY: m.y,
            moved: false,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      } else if (hit.kind === 'marker' || hit.kind === 'placement') {
        setSelection({ kind: hit.kind, id: hit.id });
        dragRef.current = { mode: hit.kind, id: hit.id, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      } else if (hit.kind === 'objective') {
        setSelection(null);
        dragRef.current = { mode: 'objective', key: hit.key, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      } else if (hit.kind === 'stroke') {
        setSelection({ kind: 'stroke', id: hit.id });
      }
    } else {
      setSelection(null);
      dragRef.current = { mode: 'pan', startX: e.clientX, startY: e.clientY, origPanX: pan.x, origPanY: pan.y };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch' && activeTouchRef.current.has(e.pointerId)) {
      activeTouchRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchRef.current.size === 2 && pinchRef.current) {
        const pts = Array.from(activeTouchRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (dist > 8) {
          const nextZoom = Math.max(0.5, Math.min(3.5, Number((pinchRef.current.startZoom * (dist / pinchRef.current.startDist)).toFixed(2))));
          setZoom(nextZoom);
        }
        return;
      }
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    if (shareCursor) {
      broadcastCursor(clientToMap(e.clientX, e.clientY));
    }

    if (dragRef.current) {
      const d = dragRef.current;
      if (d.mode === 'pan') {
        setPan({ x: d.origPanX + (e.clientX - d.startX), y: d.origPanY + (e.clientY - d.startY) });
      } else if (d.mode === 'note_resize') {
        const mr = getMapRect();
        const scale = Math.min(mr.w / MAP_WIDTH, mr.h / MAP_HEIGHT);
        const dx = (e.clientX - d.startClientX) / scale;
        const dy = (e.clientY - d.startClientY) / scale;
        const nextW = Math.round(Math.max(110, Math.min(480, d.origW + dx)));
        const nextH = Math.round(Math.max(56, Math.min(380, d.origH + dy)));
        const nextX = Math.max(0.02, Math.min(0.98, d.origX + ((nextW - d.origW) * scale) / (2 * mr.w)));
        const nextY = Math.max(0.02, Math.min(0.98, d.origY + ((nextH - d.origH) * scale) / (2 * mr.h)));
        updateMarker(d.id, { width: nextW, height: nextH, x: nextX, y: nextY }, !d.moved);
        d.moved = true;
      } else if (d.mode === 'placement') {
        const pt = clientToMap(e.clientX, e.clientY);
        movePlacement(d.id, pt.x, pt.y, !d.moved);
        d.moved = true;
      } else if (d.mode === 'marker') {
        const pt = clientToMap(e.clientX, e.clientY);
        updateMarker(d.id, { x: pt.x, y: pt.y }, !d.moved);
        d.moved = true;
      } else if (d.mode === 'objective') {
        const pt = clientToMap(e.clientX, e.clientY);
        moveObjectivePoint(d.key, pt, !d.moved);
        d.moved = true;
      } else if (d.mode === 'draw') {
        const pt = clientToMap(e.clientX, e.clientY);
        d.points = d.kind === 'arrow' ? [d.points[0], pt] : [...d.points, pt];
        setDraftPoints([...d.points]);
      }
      return;
    }

    // Resize handle cursor check
    if (tool === 'select') {
      const hit = hitTest(cx, cy);
      setHoverResizeHandle(hit?.kind === 'note_resize');
      if (showHoverCards && hit?.kind === 'placement') {
        const pl = state.placements.find((item) => item.id === hit.id);
        if (pl?.kind === 'player') {
          setHoveredPlayer({ playerId: pl.refId, x: cx + 16, y: cy - 10 });
          return;
        }
      }
      setHoveredPlayer(null);
    } else {
      if (hoverResizeHandle) setHoverResizeHandle(false);
      if (hoveredPlayer) setHoveredPlayer(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') {
      activeTouchRef.current.delete(e.pointerId);
      if (activeTouchRef.current.size < 2) {
        pinchRef.current = null;
      }
    }
    const d = dragRef.current;
    if (d?.mode === 'draw' && d.points.length >= 2) {
      addStroke({
        kind: d.kind,
        color: inkColor,
        width: inkWidth,
        points: d.points,
      });
    }
    dragRef.current = null;
    setDraftPoints(null);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hit?.kind === 'marker') {
      const m = state.markers.find((item) => item.id === hit.id);
      if (m?.type === 'note') {
        setEditingNoteId(m.id);
      }
    }
  };

  // Native non-passive wheel listener for zoom (avoids Chrome passive event listener error)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setZoom((prev) => Math.max(0.5, Math.min(3.5, Number((prev * factor).toFixed(2)))));
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [setZoom]);

  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const mapPt = clientToMap(e.clientX, e.clientY);
    setContextMenu({ clientX: Math.min(e.clientX, window.innerWidth - 245), clientY: Math.min(e.clientY, window.innerHeight - 280), mapPt });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const pt = clientToMap(e.clientX, e.clientY);
    const markerType = e.dataTransfer.getData('application/x-wwm-marker') as MarkerType;
    if (markerType) {
      if (markerType === 'enemy_group') {
        placeEnemyGroup(pt.x, pt.y);
      } else {
        const created = addMarker(markerType, pt.x, pt.y);
        if (markerType === 'note') setEditingNoteId(created.id);
      }
      showToast(`Placed ${MARKER_MAP.get(markerType)?.label ?? markerType}.`);
      return;
    }
    const rawItem = e.dataTransfer.getData('application/x-wwm-item');
    if (rawItem) {
      try {
        const item = JSON.parse(rawItem) as { kind: 'player' | 'team'; id: string };
        if (item.kind === 'player') placePlayer(item.id, pt.x, pt.y);
        if (item.kind === 'team') placeTeam(item.id, pt.x, pt.y);
      } catch {
        // ignore invalid drag
      }
    }
  };

  const hoveredData = hoveredPlayer ? state.players.find((p) => p.id === hoveredPlayer.playerId) : undefined;
  const hoveredPathway = hoveredData
    ? getPlayerPathway(hoveredData.weapon1, hoveredData.weapon2, state.customPathways)
    : null;
  const editingNote = editingNoteId ? state.markers.find((m) => m.id === editingNoteId) : undefined;
  const overlayMapRect = showRemoteCursors && remoteCursors.length > 0 ? getMapRect() : null;

  return (
    <div
      ref={containerRef}
      className="battlefield-stage"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <canvas
        ref={canvasRef}
        className="battlefield-canvas"
        aria-label="Tactical markers and drawings"
        style={{
          cursor:
            hoverResizeHandle
              ? 'nwse-resize'
              : tool === 'freehand' || tool === 'arrow'
                ? 'crosshair'
                : tool === 'marker'
                  ? 'copy'
                  : 'grab',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => broadcastCursor(null)}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
      />

      {overlayMapRect && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            zIndex: 8,
          }}
        >
          {remoteCursors.map((c) => {
            const sx = overlayMapRect.x + c.x * overlayMapRect.w;
            const sy = overlayMapRect.y + c.y * overlayMapRect.h;
            return (
              <div
                key={c.clientId}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  transform: `translate3d(${sx}px, ${sy}px, 0)`,
                  transition: 'transform 100ms linear',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 2,
                  willChange: 'transform',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                  <path
                    d="M2 1.5L13.5 7.2L8.2 8.7L6.5 14L2 1.5Z"
                    fill={c.color}
                    stroke="#131217"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
                <span
                  style={{
                    marginTop: 10,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: '#131217',
                    border: `1px solid ${c.color}`,
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 600,
                    lineHeight: 1.2,
                    whiteSpace: 'nowrap',
                    maxWidth: 140,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {c.name}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {state.gvgPhase > 0 && (
        <div className="gvg-phase-badge" aria-label={`GvG Phase ${state.gvgPhase} minutes`}>
          <div className="num">{state.gvgPhase}</div>
          <div className="lbl">Minutes</div>
        </div>
      )}

      <div className="stage-hud-bottom-left">
        {state.customMapDataUrl ? 'Custom map' : 'Battlefield'}: {imgSize.w} × {imgSize.h} ·{' '}
        {tool === 'marker' ? `Click map to place ${MARKER_MAP.get(activeMarker)?.label}` : `Mode: ${tool}`}
      </div>
      <div className="stage-hud-bottom-right">
        Right-click for markers · Scroll to zoom · Esc to cancel
      </div>

      {hoveredData && hoveredPlayer && (
        <div className="player-hover-card" style={{ left: hoveredPlayer.x, top: hoveredPlayer.y }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <strong style={{ color: '#fff', fontSize: 13 }}>{hoveredData.name}</strong>
            <span className={`role-badge ${hoveredData.role}`}>{hoveredData.role}</span>
          </div>
          {hoveredPathway && (
            <div style={{ fontSize: 11, color: hoveredPathway.color, marginBottom: 4 }}>
              {hoveredPathway.label}
            </div>
          )}
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            <div>1: {hoveredData.weapon1 || '—'}</div>
            <div>2: {hoveredData.weapon2 || '—'}</div>
          </div>
          {hoveredData.notes && (
            <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4, borderTop: '1px solid var(--border)', paddingTop: 4 }}>
              {hoveredData.notes}
            </div>
          )}
        </div>
      )}

      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: contextMenu.clientX, top: contextMenu.clientY }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="context-menu-title">Quick marker placement</div>
          <div className="marker-grid">
            {MARKER_CATALOG.map((m) => (
              <button
                key={m.type}
                type="button"
                className="marker-btn"
                onClick={() => {
                  if (m.type === 'enemy_group') {
                    placeEnemyGroup(contextMenu.mapPt.x, contextMenu.mapPt.y);
                  } else {
                    const created = addMarker(m.type, contextMenu.mapPt.x, contextMenu.mapPt.y);
                    if (m.type === 'note') setEditingNoteId(created.id);
                  }
                  setContextMenu(null);
                }}
              >
                <span style={{ color: m.color, fontWeight: 700 }}>{m.shortLabel}</span>
                <span style={{ fontSize: 9 }}>{m.label.replace('Enemy ', 'E. ')}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {editingNote && (
        <div className="modal-backdrop" onClick={() => setEditingNoteId(null)}>
          <div className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit tactical note</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                Title (leave blank to hide header)
                <input
                  className="input"
                  maxLength={60}
                  placeholder="NOTE"
                  value={editingNote.title !== undefined ? editingNote.title : DEFAULT_NOTE_STYLE.title}
                  onChange={(e) => updateMarker(editingNote.id, { title: e.target.value })}
                  style={{ marginTop: 4 }}
                />
              </label>

              <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                Message
                <textarea
                  className="textarea"
                  rows={4}
                  autoFocus
                  value={editingNote.text ?? ''}
                  onChange={(e) => updateMarker(editingNote.id, { text: e.target.value })}
                  style={{ marginTop: 4 }}
                />
              </label>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {NOTE_THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="btn btn-sm"
                    style={{ borderColor: preset.borderColor, color: preset.textColor, background: preset.bgOpacity > 0 ? preset.bgColor : 'transparent' }}
                    onClick={() =>
                      updateMarker(editingNote.id, {
                        bgColor: preset.bgColor,
                        borderColor: preset.borderColor,
                        textColor: preset.textColor,
                        bgOpacity: preset.bgOpacity,
                      })
                    }
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                  Width: <span className="num" style={{ color: 'var(--text)' }}>{editingNote.width ?? DEFAULT_NOTE_STYLE.width}px</span>
                  <input
                    type="range"
                    min={110}
                    max={480}
                    value={editingNote.width ?? DEFAULT_NOTE_STYLE.width}
                    onChange={(e) => updateMarker(editingNote.id, { width: Number(e.target.value) })}
                    style={{ width: '100%', marginTop: 3 }}
                  />
                </label>
                <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                  Height: <span className="num" style={{ color: 'var(--text)' }}>{editingNote.height ?? DEFAULT_NOTE_STYLE.height}px</span>
                  <input
                    type="range"
                    min={56}
                    max={380}
                    value={editingNote.height ?? DEFAULT_NOTE_STYLE.height}
                    onChange={(e) => updateMarker(editingNote.id, { height: Number(e.target.value) })}
                    style={{ width: '100%', marginTop: 3 }}
                  />
                </label>
                <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                  Font size: <span className="num" style={{ color: 'var(--text)' }}>{editingNote.fontSize ?? DEFAULT_NOTE_STYLE.fontSize}px</span>
                  <input
                    type="range"
                    min={9}
                    max={24}
                    value={editingNote.fontSize ?? DEFAULT_NOTE_STYLE.fontSize}
                    onChange={(e) => updateMarker(editingNote.id, { fontSize: Number(e.target.value) })}
                    style={{ width: '100%', marginTop: 3 }}
                  />
                </label>
                <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                  Bg opacity: <span className="num" style={{ color: 'var(--text)' }}>{editingNote.bgOpacity ?? DEFAULT_NOTE_STYLE.bgOpacity}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={editingNote.bgOpacity ?? DEFAULT_NOTE_STYLE.bgOpacity}
                    onChange={(e) => updateMarker(editingNote.id, { bgOpacity: Number(e.target.value) })}
                    style={{ width: '100%', marginTop: 3 }}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--muted)' }}>
                  Text
                  <input
                    type="color"
                    value={editingNote.textColor ?? DEFAULT_NOTE_STYLE.textColor}
                    onChange={(e) => updateMarker(editingNote.id, { textColor: e.target.value })}
                    style={{ width: 26, height: 22, padding: 0, border: '1px solid var(--control)', borderRadius: 4, background: 'transparent' }}
                  />
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--muted)' }}>
                  Fill
                  <input
                    type="color"
                    value={editingNote.bgColor ?? DEFAULT_NOTE_STYLE.bgColor}
                    onChange={(e) => updateMarker(editingNote.id, { bgColor: e.target.value })}
                    style={{ width: 26, height: 22, padding: 0, border: '1px solid var(--control)', borderRadius: 4, background: 'transparent' }}
                  />
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--muted)' }}>
                  Border
                  <input
                    type="color"
                    value={editingNote.borderColor ?? DEFAULT_NOTE_STYLE.borderColor}
                    onChange={(e) => updateMarker(editingNote.id, { borderColor: e.target.value })}
                    style={{ width: 26, height: 22, padding: 0, border: '1px solid var(--control)', borderRadius: 4, background: 'transparent' }}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['left', 'center', 'right'] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      className={`btn btn-sm ${(editingNote.textAlign ?? DEFAULT_NOTE_STYLE.textAlign) === al ? 'btn-active' : ''}`}
                      onClick={() => updateMarker(editingNote.id, { textAlign: al })}
                    >
                      {al[0].toUpperCase() + al.slice(1)}
                    </button>
                  ))}
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={editingNote.bold ?? DEFAULT_NOTE_STYLE.bold}
                    onChange={(e) => updateMarker(editingNote.id, { bold: e.target.checked })}
                  />
                  Bold
                </label>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  updateMarker(editingNote.id, {
                    title: DEFAULT_NOTE_STYLE.title,
                    width: DEFAULT_NOTE_STYLE.width,
                    height: DEFAULT_NOTE_STYLE.height,
                    fontSize: DEFAULT_NOTE_STYLE.fontSize,
                    textColor: DEFAULT_NOTE_STYLE.textColor,
                    bgColor: DEFAULT_NOTE_STYLE.bgColor,
                    borderColor: DEFAULT_NOTE_STYLE.borderColor,
                    bgOpacity: DEFAULT_NOTE_STYLE.bgOpacity,
                    textAlign: DEFAULT_NOTE_STYLE.textAlign,
                    bold: DEFAULT_NOTE_STYLE.bold,
                  })
                }
              >
                Reset style
              </button>
              <button type="button" className="btn btn-gold" onClick={() => setEditingNoteId(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
