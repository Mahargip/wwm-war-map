import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActivityArea,
  ActivityEntry,
  BoardSnapshot,
  BoardState,
  CustomPathway,
  DrawingStroke,
  FormationShape,
  GuidePost,
  GvgPhase,
  LabelStyle,
  MapPreset,
  MarkerType,
  ObjectiveLayers,
  OnlinePeer,
  PlacedUnit,
  Player,
  Point,
  RemoteCursor,
  Role,
  SyncStatus,
  TacticalMarker,
  Team,
} from '../types/board';
import {
  DEFAULT_LABEL_STYLE,
  DEFAULT_NOTE_STYLE,
  TEAM_COLORS,
  clampGoosePosition,
  createDefaultBoardState,
  createEnemyPlacement,
  getQuickPopulateEnemies,
  normalizeBoardState,
  sanitizeCustomMapDataUrl,
} from '../lib/defaultState';
import { BoardSyncClient, getCloudConfig, sanitizeRoomId } from '../lib/sync';

const MAX_HISTORY = 50;

function extractSnapshot(state: BoardState): BoardSnapshot {
  return {
    players: state.players,
    teams: state.teams,
    placements: state.placements,
    markers: state.markers,
    strokes: state.strokes,
    objectives: state.objectives,
    mapPreset: state.mapPreset,
    sidesSwapped: state.sidesSwapped,
    customMapDataUrl: state.customMapDataUrl,
    gvgPhase: state.gvgPhase,
    labelStyle: state.labelStyle,
    customPathways: state.customPathways,
    customWeapons: state.customWeapons,
    guides: state.guides,
  };
}

function getInitialRoom(): string {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('room');
  return raw ? sanitizeRoomId(raw) : 'main';
}

const DISPLAY_NAME_KEY = 'roti_display_name';
const MAX_ACTIVITY_ENTRIES = 40;
const MAX_REVERTIBLE_SNAPSHOTS = 20;
const ACTIVITY_COALESCE_MS = 20_000;
const CURSOR_THROTTLE_MS = 100;
const CURSOR_MIN_DELTA = 0.0025;
const CURSOR_STALE_MS = 4500;
const CURSOR_COLORS = ['#d9a441', '#6ca6ea', '#5fc39c', '#ea8066', '#c594f5', '#4dd0e1', '#f08db4', '#a7d17a'];

function getCursorColor(clientId: string): string {
  let hash = 0;
  for (let i = 0; i < clientId.length; i++) {
    hash = (hash * 31 + clientId.charCodeAt(i)) | 0;
  }
  return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length];
}

function readSavedUserName(): string {
  try {
    return localStorage.getItem(DISPLAY_NAME_KEY)?.trim().slice(0, 32) ?? '';
  } catch {
    return '';
  }
}

function extractLightSnapshot(state: BoardState): Omit<BoardSnapshot, 'customMapDataUrl'> {
  const { customMapDataUrl: _omit, ...rest } = extractSnapshot(state);
  void _omit;
  return rest;
}

export interface BoardContextValue {
  state: BoardState;
  clientId: string;
  userName: string;
  setUserName: (name: string) => void;
  peers: OnlinePeer[];
  remoteCursors: RemoteCursor[];
  shareCursor: boolean;
  setShareCursor: (enabled: boolean) => void;
  broadcastCursor: (pt: Point | null) => void;
  roomId: string;
  setRoomId: (room: string) => void;
  syncStatus: SyncStatus;
  syncError: string | null;
  peerCount: number;
  isCloudConfigured: boolean;
  reconnectSync: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  // Roster & Teams
  addPlayer: (player: Omit<Player, 'id'>) => Player;
  addMultiplePlayers: (players: Player[], teams?: Team[]) => void;
  updatePlayer: (id: string, patch: Partial<Omit<Player, 'id'>>) => void;
  deletePlayer: (id: string) => void;
  duplicatePlayer: (id: string) => void;
  replaceRoster: (players: Player[], teams: Team[]) => void;
  addTeam: (name?: string) => Team;
  renameTeam: (id: string, name: string) => void;
  deleteTeam: (id: string) => void;
  // Placements
  placePlayer: (playerId: string, x?: number, y?: number) => PlacedUnit;
  placeTeam: (teamId: string, x?: number, y?: number) => PlacedUnit;
  placeEnemyGroup: (x: number, y: number) => PlacedUnit;
  quickPopulateEnemies: () => number;
  movePlacement: (id: string, x: number, y: number, commitHistory?: boolean) => void;
  setPlacementShape: (id: string, shape: FormationShape) => void;
  splitEnemyMember: (placementId: string, memberId: string) => void;
  splitTeamPlayerOut: (placementId: string, playerId: string) => void;
  splitTeamIntoSinglePlayers: (placementId: string) => void;
  splitTeamByIdOnMap: (teamId: string) => void;
  compactTeamOnMap: (teamId: string) => void;
  removePlacement: (id: string) => void;
  clearPlacements: () => void;
  // Markers
  addMarker: (type: MarkerType, x: number, y: number, text?: string) => TacticalMarker;
  updateMarker: (id: string, patch: Partial<Omit<TacticalMarker, 'id'>>, commitHistory?: boolean) => void;
  duplicateMarker: (id: string) => TacticalMarker | null;
  removeMarker: (id: string) => void;
  // Drawings
  addStroke: (stroke: Omit<DrawingStroke, 'id'>) => DrawingStroke;
  updateStroke: (id: string, patch: Partial<Omit<DrawingStroke, 'id'>>, commitHistory?: boolean) => void;
  removeStroke: (id: string) => void;
  clearDrawings: () => void;
  // Objectives / Phase / Custom Map
  toggleObjectiveLayer: (key: 'bosses' | 'outposts' | 'towers' | 'jungleMobs' | 'trees' | 'geese' | 'showLabels') => void;
  updateLabelStyle: (patch: Partial<LabelStyle>) => void;
  resetLabelStyle: () => void;
  moveObjectivePoint: (key: 'blueTree' | 'redTree' | 'blueGoose' | 'redGoose', p: Point, commitHistory?: boolean) => void;
  setGvgPhase: (phase: GvgPhase) => void;
  setMapPreset: (preset: MapPreset) => void;
  switchSides: () => void;
  setCustomMap: (dataUrl: string | null) => void;
  // Custom Pathways & Weapons
  addCustomPathway: (input: Omit<CustomPathway, 'id'>) => CustomPathway;
  deleteCustomPathway: (id: string) => void;
  addCustomWeapon: (name: string) => void;
  deleteCustomWeapon: (name: string) => void;
  // Bulletin / Guides
  addGuide: (post: Omit<GuidePost, 'id' | 'updatedAt'>) => GuidePost;
  updateGuide: (id: string, patch: Partial<Omit<GuidePost, 'id'>>) => void;
  deleteGuide: (id: string) => void;
  // Strategy slots (5) & History
  saveStrategySlot: (slot: number, name: string) => void;
  loadStrategySlot: (slot: number) => void;
  deleteStrategySlot: (slot: number) => void;
  revertToActivity: (entryId: string) => void;
  resetBoardToDefault: () => void;
}

