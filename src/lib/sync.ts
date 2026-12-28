import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { BoardState, CloudConfig, OnlinePeer, SyncStatus } from '../types/board';

const LOCAL_BOARD_PREFIX = 'wwmops_board_';
const MAX_PAYLOAD_BYTES = 900_000; // Stay safely under DB 1 MB cap
const MAX_BROADCAST_BYTES = 150_000; // Stay safely under Realtime frame limit
const DB_DEBOUNCE_MS = 350;

function stripQuotes(value: string): string {
  return value.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

export function sanitizeRoomId(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/^[^a-z0-9]+/, '')
    .slice(0, 48);
  return clean || 'main';
}

export function normalizeSupabaseUrl(raw: string): string {
  const clean = stripQuotes(raw);
  if (!clean) return '';
  if (/^[a-z0-9]{15,30}$/i.test(clean)) {
    return `https://${clean}.supabase.co`;
  }
  const withProtocol = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.hostname.endsWith('supabase.com')) {
      const match = parsed.pathname.match(/\/dashboard\/project\/([a-z0-9-]+)/i);
      if (match?.[1]) {
        return `https://${match[1]}.supabase.co`;
      }
    }
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

/**
 * Cloud credentials come strictly from build-time environment variables
 * (cannot be hijacked or redirected via localStorage).
 */
export function getCloudConfig(): CloudConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!envUrl || !envKey) return null;
  const normalized = normalizeSupabaseUrl(envUrl);
  const key = stripQuotes(envKey);
  if (!normalized || !key) return null;
  return {
    supabaseUrl: normalized,
    supabaseAnonKey: key,
  };
}

export function readLocalBoard(roomId: string): BoardState | null {
  try {
    const raw = localStorage.getItem(LOCAL_BOARD_PREFIX + sanitizeRoomId(roomId));
    if (!raw || raw.length > MAX_PAYLOAD_BYTES * 2) return null;
    return JSON.parse(raw) as BoardState;
  } catch {
    return null;
  }
}

export function writeLocalBoard(roomId: string, state: BoardState): void {
  try {
    const serialized = JSON.stringify(state);
    if (serialized.length > MAX_PAYLOAD_BYTES * 2) return;
    localStorage.setItem(LOCAL_BOARD_PREFIX + sanitizeRoomId(roomId), serialized);
  } catch {
    // quota exceeded
  }
}

export interface RoomSummary {
  roomId: string;
  updatedAt: string | null;
}

function readLocalRoomSummaries(): RoomSummary[] {
  const byId = new Map<string, string | null>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(LOCAL_BOARD_PREFIX)) continue;
      const roomId = sanitizeRoomId(key.slice(LOCAL_BOARD_PREFIX.length));
      let updatedAt: string | null = null;
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as { updatedAt?: string };
          if (typeof parsed.updatedAt === 'string') {
            updatedAt = parsed.updatedAt;
          }
        }
      } catch {
        // ignore malformed local entry
      }
      if (!byId.has(roomId)) {
        byId.set(roomId, updatedAt);
      }
    }
  } catch {
    // ignore storage access issues
  }
  if (!byId.has('main')) {
    byId.set('main', null);
  }
  return Array.from(byId.entries())
    .map(([roomId, updatedAt]) => ({ roomId, updatedAt }))
    .sort((a, b) => {
      if (a.updatedAt && b.updatedAt) return b.updatedAt.localeCompare(a.updatedAt);
      if (a.updatedAt) return -1;
      if (b.updatedAt) return 1;
      return a.roomId.localeCompare(b.roomId);
    });
}

export async function listAvailableRooms(): Promise<RoomSummary[]> {
  const config = getCloudConfig();
  if (!config) {
    return readLocalRoomSummaries();
  }

  try {
    const client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client
      .from('war_boards')
      .select('room_id, updated_at')
      .order('updated_at', { ascending: false })
      .limit(50);

    if (error || !data) {
      return readLocalRoomSummaries();
    }

    const seen = new Set<string>();
    const rooms: RoomSummary[] = [];
    for (const row of data as Array<{ room_id?: string; updated_at?: string | null }>) {
      if (!row.room_id) continue;
      const cleanId = sanitizeRoomId(row.room_id);
      if (seen.has(cleanId)) continue;
      seen.add(cleanId);
      rooms.push({
        roomId: cleanId,
        updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
      });
    }
    if (!seen.has('main')) {
      rooms.push({ roomId: 'main', updatedAt: null });
    }
    return rooms;
  } catch {
    return readLocalRoomSummaries();
  }
}

