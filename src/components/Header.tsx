import React, { useState } from 'react';
import { BookOpen, Cloud, History, Link2, Map as MapIcon, Table2, Users } from 'lucide-react';
import { useBoard } from '../context/BoardContext';

export type AppRoute = 'guide' | 'map' | 'roster';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenActivity: () => void;
}

export const Header: React.FC<HeaderProps> = ({ route, onNavigate, onOpenActivity }) => {
  const { state, roomId, setRoomId, syncStatus, peers, clientId, showToast } = useBoard();
  const [roomInput, setRoomInput] = useState(roomId);
  const [peersOpen, setPeersOpen] = useState(false);

  const handleRoomCommit = () => {
    if (roomInput.trim() && roomInput.trim() !== roomId) {
      setRoomId(roomInput.trim());
    } else {
      setRoomInput(roomId);
    }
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
            <circle cx="16" cy="16" r="13.5" stroke="#d9a441" strokeWidth="1.6" strokeOpacity="0.85" />
            <circle cx="16" cy="16" r="9.5" stroke="#d9a441" strokeWidth="0.9" strokeOpacity="0.35" strokeDasharray="2 2" />
            <path d="M16 4.5L19 13.5L27.5 16L19 18.5L16 27.5L13 18.5L4.5 16L13 13.5L16 4.5Z" fill="#d9a441" fillOpacity="0.9" />
            <circle cx="16" cy="16" r="2.2" fill="#131217" />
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
        <label className="room-chip" title="Change board room (anyone with the same room URL shares the exact board)">
          <span>Room:</span>
          <input
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value)}
            onBlur={handleRoomCommit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleRoomCommit();
                (e.target as HTMLInputElement).blur();
              }
            }}
            aria-label="Room ID"
          />
        </label>

        <button type="button" className="btn" onClick={handleCopyShareLink} title="Copy link to share with friends">
          <Link2 size={13} />
          Share Link
        </button>

        <button type="button" className="btn" onClick={onOpenActivity} title="Activity log, revert history, and display name">
          <History size={13} />
          Activity
        </button>

        {/* Online Participants Popover Button */}
        <div className="popover-anchor">
          <button
            type="button"
            className="btn"
            onClick={() => setPeersOpen((v) => !v)}
            title="Show participants currently in this room"
          >
            <Users size={13} />
            <span className="num">{peers.length}</span>
          </button>
          {peersOpen && (
            <div className="popover-menu" style={{ minWidth: 230 }}>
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
          title="Live sync status"
        >
          <span className="sync-dot" />
          <Cloud size={13} />
          <span>{syncLabel}</span>
        </div>
      </div>
    </header>
  );
};
