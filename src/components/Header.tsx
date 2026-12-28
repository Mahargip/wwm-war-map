import React, { useCallback, useState } from 'react';
import { BookOpen, ChevronDown, Cloud, History, Link2, Map as MapIcon, Plus, RefreshCw, Table2, Users } from 'lucide-react';
import { useBoard } from '../context/BoardContext';
import { listAvailableRooms, sanitizeRoomId, type RoomSummary } from '../lib/sync';

export type AppRoute = 'guide' | 'map' | 'roster';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenActivity: () => void;
}

function formatRoomUpdatedAt(iso: string | null): string {
  if (!iso) return 'Default';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const Header: React.FC<HeaderProps> = ({ route, onNavigate, onOpenActivity }) => {
  const { state, roomId, setRoomId, syncStatus, peers, clientId, showToast } = useBoard();
  const [roomsOpen, setRoomsOpen] = useState(false);
  const [rooms, setRooms] = useState<RoomSummary[]>([{ roomId, updatedAt: null }]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [newRoomDraft, setNewRoomDraft] = useState('');
  const [peersOpen, setPeersOpen] = useState(false);

  const refreshRooms = useCallback(async () => {
    setRoomsLoading(true);
    try {
      const list = await listAvailableRooms();
      setRooms(list.some((r) => r.roomId === roomId) ? list : [{ roomId, updatedAt: null }, ...list]);
    } finally {
      setRoomsLoading(false);
    }
  }, [roomId]);

  const handleToggleRooms = () => {
    setPeersOpen(false);
    setRoomsOpen((prev) => {
      const next = !prev;
      if (next) {
        void refreshRooms();
      }
      return next;
    });
  };

  const handleSelectRoom = (targetRoomId: string) => {
    const clean = sanitizeRoomId(targetRoomId);
    if (clean !== roomId) {
      setRoomId(clean);
    }
    setRoomsOpen(false);
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRoomDraft.trim();
    if (!trimmed) return;
    handleSelectRoom(trimmed);
    setNewRoomDraft('');
  };

  const handleCopyShareLink = async () => {
    const url = new URL(window.location.href);
    if (roomId !== 'main') {
      url.searchParams.set('room', roomId);
    } else {
      url.searchParams.delete('room');
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      showToast('Share link copied! Friends open the exact same board.');
    } catch {
      showToast(url.toString());
    }
  };

  const syncLabel =
    syncStatus === 'cloud-connected'
      ? 'Cloud Live'
      : syncStatus === 'syncing'
        ? 'Syncing…'
        : syncStatus === 'connecting'
          ? 'Connecting…'
          : syncStatus === 'error'
            ? 'Cloud Error'
            : 'Local Sync';

  return (
    <header className="global-header">
      <div className="brand-group">
        <div className="brand-lockup" onClick={() => onNavigate('guide')} title="Go to Guide">
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path
              d="M9.5 2.5H22.5L29.5 9.5V22.5L22.5 29.5H9.5L2.5 22.5V9.5Z"
              fill="#211b10"
              stroke="#d9a441"
              strokeWidth="1.8"
            />
            <path
              d="M10.8 5.2H21.2L26.8 10.8V21.2L21.2 26.8H10.8L5.2 21.2V10.8Z"
              stroke="#d9a441"
              strokeOpacity="0.28"
              strokeWidth="0.9"
            />
            <path
              d="M10 9H17.6C20.5 9 22.2 10.6 22.2 13.1C22.2 15 21.1 16.4 19.3 16.9L22.6 23H19.1L16.2 17.4H13.2V23H10V9ZM13.2 11.7V14.7H17.2C18.4 14.7 19 14.1 19 13.2C19 12.2 18.4 11.7 17.2 11.7H13.2Z"
              fill="#f0c975"
            />
          </svg>
          <div className="brand-wordmark">
            <span>ROTI</span>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-tab ${route === 'guide' ? 'active' : ''}`}
            onClick={() => onNavigate('guide')}
          >
            <BookOpen size={14} />
            Guide
            <span className="nav-badge">{state.guides.length}</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${route === 'map' ? 'active' : ''}`}
            onClick={() => onNavigate('map')}
          >
            <MapIcon size={14} />
            War Map
          </button>
          <button
            type="button"
            className={`nav-tab ${route === 'roster' ? 'active' : ''}`}
            onClick={() => onNavigate('roster')}
          >
            <Table2 size={14} />
            Roster Sheet
            <span className="nav-badge">{state.players.length}</span>
          </button>
        </nav>
      </div>

      <div className="header-actions">
        {/* Room Selector Dropdown */}
        <div className="popover-anchor">
          <button
            type="button"
            className="btn"
            onClick={handleToggleRooms}
            title="Select or create a board room"
            aria-expanded={roomsOpen}
            aria-haspopup="listbox"
          >
            <span className="hide-mobile" style={{ color: 'var(--muted)' }}>Room:</span>
            <strong style={{ maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {roomId}
            </strong>
            <ChevronDown size={13} style={{ color: 'var(--muted)' }} />
          </button>
          {roomsOpen && (
            <div className="popover-menu mobile-safe-popover" style={{ minWidth: 260 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong style={{ fontSize: 12 }} className="num">
                  Rooms ({rooms.length})
                </strong>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void refreshRooms()}
                  disabled={roomsLoading}
                  title="Refresh available rooms"
                  aria-label="Refresh available rooms"
                >
                  <RefreshCw size={12} />
                </button>
              </div>

              <div
                role="listbox"
                aria-label="Available rooms"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  maxHeight: 220,
                  overflowY: 'auto',
                  marginBottom: 10,
                }}
              >
                {roomsLoading && rooms.length === 0 ? (
                  <div style={{ padding: '8px 6px', fontSize: 12, color: 'var(--muted)' }}>Loading rooms…</div>
                ) : (
                  rooms.map((r) => {
                    const isActive = r.roomId === roomId;
                    return (
                      <button
                        key={r.roomId}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onClick={() => handleSelectRoom(r.roomId)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          width: '100%',
                          padding: '6px 8px',
                          background: isActive ? 'var(--raised)' : 'transparent',
                          border: 'none',
                          borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                          borderRadius: 4,
                          color: 'var(--text)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontSize: 12.5,
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            minWidth: 0,
                          }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: isActive ? 600 : 400 }}>
                            {r.roomId}
                          </span>
                          {isActive && (
                            <span style={{ fontSize: 10.5, color: 'var(--accent)', fontWeight: 600, flexShrink: 0 }}>
                              Active
                            </span>
                          )}
                        </span>
                        <span className="num" style={{ fontSize: 11, color: 'var(--muted)', flexShrink: 0 }}>
                          {formatRoomUpdatedAt(r.updatedAt)}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleCreateRoom}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  paddingTop: 8,
                  borderTop: '1px solid var(--border)',
                }}
              >
                <input
                  value={newRoomDraft}
                  onChange={(e) => setNewRoomDraft(e.target.value)}
                  placeholder="New room name…"
                  aria-label="New room name"
                  maxLength={48}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: 12.5,
                    background: 'var(--ground)',
                    border: '1px solid var(--control)',
                    borderRadius: 4,
                    color: 'var(--text)',
                    outline: 'none',
                  }}
                />
                <button type="submit" className="btn btn-gold btn-sm" style={{ justifyContent: 'center' }} disabled={!newRoomDraft.trim()}>
                  <Plus size={12} />
                  Join / Create
                </button>
              </form>
            </div>
          )}
        </div>

        <button type="button" className="btn" onClick={handleCopyShareLink} title="Copy link to share with friends">
          <Link2 size={13} />
          <span className="hide-mobile">Share Link</span>
        </button>

        <button type="button" className="btn" onClick={onOpenActivity} title="Activity log, revert history, and display name">
          <History size={13} />
          <span className="hide-mobile">Activity</span>
        </button>

        {/* Online Participants Popover Button */}
        <div className="popover-anchor">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setRoomsOpen(false);
              setPeersOpen((v) => !v);
            }}
            title="Show participants currently in this room"
          >
            <Users size={13} />
            <span className="num">{peers.length}</span>
          </button>
          {peersOpen && (
            <div className="popover-menu mobile-safe-popover" style={{ minWidth: 230 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong style={{ fontSize: 12 }}>In this room ({peers.length})</strong>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setPeersOpen(false);
                    onOpenActivity();
                  }}
                >
                  Edit name
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 220, overflowY: 'auto' }}>
                {peers.map((peer) => {
                  const isMe = peer.clientId === clientId;
                  return (
                    <div
                      key={peer.clientId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '5px 6px',
                        borderRadius: 4,
                        background: isMe ? 'var(--raised)' : 'transparent',
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: 'var(--positive)',
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {peer.name}
                        </span>
                      </span>
                      {isMe && <span style={{ fontSize: 11, color: 'var(--muted)' }}>You</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Read-only Cloud Live status indicator */}
        <div
          className={`sync-pill ${syncStatus}`}
          role="status"
          aria-live="polite"
          title={syncLabel}
        >
          <span className="sync-dot" />
          <Cloud size={13} />
          <span className="hide-mobile">{syncLabel}</span>
        </div>
      </div>
    </header>
  );
};