export type CursorBroadcastMessage =
  | { clientId: string; name: string; x: number; y: number }
  | { clientId: string; hidden: true };

export interface SyncCallbacks {
  onRemoteState: (state: BoardState) => void;
  onStatusChange: (status: SyncStatus, errorMessage?: string) => void;
  onPeersChange: (peers: OnlinePeer[]) => void;
  onRemoteCursor?: (msg: CursorBroadcastMessage) => void;
}

export class BoardSyncClient {
  private roomId: string;
  private clientId: string;
  private userName: string;
  private joinedAt: string;
  private callbacks: SyncCallbacks;
  private supabase: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  private broadcastChannel: BroadcastChannel | null = null;
  private saveTimer: number | null = null;
  private pollTimer: number | null = null;
  private visibilityHandler: (() => void) | null = null;
  private lastSyncedUpdatedAt: string | null = null;
  private isFetchingLatest = false;
  private disposed = false;

  constructor(roomId: string, clientId: string, userName: string, callbacks: SyncCallbacks) {
    this.roomId = sanitizeRoomId(roomId);
    this.clientId = clientId;
    this.userName = userName || 'Guest';
    this.joinedAt = new Date().toISOString();
    this.callbacks = callbacks;
  }

  private emitSelfOnly(): void {
    this.callbacks.onPeersChange([
      { clientId: this.clientId, name: this.userName || 'Guest', joinedAt: this.joinedAt },
    ]);
  }

  updatePresenceName(name: string): void {
    this.userName = name.trim().slice(0, 32) || 'Guest';
    if (this.channel) {
      void this.channel.track({ name: this.userName, online_at: this.joinedAt });
    } else {
      this.emitSelfOnly();
    }
  }

  private async fetchLatestIfNewer(): Promise<void> {
    if (!this.supabase || this.disposed || this.isFetchingLatest) return;
    this.isFetchingLatest = true;
    try {
      const { data: meta, error: metaErr } = await this.supabase
        .from('war_boards')
        .select('updated_at, updated_by')
        .eq('room_id', this.roomId)
        .maybeSingle();

      if (metaErr || !meta || this.disposed) return;

      const remoteUpdatedAt = meta.updated_at as string | undefined;
      const remoteUpdatedBy = meta.updated_by as string | undefined;
      if (!remoteUpdatedAt || remoteUpdatedAt === this.lastSyncedUpdatedAt) return;
      if (remoteUpdatedBy === this.clientId) {
        this.lastSyncedUpdatedAt = remoteUpdatedAt;
        return;
      }

      const { data: full, error: fullErr } = await this.supabase
        .from('war_boards')
        .select('state, updated_at')
        .eq('room_id', this.roomId)
        .maybeSingle();

      if (fullErr || !full?.state || this.disposed) return;

      const nextState = full.state as BoardState;
      this.lastSyncedUpdatedAt = (full.updated_at as string) || nextState.updatedAt || remoteUpdatedAt;
      writeLocalBoard(this.roomId, nextState);
      this.callbacks.onRemoteState(nextState);
    } finally {
      this.isFetchingLatest = false;
    }
  }

  async connect(initialFallback: BoardState): Promise<BoardState> {
    const config = getCloudConfig();
    if (!config) {
      this.setupLocalBroadcast();
      this.callbacks.onStatusChange('local');
      this.emitSelfOnly();
      return readLocalBoard(this.roomId) ?? initialFallback;
    }

    this.callbacks.onStatusChange('connecting');
    try {
      this.supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        realtime: { params: { eventsPerSecond: 10 } },
      });

      const { data, error } = await this.supabase
        .from('war_boards')
        .select('state, updated_at, updated_by')
        .eq('room_id', this.roomId)
        .maybeSingle();

      if (error) {
        throw new Error(error.message);
      }