const BoardContext = createContext<BoardContextValue | null>(null);

export const BoardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const clientIdRef = useRef<string>(
    (() => {
      try {
        const existing = sessionStorage.getItem('wwmops_client_id');
        if (existing) return existing;
        const created = `c-${crypto.randomUUID().slice(0, 8)}`;
        sessionStorage.setItem('wwmops_client_id', created);
        return created;
      } catch {
        return `c-${Math.random().toString(36).slice(2, 10)}`;
      }
    })(),
  );

  const [userName, setUserNameRaw] = useState<string>(readSavedUserName);
  const userNameRef = useRef<string>(userName);
  userNameRef.current = userName;

  const [peers, setPeers] = useState<OnlinePeer[]>(() => [
    { clientId: clientIdRef.current, name: userName || 'Guest', joinedAt: new Date().toISOString() },
  ]);
  const [remoteCursors, setRemoteCursors] = useState<RemoteCursor[]>([]);
  const [shareCursor, setShareCursorRaw] = useState<boolean>(false);
  const shareCursorRef = useRef<boolean>(false);
  const lastCursorSentAtRef = useRef<number>(0);
  const lastCursorPtRef = useRef<Point | null>(null);

  const [roomId, setRoomIdRaw] = useState<string>(getInitialRoom);
  const [state, setState] = useState<BoardState>(() => createDefaultBoardState(clientIdRef.current));
  const stateRef = useRef<BoardState>(state);
  stateRef.current = state;

  const [past, setPast] = useState<BoardSnapshot[]>([]);
  const [future, setFuture] = useState<BoardSnapshot[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const peerCount = peers.length;
  const [syncNonce, setSyncNonce] = useState<number>(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const syncRef = useRef<BoardSyncClient | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const setUserName = useCallback((rawName: string) => {
    const clean = rawName.trim().slice(0, 32) || 'Guest';
    setUserNameRaw(clean);
    userNameRef.current = clean;
    try {
      localStorage.setItem(DISPLAY_NAME_KEY, clean);
    } catch {
      // ignore storage failure
    }
    syncRef.current?.updatePresenceName(clean);
    setPeers((prev) =>
      prev.some((p) => p.clientId === clientIdRef.current)
        ? prev.map((p) => (p.clientId === clientIdRef.current ? { ...p, name: clean } : p))
        : [...prev, { clientId: clientIdRef.current, name: clean, joinedAt: new Date().toISOString() }],
    );
  }, []);

  const setShareCursor = useCallback((enabled: boolean) => {
    setShareCursorRaw(enabled);
    shareCursorRef.current = enabled;
    if (!enabled) {
      lastCursorPtRef.current = null;
      syncRef.current?.sendCursor(null);
    }
  }, []);

  const broadcastCursor = useCallback((pt: Point | null) => {
    if (pt === null) {
      if (lastCursorPtRef.current !== null) {
        lastCursorPtRef.current = null;
        syncRef.current?.sendCursor(null);
      }
      return;
    }
    if (!shareCursorRef.current) return;
    const now = Date.now();
    if (now - lastCursorSentAtRef.current < CURSOR_THROTTLE_MS) return;
    const prev = lastCursorPtRef.current;
    if (prev && Math.abs(pt.x - prev.x) < CURSOR_MIN_DELTA && Math.abs(pt.y - prev.y) < CURSOR_MIN_DELTA) {
      return;
    }
    lastCursorSentAtRef.current = now;
    lastCursorPtRef.current = { x: pt.x, y: pt.y };
    syncRef.current?.sendCursor(pt);
  }, []);

  useEffect(() => {
    if (remoteCursors.length === 0) return;
    const timer = window.setInterval(() => {
      const cutoff = Date.now() - CURSOR_STALE_MS;
      setRemoteCursors((prev) => {
        const next = prev.filter((c) => c.updatedAt >= cutoff);
        return next.length === prev.length ? prev : next;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [remoteCursors.length]);

  const setRoomId = useCallback((nextRoom: string) => {
    const clean = sanitizeRoomId(nextRoom);
    setRoomIdRaw(clean);
    setRemoteCursors([]);
    lastCursorPtRef.current = null;
    const url = new URL(window.location.href);
    if (clean === 'main') {
      url.searchParams.delete('room');
    } else {
      url.searchParams.set('room', clean);
    }
    window.history.replaceState({}, '', url.toString());
    setPast([]);
    setFuture([]);
    showToast(`Switched to room "${clean}"`);
  }, [showToast]);

  useEffect(() => {
    let active = true;
    const fallback = createDefaultBoardState(clientIdRef.current);
    const client = new BoardSyncClient(roomId, clientIdRef.current, userNameRef.current || 'Guest', {
      onRemoteState: (remote) => {
        if (!active) return;
        setState(normalizeBoardState(remote, createDefaultBoardState(clientIdRef.current)));
      },
      onStatusChange: (status, errMsg) => {
        if (!active) return;
        setSyncStatus(status);
        setSyncError(errMsg ?? null);
      },
      onPeersChange: (nextPeers) => {
        if (!active) return;
        setPeers(nextPeers);
      },
      onRemoteCursor: (msg) => {
        if (!active) return;
        if ('hidden' in msg) {
          setRemoteCursors((prev) => {
            const next = prev.filter((c) => c.clientId !== msg.clientId);
            return next.length === prev.length ? prev : next;
          });
          return;
        }
        const entry: RemoteCursor = {
          clientId: msg.clientId,
          name: msg.name,
          x: msg.x,
          y: msg.y,
          color: getCursorColor(msg.clientId),
          updatedAt: Date.now(),
        };
        setRemoteCursors((prev) => {
          const idx = prev.findIndex((c) => c.clientId === msg.clientId);
          if (idx === -1) return [...prev, entry];
          const copy = prev.slice();
          copy[idx] = entry;
          return copy;
        });
      },
    });
    syncRef.current = client;

    void client.connect(fallback).then((resolved) => {
      if (!active) return;
      setState(normalizeBoardState(resolved, fallback));
    });

    return () => {
      active = false;
      client.dispose();
      if (syncRef.current === client) {
        syncRef.current = null;
      }
    };
  }, [roomId, syncNonce]);

  const reconnectSync = useCallback(() => {
    setSyncNonce((n) => n + 1);
  }, []);

  const commit = useCallback(
    (
      updater: (prev: BoardState) => BoardState,
      recordHistory = true,
      logMeta?: { area: ActivityArea; action: string; groupKey?: string },
    ) => {
      const prev = stateRef.current;
      const updated = updater(prev);
      const nowIso = new Date().toISOString();
      let nextLog = updated.activityLog ?? prev.activityLog ?? [];

      if (logMeta && recordHistory) {
        const actor = userNameRef.current || 'Guest';
        const lightSnap = extractLightSnapshot(updated);
        const head = nextLog[0];
        const sameTarget = logMeta.groupKey
          ? head?.groupKey === logMeta.groupKey
          : head?.action === logMeta.action;
        const withinCoalesce =
          head &&
          head.user === actor &&
          head.area === logMeta.area &&
          sameTarget &&
          Date.now() - Date.parse(head.timestamp) < ACTIVITY_COALESCE_MS;

        if (withinCoalesce) {
          const mergedAction =
            head.action.startsWith('Added player') && logMeta.action.startsWith('Updated player')
              ? logMeta.action.replace(/^Updated player/, 'Added player')
              : logMeta.action;
          nextLog = [
            {
              ...head,
              timestamp: nowIso,
              action: mergedAction.slice(0, 140),
              ...(logMeta.groupKey ? { groupKey: logMeta.groupKey } : {}),
              snapshot: lightSnap,
            },
            ...nextLog.slice(1),
          ];
        } else {
          const entry: ActivityEntry = {
            id: `act-${crypto.randomUUID().slice(0, 8)}`,
            timestamp: nowIso,
            user: actor,
            area: logMeta.area,
            action: logMeta.action.slice(0, 140),
            ...(logMeta.groupKey ? { groupKey: logMeta.groupKey } : {}),
            snapshot: lightSnap,
          };
          nextLog = [entry, ...nextLog]
            .slice(0, MAX_ACTIVITY_ENTRIES)
            .map((item, idx) => {
              if (idx < MAX_REVERTIBLE_SNAPSHOTS) return item;
              const { snapshot: _drop, ...withoutSnap } = item;
              void _drop;
              return withoutSnap;
            });
        }
      }

      const stamped: BoardState = {
        ...updated,
        activityLog: nextLog,
        updatedAt: nowIso,
        updatedBy: clientIdRef.current,
      };
      if (recordHistory) {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), extractSnapshot(prev)]);
        setFuture([]);
      }
      setState(stamped);
      syncRef.current?.pushState(stamped);
      return stamped;
    },
    [],
  );

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const last = prevPast[prevPast.length - 1];
      const currentSnap = extractSnapshot(stateRef.current);
      setFuture((f) => [currentSnap, ...f.slice(0, MAX_HISTORY - 1)]);
      const restored: BoardState = {
        ...stateRef.current,
        ...last,
        updatedAt: new Date().toISOString(),
        updatedBy: clientIdRef.current,
      };
      setState(restored);
      syncRef.current?.pushState(restored);
      showToast('Undid last change');
      return prevPast.slice(0, -1);
    });
  }, [showToast]);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      const currentSnap = extractSnapshot(stateRef.current);
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), currentSnap]);
      const restored: BoardState = {
        ...stateRef.current,
        ...next,
        updatedAt: new Date().toISOString(),
        updatedBy: clientIdRef.current,
      };
      setState(restored);
      syncRef.current?.pushState(restored);
      showToast('Redid change');
      return prevFuture.slice(1);
    });
  }, [showToast]);

  // --- Roster & Teams ---
  const addPlayer = useCallback(
    (input: Omit<Player, 'id'>) => {
      const player: Player = {
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        name: input.name.trim() || 'New Player',
        role: (input.role || 'DPS') as Role,
        teamId: input.teamId ?? null,
        weapon1: input.weapon1 || '',
        weapon2: input.weapon2 || '',
        notes: input.notes || '',
      };
      commit(
        (prev) => ({ ...prev, players: [...prev.players, player] }),
        true,
        { area: 'Roster Sheet', action: `Added player "${player.name}"`, groupKey: `player:${player.id}` },
      );
      return player;
    },
    [commit],
  );

  const addMultiplePlayers = useCallback(
    (players: Player[], teams?: Team[]) => {
      commit(
        (prev) => ({
          ...prev,
          teams: teams ?? prev.teams,
          players: [...prev.players, ...players],
        }),
        true,
        { area: 'Roster Sheet', action: `Added ${players.length} player${players.length === 1 ? '' : 's'}` },
      );
    },
    [commit],
  );

  const updatePlayer = useCallback(
    (id: string, patch: Partial<Omit<Player, 'id'>>) => {
      const currentName = stateRef.current.players.find((p) => p.id === id)?.name || 'player';
      const label = patch.name || currentName;
      commit(
        (prev) => {
          const targetTeamPlaced = Boolean(
            patch.teamId && prev.placements.some((pl) => pl.kind === 'team' && pl.refId === patch.teamId),
          );
          const nextPlacements = prev.placements
            .filter((pl) => !(targetTeamPlaced && pl.kind === 'player' && pl.refId === id))
            .map((pl) =>
              pl.kind === 'player' && pl.refId === id && patch.name
                ? { ...pl, label: patch.name }
                : pl,
            );
          return {
            ...prev,
            players: prev.players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
            placements: nextPlacements,
          };
        },
        true,
        { area: 'Roster Sheet', action: `Updated player "${label}"`, groupKey: `player:${id}` },
      );
    },
    [commit],
  );

  const deletePlayer = useCallback(
    (id: string) => {
      const name = stateRef.current.players.find((p) => p.id === id)?.name || 'player';
      commit(
        (prev) => ({
          ...prev,
          players: prev.players.filter((p) => p.id !== id),
          placements: prev.placements.filter((pl) => !(pl.kind === 'player' && pl.refId === id)),
        }),
        true,
        { area: 'Roster Sheet', action: `Deleted player "${name}"` },
      );
    },
    [commit],
  );

  const duplicatePlayer = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.players.find((p) => p.id === id);
        if (!target) return prev;
        const copy: Player = {
          ...target,
          id: `p-${crypto.randomUUID().slice(0, 8)}`,
          name: `${target.name} (Copy)`,
        };
        const idx = prev.players.findIndex((p) => p.id === id);
        const nextPlayers = [...prev.players];
        nextPlayers.splice(idx + 1, 0, copy);
        return { ...prev, players: nextPlayers };
      });
    },
    [commit],
  );

  const replaceRoster = useCallback(
    (players: Player[], teams: Team[]) => {
      commit((prev) => ({
        ...prev,
        players,
        teams,
        placements: prev.placements.filter((pl) => {
          if (pl.kind === 'enemy_group') return true;
          if (pl.kind === 'player') return players.some((p) => p.id === pl.refId);
          return teams.some((t) => t.id === pl.refId);
        }),
      }));
    },
    [commit],
  );

  const addTeam = useCallback(
    (name?: string) => {
      const currentCount = stateRef.current.teams.length;
      const team: Team = {
        id: `team-${crypto.randomUUID().slice(0, 8)}`,
        name: name?.trim() || `Team ${currentCount + 1}`,
        color: TEAM_COLORS[currentCount % TEAM_COLORS.length],
      };
      commit(
        (prev) => ({ ...prev, teams: [...prev.teams, team] }),
        true,
        { area: 'Roster Sheet', action: `Created team "${team.name}"` },
      );
      return team;
    },
    [commit],
  );

  const renameTeam = useCallback(
    (id: string, name: string) => {
      const clean = name.trim();
      if (!clean) return;
      const prevName = stateRef.current.teams.find((t) => t.id === id)?.name;
      if (prevName === clean) return;
      commit(
        (prev) => ({
          ...prev,
          teams: prev.teams.map((t) => (t.id === id ? { ...t, name: clean } : t)),
          placements: prev.placements.map((pl) =>
            pl.kind === 'team' && pl.refId === id ? { ...pl, label: clean } : pl,
          ),
        }),
        true,
        { area: 'Roster Sheet', action: `Renamed team "${prevName ?? 'Team'}" to "${clean}"`, groupKey: `team:${id}` },
      );
    },
    [commit],
  );

  const deleteTeam = useCallback(
    (id: string) => {
      const name = stateRef.current.teams.find((t) => t.id === id)?.name || 'Team';
      commit(
        (prev) => ({
          ...prev,
          teams: prev.teams.filter((t) => t.id !== id),
          players: prev.players.map((p) => (p.teamId === id ? { ...p, teamId: null } : p)),
          placements: prev.placements.filter((pl) => !(pl.kind === 'team' && pl.refId === id)),
        }),
        true,
        { area: 'Roster Sheet', action: `Deleted team "${name}"` },
      );
    },
    [commit],
  );

  // --- Placements ---
  const placePlayer = useCallback(
    (playerId: string, x?: number, y = 0.5) => {
      const targetX = x ?? (stateRef.current.sidesSwapped ? 0.72 : 0.28);
      const player = stateRef.current.players.find((p) => p.id === playerId);
      const existing = stateRef.current.placements.find(
        (pl) => pl.kind === 'player' && pl.refId === playerId,
      );
      if (existing) {
        commit((prev) => ({
          ...prev,
          placements: prev.placements.map((pl) => (pl.id === existing.id ? { ...pl, x: targetX, y } : pl)),
        }));
        return { ...existing, x: targetX, y };
      }
      const placed: PlacedUnit = {
        id: `pl-${crypto.randomUUID().slice(0, 8)}`,
        kind: 'player',
        refId: playerId,
        label: player?.name ?? 'Player',
        x: targetX,
        y,
      };
      commit((prev) => ({ ...prev, placements: [...prev.placements, placed] }));
      return placed;
    },
    [commit],
  );

  const placeTeam = useCallback(
    (teamId: string, x?: number, y = 0.5) => {
      const targetX = x ?? (stateRef.current.sidesSwapped ? 0.66 : 0.34);
      const team = stateRef.current.teams.find((t) => t.id === teamId);
      const existing = stateRef.current.placements.find(
        (pl) => pl.kind === 'team' && pl.refId === teamId,
      );
      if (existing) {
        commit((prev) => {
          const memberIds = new Set(prev.players.filter((p) => p.teamId === teamId).map((p) => p.id));
          return {
            ...prev,
            placements: prev.placements
              .filter((pl) => !(pl.kind === 'player' && memberIds.has(pl.refId)))
              .map((pl) => (pl.id === existing.id ? { ...pl, x: targetX, y } : pl)),
          };
        });
        return { ...existing, x: targetX, y };
      }
      const placed: PlacedUnit = {
        id: `pl-${crypto.randomUUID().slice(0, 8)}`,
        kind: 'team',
        refId: teamId,
        label: team?.name ?? 'Team',
        x: targetX,
        y,
        shape: 'triangle',
      };
      commit((prev) => {
        const memberIds = new Set(prev.players.filter((p) => p.teamId === teamId).map((p) => p.id));
        return {
          ...prev,
          placements: [
            ...prev.placements.filter((pl) => !(pl.kind === 'player' && memberIds.has(pl.refId))),
            placed,
          ],
        };
      });
      return placed;
    },
    [commit],
  );

  const placeEnemyGroup = useCallback(
    (x: number, y: number) => {
      const placed = createEnemyPlacement(x, y);
      commit((prev) => ({ ...prev, placements: [...prev.placements, placed] }));
      return placed;
    },
    [commit],
  );

  const quickPopulateEnemies = useCallback(() => {
    let added = 0;
    commit((prev) => {
      const presets = getQuickPopulateEnemies(prev.sidesSwapped);
      const missing = presets.filter(
        (preset) => !prev.placements.some((pl) => pl.kind === 'enemy_group' && pl.refId === preset.refId),
      );
      added = missing.length;
      if (missing.length === 0) return prev;
      const toAdd = missing.map((m) => createEnemyPlacement(m.x, m.y, m.refId, m.label));
      return { ...prev, placements: [...prev.placements, ...toAdd] };
    });
    if (added > 0) {
      showToast(`Placed ${added} enemy group${added === 1 ? '' : 's'} of five.`);
    } else {
      showToast('All six enemy groups are already on the map.');
    }
    return added;
  }, [commit, showToast]);

  const movePlacement = useCallback(
    (id: string, x: number, y: number, commitHistory = true) => {
      const cx = Math.max(0.02, Math.min(0.98, x));
      const cy = Math.max(0.02, Math.min(0.98, y));
      commit(
        (prev) => ({
          ...prev,
          placements: prev.placements.map((pl) => (pl.id === id ? { ...pl, x: cx, y: cy } : pl)),
        }),
        commitHistory,
      );
    },
    [commit],
  );

  const setPlacementShape = useCallback(
    (id: string, shape: FormationShape) => {
      commit((prev) => ({
        ...prev,
        placements: prev.placements.map((pl) => (pl.id === id ? { ...pl, shape } : pl)),
      }));
    },
    [commit],
  );

  const splitEnemyMember = useCallback(
    (placementId: string, memberId: string) => {
      commit((prev) => {
        const pl = prev.placements.find((item) => item.id === placementId);
        if (!pl || pl.kind !== 'enemy_group' || !pl.enemyMembers || pl.enemyMembers.length <= 1) return prev;
        const member = pl.enemyMembers.find((m) => m.id === memberId);
        if (!member) return prev;
        const remaining = pl.enemyMembers.filter((m) => m.id !== memberId);
        const marker: TacticalMarker = {
          id: `mk-${crypto.randomUUID().slice(0, 8)}`,
          type: member.role === 'healer' ? 'enemy_healer' : 'enemy_dps',
          x: Math.min(0.96, pl.x + 0.045),
          y: Math.min(0.96, pl.y + 0.045),
        };
        return {
          ...prev,
          placements: prev.placements.map((item) =>
            item.id === placementId ? { ...item, enemyMembers: remaining } : item,
          ),
          markers: [...prev.markers, marker],
        };
      });
      showToast('Split enemy member out as a marker.');
    },
    [commit, showToast],
  );

  const splitTeamPlayerOut = useCallback(
    (placementId: string, playerId: string) => {
      commit((prev) => {
        const pl = prev.placements.find((item) => item.id === placementId);
        const player = prev.players.find((p) => p.id === playerId);
        if (!pl || pl.kind !== 'team' || !player) return prev;
        const nextPlayers = prev.players.map((p) => (p.id === playerId ? { ...p, teamId: null } : p));
        const solo: PlacedUnit = {
          id: `pl-${crypto.randomUUID().slice(0, 8)}`,
          kind: 'player',
          refId: player.id,
          label: player.name,
          x: Math.min(0.96, pl.x + 0.055),
          y: Math.min(0.96, pl.y + 0.05),
        };
        return {
          ...prev,
          players: nextPlayers,
          placements: [...prev.placements, solo],
        };
      });
      showToast('Split player out from team.');
    },
    [commit, showToast],
  );

  const splitTeamIntoSinglePlayers = useCallback(
    (placementId: string) => {
      commit((prev) => {
        const pl = prev.placements.find((item) => item.id === placementId);
        if (!pl || pl.kind !== 'team') return prev;
        const members = prev.players.filter((p) => p.teamId === pl.refId);
        if (members.length === 0) return prev;
        const radius = 0.048;
        const solos: PlacedUnit[] = members.map((m, idx) => {
          const angle = (idx / members.length) * Math.PI * 2 - Math.PI / 2;
          return {
            id: `pl-${crypto.randomUUID().slice(0, 8)}`,
            kind: 'player',
            refId: m.id,
            label: m.name,
            x: Math.max(0.03, Math.min(0.97, pl.x + Math.cos(angle) * radius)),
            y: Math.max(0.03, Math.min(0.97, pl.y + Math.sin(angle) * radius)),
          };
        });
        return {
          ...prev,
          placements: [...prev.placements.filter((item) => item.id !== placementId), ...solos],
        };
      });
      showToast('Split team into individual placed players.');
    },
    [commit, showToast],
  );

  const splitTeamByIdOnMap = useCallback(
    (teamId: string) => {
      const team = stateRef.current.teams.find((t) => t.id === teamId);
      const members = stateRef.current.players.filter((p) => p.teamId === teamId);
      if (!team || members.length === 0) {
        showToast('No members in this team to split.');
        return;
      }
      commit(
        (prev) => {
          const teamPl = prev.placements.find((item) => item.kind === 'team' && item.refId === teamId);
          const centerX = teamPl ? teamPl.x : prev.sidesSwapped ? 0.68 : 0.32;
          const centerY = teamPl ? teamPl.y : 0.5;
          const memberIds = new Set(members.map((m) => m.id));
          const remaining = prev.placements.filter(
            (item) =>
              !(item.kind === 'team' && item.refId === teamId) &&
              !(item.kind === 'player' && memberIds.has(item.refId)),
          );
          const radius = 0.048;
          const solos: PlacedUnit[] = members.map((m, idx) => {
            const angle = (idx / members.length) * Math.PI * 2 - Math.PI / 2;
            return {
              id: `pl-${crypto.randomUUID().slice(0, 8)}`,
              kind: 'player',
              refId: m.id,
              label: m.name,
              x: Math.max(0.03, Math.min(0.97, centerX + Math.cos(angle) * radius)),
              y: Math.max(0.03, Math.min(0.97, centerY + Math.sin(angle) * radius)),
            };
          });
          return { ...prev, placements: [...remaining, ...solos] };
        },
        true,
        { area: 'War Map', action: `Split all ${members.length} players of "${team.name}"` },
      );
      showToast(`Split all ${members.length} players of ${team.name}.`);
    },
    [commit, showToast],
  );

  const compactTeamOnMap = useCallback(
    (teamId: string) => {
      let message = 'Compacted team formation.';
      commit((prev) => {
        const team = prev.teams.find((t) => t.id === teamId);
        if (!team) return prev;
        const existing = prev.placements.find((pl) => pl.kind === 'team' && pl.refId === teamId);
        if (existing) {
          const nextShape: FormationShape = existing.shape === 'compact' ? 'triangle' : 'compact';
          message = nextShape === 'compact' ? `Compacted ${team.name}.` : `Expanded ${team.name}.`;
          return {
            ...prev,
            placements: prev.placements.map((pl) =>
              pl.id === existing.id ? { ...pl, shape: nextShape } : pl,
            ),
          };
        }
        const memberIds = new Set(prev.players.filter((p) => p.teamId === teamId).map((p) => p.id));
        const solos = prev.placements.filter((pl) => pl.kind === 'player' && memberIds.has(pl.refId));
        const avgX =
          solos.length > 0
            ? solos.reduce((acc, s) => acc + s.x, 0) / solos.length
            : prev.sidesSwapped
              ? 0.68
              : 0.32;
        const avgY = solos.length > 0 ? solos.reduce((acc, s) => acc + s.y, 0) / solos.length : 0.5;
        const compacted: PlacedUnit = {
          id: `pl-${crypto.randomUUID().slice(0, 8)}`,
          kind: 'team',
          refId: teamId,
          label: team.name,
          x: avgX,
          y: avgY,
          shape: 'compact',
        };
        const soloIds = new Set(solos.map((s) => s.id));
        message =
          solos.length > 0
            ? `Compacted ${solos.length} placed members of ${team.name}.`
            : `Placed ${team.name} compacted.`;
        return {
          ...prev,
          placements: [...prev.placements.filter((pl) => !soloIds.has(pl.id)), compacted],
        };
      });
      showToast(message);
    },
    [commit, showToast],
  );

  const removePlacement = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        placements: prev.placements.filter((pl) => pl.id !== id),
      }));
    },
    [commit],
  );

  const clearPlacements = useCallback(() => {
    commit(
      (prev) => ({
        ...prev,
        placements: [],
        markers: [],
      }),
      true,
      { area: 'War Map', action: 'Cleared all placements and markers' },
    );
    showToast('Cleared all placements and markers.');
  }, [commit, showToast]);

  // --- Markers ---
  const addMarker = useCallback(
    (type: MarkerType, x: number, y: number, text?: string) => {
      const marker: TacticalMarker = {
        id: `mk-${crypto.randomUUID().slice(0, 8)}`,
        type,
        x: Math.max(0.02, Math.min(0.98, x)),
        y: Math.max(0.02, Math.min(0.98, y)),
        ...(type === 'note'
          ? {
              text: text ?? 'Tactical note...',
              collapsed: false,
              width: DEFAULT_NOTE_STYLE.width,
              height: DEFAULT_NOTE_STYLE.height,
            }
          : {}),
      };
      commit((prev) => ({ ...prev, markers: [...prev.markers, marker] }));
      return marker;
    },
    [commit],
  );

  const updateMarker = useCallback(
    (id: string, patch: Partial<Omit<TacticalMarker, 'id'>>, commitHistory = true) => {
      commit(
        (prev) => ({
          ...prev,
          markers: prev.markers.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        }),
        commitHistory,
      );
    },
    [commit],
  );

  const duplicateMarker = useCallback(
    (id: string): TacticalMarker | null => {
      const target = stateRef.current.markers.find((m) => m.id === id);
      if (!target) return null;
      const copy: TacticalMarker = {
        ...target,
        id: `mk-${crypto.randomUUID().slice(0, 8)}`,
        x: Math.min(0.97, target.x + 0.03),
        y: Math.min(0.97, target.y + 0.03),
      };
      commit((prev) => ({ ...prev, markers: [...prev.markers, copy] }));
      showToast('Duplicated marker.');
      return copy;
    },
    [commit, showToast],
  );

  const removeMarker = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        markers: prev.markers.filter((m) => m.id !== id),
      }));
    },
    [commit],
  );

  // --- Drawings ---
  const addStroke = useCallback(
    (input: Omit<DrawingStroke, 'id'>) => {
      const stroke: DrawingStroke = {
        ...input,
        id: `st-${crypto.randomUUID().slice(0, 8)}`,
      };
      commit((prev) => ({ ...prev, strokes: [...prev.strokes, stroke] }));
      return stroke;
    },
    [commit],
  );

  const updateStroke = useCallback(
    (id: string, patch: Partial<Omit<DrawingStroke, 'id'>>, commitHistory = true) => {
      commit(
        (prev) => ({
          ...prev,
          strokes: prev.strokes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        }),
        commitHistory,
      );
    },
    [commit],
  );

  const removeStroke = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        strokes: prev.strokes.filter((s) => s.id !== id),
      }));
    },
    [commit],
  );

  const clearDrawings = useCallback(() => {
    commit((prev) => ({ ...prev, strokes: [] }));
    showToast('Cleared all drawings.');
  }, [commit, showToast]);

  // --- Objectives / Phase / Map ---
  const toggleObjectiveLayer = useCallback(
    (key: 'bosses' | 'outposts' | 'towers' | 'jungleMobs' | 'trees' | 'geese' | 'showLabels') => {
      commit((prev) => ({
        ...prev,
        objectives: { ...prev.objectives, [key]: !prev.objectives[key] } as ObjectiveLayers,
      }));
    },
    [commit],
  );

  const updateLabelStyle = useCallback(
    (patch: Partial<LabelStyle>) => {
      commit(
        (prev) => ({
          ...prev,
          labelStyle: { ...prev.labelStyle, ...patch },
        }),
        true,
        { area: 'War Map', action: 'Updated map label text style', groupKey: 'label-style' },
      );
    },
    [commit],
  );

  const resetLabelStyle = useCallback(() => {
    commit(
      (prev) => ({
        ...prev,
        labelStyle: { ...DEFAULT_LABEL_STYLE },
      }),
      true,
      { area: 'War Map', action: 'Reset map label text style' },
    );
    showToast('Reset label style to default.');
  }, [commit, showToast]);

  const moveObjectivePoint = useCallback(
    (key: 'blueTree' | 'redTree' | 'blueGoose' | 'redGoose', p: Point, commitHistory = true) => {
      commit(
        (prev) => {
          const nextPoint: Point =
            key === 'blueGoose'
              ? clampGoosePosition('blue', p, prev.sidesSwapped)
              : key === 'redGoose'
                ? clampGoosePosition('red', p, prev.sidesSwapped)
                : { x: Math.max(0.03, Math.min(0.97, p.x)), y: Math.max(0.03, Math.min(0.97, p.y)) };
          return {
            ...prev,
            objectives: { ...prev.objectives, [key]: nextPoint },
          };
        },
        commitHistory,
      );
    },
    [commit],
  );

  const switchSides = useCallback(() => {
    let nextSwapped = false;
    const mirrorX = (x: number) => Number((1 - x).toFixed(4));
    commit(
      (prev) => {
        nextSwapped = !prev.sidesSwapped;
        const o = prev.objectives;
        return {
          ...prev,
          sidesSwapped: nextSwapped,
          placements: prev.placements.map((pl) => ({ ...pl, x: mirrorX(pl.x) })),
          markers: prev.markers.map((m) => ({ ...m, x: mirrorX(m.x) })),
          strokes: prev.strokes.map((s) => ({
            ...s,
            points: s.points.map((pt) => ({ x: mirrorX(pt.x), y: pt.y })),
          })),
          objectives: {
            ...o,
            blueTree: { x: mirrorX(o.blueTree.x), y: o.blueTree.y },
            redTree: { x: mirrorX(o.redTree.x), y: o.redTree.y },
            blueGoose: clampGoosePosition('blue', { x: mirrorX(o.blueGoose.x), y: o.blueGoose.y }, nextSwapped),
            redGoose: clampGoosePosition('red', { x: mirrorX(o.redGoose.x), y: o.redGoose.y }, nextSwapped),
          },
        };
      },
      true,
      { area: 'War Map', action: 'Switched Blue / Red sides' },
    );
    showToast(
      nextSwapped
        ? 'Switched sides: Red (West) ↔ Blue (East)'
        : 'Switched sides: Blue (West) ↔ Red (East)',
    );
  }, [commit, showToast]);

  const setGvgPhase = useCallback(
    (phase: GvgPhase) => {
      commit((prev) => ({ ...prev, gvgPhase: phase }));
    },
    [commit],
  );

  const setMapPreset = useCallback(
    (preset: MapPreset) => {
      commit((prev) => ({ ...prev, mapPreset: preset, customMapDataUrl: null }));
      const label =
        preset === 'war-council'
          ? 'War Council'
          : preset === 'arena-classic'
            ? 'Arena (Classic)'
            : 'Arena (Dark)';
      showToast(`Switched to ${label}.`);
    },
    [commit, showToast],
  );

  const setCustomMap = useCallback(
    (dataUrl: string | null) => {
      if (dataUrl === null) {
        commit((prev) => ({ ...prev, customMapDataUrl: null }));
        showToast('Restored selected arena map.');
        return;
      }
      const safe = sanitizeCustomMapDataUrl(dataUrl);
      if (!safe) {
        showToast('Rejected invalid or oversized map image.');
        return;
      }
      commit((prev) => ({ ...prev, customMapDataUrl: safe }));
      showToast('Custom map uploaded & synced.');
    },
    [commit, showToast],
  );

  // --- Strategy Slots (5) ---
  const saveStrategySlot = useCallback(
    (slot: number, name: string) => {
      commit((prev) => {
        const snapshot = extractSnapshot(prev);
        const entry = {
          slot,
          name: name.trim() || `Strategy ${slot}`,
          updatedAt: new Date().toISOString(),
          snapshot,
        };
        const others = prev.strategySlots.filter((s) => s.slot !== slot);
        return {
          ...prev,
          strategySlots: [...others, entry].sort((a, b) => a.slot - b.slot),
        };
      });
      showToast(`Saved to Slot ${slot}.`);
    },
    [commit, showToast],
  );

  const loadStrategySlot = useCallback(
    (slot: number) => {
      const found = stateRef.current.strategySlots.find((s) => s.slot === slot);
      if (!found) return;
      commit((prev) => ({
        ...prev,
        ...found.snapshot,
      }));
      showToast(`Loaded "${found.name}".`);
    },
    [commit, showToast],
  );

  const deleteStrategySlot = useCallback(
    (slot: number) => {
      commit((prev) => ({
        ...prev,
        strategySlots: prev.strategySlots.filter((s) => s.slot !== slot),
      }));
      showToast(`Cleared Slot ${slot}.`);
    },
    [commit, showToast],
  );

  const resetBoardToDefault = useCallback(() => {
    commit((prev) => ({
      ...createDefaultBoardState(clientIdRef.current),
      strategySlots: prev.strategySlots,
    }));
    showToast('Reset board to starter template.');
  }, [commit, showToast]);

  // --- Custom Pathways & Weapons ---
  const addCustomPathway = useCallback(
    (input: Omit<CustomPathway, 'id'>) => {
      const created: CustomPathway = {
        id: `pw-${crypto.randomUUID().slice(0, 8)}`,
        name: input.name.trim(),
        weapon1: input.weapon1.trim(),
        weapon2: input.weapon2.trim(),
        color: input.color || '#d9a441',
      };
      commit((prev) => ({
        ...prev,
        customPathways: [...prev.customPathways, created],
      }));
      showToast(`Added pathway "${created.name}".`);
      return created;
    },
    [commit, showToast],
  );

  const deleteCustomPathway = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        customPathways: prev.customPathways.filter((p) => p.id !== id),
      }));
      showToast('Removed custom pathway.');
    },
    [commit, showToast],
  );

  const addCustomWeapon = useCallback(
    (rawName: string) => {
      const name = rawName.trim();
      if (!name) return;
      commit((prev) => {
        if (prev.customWeapons.some((w) => w.toLowerCase() === name.toLowerCase())) return prev;
        return {
          ...prev,
          customWeapons: [...prev.customWeapons, name],
        };
      });
      showToast(`Added weapon "${name}".`);
    },
    [commit, showToast],
  );

  const deleteCustomWeapon = useCallback(
    (name: string) => {
      commit((prev) => ({
        ...prev,
        customWeapons: prev.customWeapons.filter((w) => w !== name),
      }));
      showToast('Removed custom weapon.');
    },
    [commit, showToast],
  );

  // --- Bulletin / Guides ---
  const addGuide = useCallback(
    (post: Omit<GuidePost, 'id' | 'updatedAt'>) => {
      const created: GuidePost = {
        ...post,
        id: `guide-${crypto.randomUUID().slice(0, 8)}`,
        updatedAt: new Date().toISOString(),
      };
      commit(
        (prev) => ({
          ...prev,
          guides: [created, ...prev.guides],
        }),
        true,
        { area: 'Guide', action: `Published guide "${created.title}"` },
      );
      showToast(`Published "${created.title}".`);
      return created;
    },
    [commit, showToast],
  );

  const updateGuide = useCallback(
    (id: string, patch: Partial<Omit<GuidePost, 'id'>>) => {
      const title = patch.title || stateRef.current.guides.find((g) => g.id === id)?.title || 'guide';
      commit(
        (prev) => ({
          ...prev,
          guides: prev.guides.map((g) =>
            g.id === id ? { ...g, ...patch, updatedAt: new Date().toISOString() } : g,
          ),
        }),
        true,
        { area: 'Guide', action: `Edited guide "${title}"`, groupKey: `guide:${id}` },
      );
    },
    [commit],
  );

  const deleteGuide = useCallback(
    (id: string) => {
      const title = stateRef.current.guides.find((g) => g.id === id)?.title || 'guide';
      commit(
        (prev) => ({
          ...prev,
          guides: prev.guides.filter((g) => g.id !== id),
        }),
        true,
        { area: 'Guide', action: `Deleted guide "${title}"` },
      );
      showToast('Deleted guide post.');
    },
    [commit, showToast],
  );

  const revertToActivity = useCallback(
    (entryId: string) => {
      const target = stateRef.current.activityLog.find((a) => a.id === entryId);
      if (!target?.snapshot) {
        showToast('No revert snapshot available for this entry.');
        return;
      }
      const timeLabel = new Date(target.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      commit(
        (prev) => ({
          ...prev,
          ...target.snapshot,
          customMapDataUrl: prev.customMapDataUrl,
        }),
        true,
        { area: 'Board', action: `Reverted to version from ${timeLabel}` },
      );
      showToast(`Reverted to version from ${timeLabel}.`);
    },
    [commit, showToast],
  );

  const value = useMemo<BoardContextValue>(
    () => ({
      state,
      clientId: clientIdRef.current,
      userName,
      setUserName,
      peers,
      remoteCursors,
      shareCursor,
      setShareCursor,
      broadcastCursor,
      roomId,
      setRoomId,
      syncStatus,
      syncError,
      peerCount,
      isCloudConfigured: Boolean(getCloudConfig()),
      reconnectSync,
      toast,
      showToast,
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      undo,
      redo,
      addPlayer,
      addMultiplePlayers,
      updatePlayer,
      deletePlayer,
      duplicatePlayer,
      replaceRoster,
      addTeam,
      renameTeam,
      deleteTeam,
      placePlayer,
      placeTeam,
      placeEnemyGroup,
      quickPopulateEnemies,
      movePlacement,
      setPlacementShape,
      splitEnemyMember,
      splitTeamPlayerOut,
      splitTeamIntoSinglePlayers,
      splitTeamByIdOnMap,
      compactTeamOnMap,
      removePlacement,
      clearPlacements,
      addMarker,
      updateMarker,
      duplicateMarker,
      removeMarker,
      addStroke,
      updateStroke,
      removeStroke,
      clearDrawings,
      toggleObjectiveLayer,
      updateLabelStyle,
      resetLabelStyle,
      moveObjectivePoint,
      setGvgPhase,
      setMapPreset,
      switchSides,
      setCustomMap,
      saveStrategySlot,
      loadStrategySlot,
      deleteStrategySlot,
      revertToActivity,
      resetBoardToDefault,
      addCustomPathway,
      deleteCustomPathway,
      addCustomWeapon,
      deleteCustomWeapon,
      addGuide,
      updateGuide,
      deleteGuide,
    }),
    [
      state,
      userName,
      setUserName,
      peers,
      remoteCursors,
      shareCursor,
      setShareCursor,
      broadcastCursor,
      roomId,
      setRoomId,
      syncStatus,
      syncError,
      peerCount,
      reconnectSync,
      toast,
      showToast,
      past.length,
      future.length,
      undo,
      redo,
      addPlayer,
      addMultiplePlayers,
      updatePlayer,
      deletePlayer,
      duplicatePlayer,
      replaceRoster,
      addTeam,
      renameTeam,
      deleteTeam,
      placePlayer,
      placeTeam,
      placeEnemyGroup,
      quickPopulateEnemies,
      movePlacement,
      setPlacementShape,
      splitEnemyMember,
      splitTeamPlayerOut,
      splitTeamIntoSinglePlayers,
      splitTeamByIdOnMap,
      compactTeamOnMap,
      removePlacement,
      clearPlacements,
      addMarker,
      updateMarker,
      duplicateMarker,
      removeMarker,
      addStroke,
      updateStroke,
      removeStroke,
      clearDrawings,
      toggleObjectiveLayer,
      updateLabelStyle,
      resetLabelStyle,
      moveObjectivePoint,
      setGvgPhase,
      setMapPreset,
      switchSides,
      setCustomMap,
      saveStrategySlot,
      loadStrategySlot,
      deleteStrategySlot,
      revertToActivity,
      resetBoardToDefault,
      addCustomPathway,
      deleteCustomPathway,
      addCustomWeapon,
      deleteCustomWeapon,
      addGuide,
      updateGuide,
      deleteGuide,
    ],
  );

  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
};

export function useBoard(): BoardContextValue {
  const ctx = useContext(BoardContext);
  if (!ctx) throw new Error('useBoard must be used inside BoardProvider');
  return ctx;
}
