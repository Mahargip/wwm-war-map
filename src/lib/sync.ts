import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { BoardState, CloudConfig, SyncStatus } from '../types/board';

const CLOUD_CONFIG_KEY = 'wwmops_cloud_config';
const LOCAL_BOARD_PREFIX = 'wwmops_board_';

function stripQuotes(value: string): string {
  return value.trim().replace(/^['"]+|['"]+$/g, '').trim();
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
    return parsed.origin;
  } catch {
    return clean.replace(/\/+$/, '');
  }
}

export function hasEnvCloudConfig(): boolean {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  return Boolean(envUrl?.trim() && envKey?.trim());
}

export function getCloudConfigSource(): 'localStorage' | 'env' | 'none' {
  try {
    const saved = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<CloudConfig>;
      if (parsed.supabaseUrl && parsed.supabaseAnonKey) {
        return 'localStorage';
      }
    }
  } catch {
    // ignore storage errors
  }
  return hasEnvCloudConfig() ? 'env' : 'none';
}

export function getCloudConfig(): CloudConfig | null {
  try {
    const saved = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<CloudConfig>;
      if (parsed.supabaseUrl && parsed.supabaseAnonKey) {
        return {
          supabaseUrl: normalizeSupabaseUrl(parsed.supabaseUrl),
          supabaseAnonKey: stripQuotes(parsed.supabaseAnonKey),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (envUrl && envKey) {
    return {
      supabaseUrl: normalizeSupabaseUrl(envUrl),
      supabaseAnonKey: stripQuotes(envKey),
    };
  }
  return null;
}

export function saveCloudConfig(config: CloudConfig | null): void {
  if (!config || !config.supabaseUrl.trim() || !config.supabaseAnonKey.trim()) {
    localStorage.removeItem(CLOUD_CONFIG_KEY);
    return;
  }
  localStorage.setItem(
    CLOUD_CONFIG_KEY,
    JSON.stringify({
      supabaseUrl: normalizeSupabaseUrl(config.supabaseUrl),
      supabaseAnonKey: stripQuotes(config.supabaseAnonKey),
    }),
  );
}

export function readLocalBoard(roomId: string): BoardState | null {
  try {
    const raw = localStorage.getItem(LOCAL_BOARD_PREFIX + roomId);
    if (!raw) return null;
    return JSON.parse(raw) as BoardState;
  } catch {
    return null;
  }
}

export function writeLocalBoard(roomId: string, state: BoardState): void {
  try {
    localStorage.setItem(LOCAL_BOARD_PREFIX + roomId, JSON.stringify(state));
  } catch {
    // quota exceeded (e.g. very large custom map)
  }
}

export interface SyncCallbacks {
  onRemoteState: (state: BoardState) => void;
  onStatusChange: (status: SyncStatus, errorMessage?: string) => void;
  onPeerCountChange: (count: number) => void;
}

export class BoardSyncClient {
  private roomId: string;
  private clientId: string;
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

  constructor(roomId: string, clientId: string, callbacks: SyncCallbacks) {
    this.roomId = roomId;
    this.clientId = clientId;
    this.callbacks = callbacks;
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
      this.callbacks.onPeerCountChange(1);
      return readLocalBoard(this.roomId) ?? initialFallback;
    }

    this.callbacks.onStatusChange('connecting');
    try {
      this.supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        realtime: { params: { eventsPerSecond: 12 } },
      });

      // Fetch current room row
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
        // Seed the room row so friends opening the link immediately get the same state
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

      // Also attach local BroadcastChannel for instant multi-tab sync on same PC
      this.setupLocalBroadcast();

      // Subscribe to Supabase Realtime (Broadcast + Postgres Changes + Presence)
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
        const state = ch.presenceState();
        const count = Object.keys(state).length;
        this.callbacks.onPeerCountChange(Math.max(1, count));
      });

      ch.subscribe(async (status) => {
        if (this.disposed) return;
        if (status === 'SUBSCRIBED') {
          await ch.track({ online_at: new Date().toISOString() });
          this.callbacks.onStatusChange('cloud-connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          this.callbacks.onStatusChange('error', 'Realtime channel disconnected');
        }
      });

      this.channel = ch;

      // Lightweight 3s polling fallback while tab is visible (guarantees sync even if WebSockets drop)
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
      this.callbacks.onPeerCountChange(1);
      return readLocalBoard(this.roomId) ?? initialFallback;
    }
  }

  private setupLocalBroadcast(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    if (this.broadcastChannel) return;
    this.broadcastChannel = new BroadcastChannel(`wwmops_sync_${this.roomId}`);
    this.broadcastChannel.onmessage = (event) => {
      const next = event.data as BoardState | undefined;
      if (next && next.updatedBy !== this.clientId) {
        this.callbacks.onRemoteState(next);
      }
    };
  }

  pushState(state: BoardState): void {
    this.lastSyncedUpdatedAt = state.updatedAt;
    writeLocalBoard(this.roomId, state);
    this.broadcastChannel?.postMessage(state);

    if (!this.supabase || !this.channel) return;

    // Broadcast full state immediately only if under safe frame size (< 150 KB)
    try {
      const serialized = JSON.stringify(state);
      if (serialized.length < 150_000) {
        void this.channel.send({
          type: 'broadcast',
          event: 'board-update',
          payload: { state },
        });
      }
    } catch {
      // fallback to DB upsert + ping below
    }

    // Debounce Postgres persistence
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
        // Always ping peers once persisted so large payloads / missed frames pull the latest row
        void this.channel?.send({
          type: 'broadcast',
          event: 'board-update',
          payload: { ping: true, updatedAt: state.updatedAt, updatedBy: this.clientId },
        });
      }
    }, 200);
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