      let resolvedState = readLocalBoard(this.roomId) ?? initialFallback;
      if (data && data.state) {
        resolvedState = data.state as BoardState;
        this.lastSyncedUpdatedAt = (data.updated_at as string) || resolvedState.updatedAt || null;
        writeLocalBoard(this.roomId, resolvedState);
      } else {
        const { error: upsertErr } = await this.supabase.from('war_boards').upsert({
          room_id: this.roomId,
          state: resolvedState,
          updated_at: resolvedState.updatedAt,
          updated_by: this.clientId,
        });
        if (upsertErr) {
          throw new Error(upsertErr.message);
        }
        this.lastSyncedUpdatedAt = resolvedState.updatedAt;
      }

      if (this.disposed) return resolvedState;

      this.setupLocalBroadcast();

      const ch = this.supabase.channel(`room:${this.roomId}`, {
        config: {
          broadcast: { self: false },
          presence: { key: this.clientId },
        },
      });

      ch.on('broadcast', { event: 'board-update' }, (payload) => {
        const body = payload.payload as
          | { state?: BoardState; ping?: boolean; updatedAt?: string; updatedBy?: string }
          | undefined;
        if (!body) return;
        if (body.ping) {
          if (body.updatedBy !== this.clientId && body.updatedAt !== this.lastSyncedUpdatedAt) {
            void this.fetchLatestIfNewer();
          }
          return;
        }
        const next = body.state;
        if (next && next.updatedBy !== this.clientId) {
          this.lastSyncedUpdatedAt = next.updatedAt;
          writeLocalBoard(this.roomId, next);
          this.callbacks.onRemoteState(next);
        }
      });

      ch.on('broadcast', { event: 'cursor-move' }, (payload) => {
        const body = payload.payload as
          | { clientId?: unknown; name?: unknown; x?: unknown; y?: unknown; hidden?: unknown }
          | undefined;
        if (!body || typeof body.clientId !== 'string' || !body.clientId || body.clientId === this.clientId) {
          return;
        }
        if (body.hidden === true) {
          this.callbacks.onRemoteCursor?.({ clientId: body.clientId, hidden: true });
          return;
        }
        if (
          typeof body.x === 'number' &&
          Number.isFinite(body.x) &&
          typeof body.y === 'number' &&
          Number.isFinite(body.y)
        ) {
          this.callbacks.onRemoteCursor?.({
            clientId: body.clientId,
            name: typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 32) : 'Guest',
            x: Math.max(0, Math.min(1, body.x)),
            y: Math.max(0, Math.min(1, body.y)),
          });
        }
      });

      ch.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'war_boards', filter: `room_id=eq.${this.roomId}` },
        (payload) => {
          const row = payload.new as { state?: BoardState; updated_at?: string; updated_by?: string } | undefined;
          if (row?.state && row.updated_by !== this.clientId) {
            this.lastSyncedUpdatedAt = row.updated_at || row.state.updatedAt;
            writeLocalBoard(this.roomId, row.state);
            this.callbacks.onRemoteState(row.state);
          }
        },
      );

      ch.on('presence', { event: 'sync' }, () => {
        const presence = ch.presenceState();
        const peers: OnlinePeer[] = [];
        for (const [key, metas] of Object.entries(presence)) {
          const latest = Array.isArray(metas) && metas.length > 0 ? (metas[metas.length - 1] as { name?: string; online_at?: string }) : {};
          peers.push({
            clientId: key,
            name: typeof latest.name === 'string' && latest.name.trim() ? latest.name.trim().slice(0, 32) : 'Guest',
            joinedAt: typeof latest.online_at === 'string' ? latest.online_at : this.joinedAt,
          });
        }
        if (!peers.some((p) => p.clientId === this.clientId)) {
          peers.push({ clientId: this.clientId, name: this.userName, joinedAt: this.joinedAt });
        }
        this.callbacks.onPeersChange(peers);
      });

      ch.subscribe(async (status) => {
        if (this.disposed) return;
        if (status === 'SUBSCRIBED') {
          await ch.track({ name: this.userName, online_at: this.joinedAt });
          this.callbacks.onStatusChange('cloud-connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          this.callbacks.onStatusChange('error', 'Realtime channel disconnected');
        }
      });

      this.channel = ch;

      if (this.pollTimer !== null) {
        window.clearInterval(this.pollTimer);
      }
      this.pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void this.fetchLatestIfNewer();
        }
      }, 3000);

      this.visibilityHandler = () => {
        if (document.visibilityState === 'visible') {
          void this.fetchLatestIfNewer();
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);

      return resolvedState;
    } catch (err) {
      this.setupLocalBroadcast();
      const msg = err instanceof Error ? err.message : 'Unable to connect to Supabase';
      this.callbacks.onStatusChange('error', msg);
      this.emitSelfOnly();
      return readLocalBoard(this.roomId) ?? initialFallback;
    }
  }

  private setupLocalBroadcast(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    if (this.broadcastChannel) return;
    this.broadcastChannel = new BroadcastChannel(`wwmops_sync_${this.roomId}`);
    this.broadcastChannel.onmessage = (event) => {
      const data = event.data as unknown;
      if (data && typeof data === 'object' && '__cursor' in data) {
        const body = data as { clientId?: unknown; name?: unknown; x?: unknown; y?: unknown; hidden?: unknown };
        if (typeof body.clientId !== 'string' || !body.clientId || body.clientId === this.clientId) return;
        if (body.hidden === true) {
          this.callbacks.onRemoteCursor?.({ clientId: body.clientId, hidden: true });
          return;
        }
        if (
          typeof body.x === 'number' &&
          Number.isFinite(body.x) &&
          typeof body.y === 'number' &&
          Number.isFinite(body.y)
        ) {
          this.callbacks.onRemoteCursor?.({
            clientId: body.clientId,
            name: typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 32) : 'Guest',
            x: Math.max(0, Math.min(1, body.x)),
            y: Math.max(0, Math.min(1, body.y)),
          });
        }
        return;
      }
      const next = data as BoardState | undefined;
      if (next && next.updatedBy !== this.clientId) {
        this.callbacks.onRemoteState(next);
      }
    };
  }

  sendCursor(pos: { x: number; y: number } | null): void {
    const payload: CursorBroadcastMessage = pos
      ? {
          clientId: this.clientId,
          name: this.userName || 'Guest',
          x: Number(Math.max(0, Math.min(1, pos.x)).toFixed(4)),
          y: Number(Math.max(0, Math.min(1, pos.y)).toFixed(4)),
        }
      : { clientId: this.clientId, hidden: true };

    this.broadcastChannel?.postMessage({ __cursor: true, ...payload });
    if (this.channel) {
      void this.channel.send({
        type: 'broadcast',
        event: 'cursor-move',
        payload,
      });
    }
  }

  pushState(state: BoardState): void {
    let serialized = '';
    try {
      serialized = JSON.stringify(state);
    } catch {
      return;
    }

    if (serialized.length > MAX_PAYLOAD_BYTES) {
      this.callbacks.onStatusChange('error', 'Board size limit exceeded (max 900 KB).');
      return;
    }

    this.lastSyncedUpdatedAt = state.updatedAt;
    writeLocalBoard(this.roomId, state);
    this.broadcastChannel?.postMessage(state);

    if (!this.supabase || !this.channel) return;

    if (serialized.length < MAX_BROADCAST_BYTES) {
      void this.channel.send({
        type: 'broadcast',
        event: 'board-update',
        payload: { state },
      });
    }

    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
    }
    this.callbacks.onStatusChange('syncing');
    this.saveTimer = window.setTimeout(async () => {
      if (!this.supabase || this.disposed) return;
      const { error } = await this.supabase.from('war_boards').upsert({
        room_id: this.roomId,
        state,
        updated_at: state.updatedAt,
        updated_by: this.clientId,
      });
      if (this.disposed) return;
      if (error) {
        this.callbacks.onStatusChange('error', error.message);
      } else {
        this.callbacks.onStatusChange('cloud-connected');
        void this.channel?.send({
          type: 'broadcast',
          event: 'board-update',
          payload: { ping: true, updatedAt: state.updatedAt, updatedBy: this.clientId },
        });
      }
    }, DB_DEBOUNCE_MS);
  }

  dispose(): void {
    this.disposed = true;
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (this.channel || this.broadcastChannel) {
      this.sendCursor(null);
    }
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
    if (this.channel && this.supabase) {
      void this.supabase.removeChannel(this.channel);
      this.channel = null;
    }
    this.supabase = null;
  }
}
