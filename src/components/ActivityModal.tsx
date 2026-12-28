import React, { useMemo, useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { useBoard } from '../context/BoardContext';
import type { ActivityArea } from '../types/board';

interface ActivityModalProps {
  onClose: () => void;
}

const AREA_FILTERS: ('ALL' | ActivityArea)[] = ['ALL', 'War Map', 'Roster Sheet', 'Guide', 'Board'];

export const ActivityModal: React.FC<ActivityModalProps> = ({ onClose }) => {
  const { state, userName, setUserName, revertToActivity, showToast } = useBoard();
  const [nameDraft, setNameDraft] = useState(userName);
  const [areaFilter, setAreaFilter] = useState<'ALL' | ActivityArea>('ALL');

  const entries = useMemo(
    () =>
      state.activityLog.filter((item) => areaFilter === 'ALL' || item.area === areaFilter),
    [state.activityLog, areaFilter],
  );

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    setUserName(nameDraft.trim());
    showToast(`Display name updated to ${nameDraft.trim()}.`);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640 }}>
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={16} /> Activity &amp; Settings
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        {/* Display Name Setting */}
        <form
          onSubmit={handleSaveName}
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 8,
            paddingBottom: 14,
            marginBottom: 14,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
              Your display name
            </label>
            <input
              className="input"
              maxLength={32}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Your IGN"
            />
          </div>
          <button type="submit" className="btn btn-gold" style={{ height: 32 }}>
            Save name
          </button>
        </form>

        {/* Live Board Version / Activity Log */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <strong style={{ fontSize: 13 }}>Live change log ({state.activityLog.length}/40)</strong>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
            Latest 20 changes support instant Revert
          </span>
        </div>

        <div className="roster-team-summary" style={{ marginBottom: 12 }}>
          {AREA_FILTERS.map((area) => (
            <button
              key={area}
              type="button"
              className={`team-chip ${areaFilter === area ? 'active' : ''}`}
              onClick={() => setAreaFilter(area)}
            >
              {area === 'ALL' ? 'All' : area}
            </button>
          ))}
        </div>

        <div style={{ maxHeight: 340, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {entries.length === 0 ? (
            <div style={{ padding: '24px 8px', textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>
              No recorded edits in this category yet. Changes made on the War Map, Roster Sheet, or Guide appear here live.
            </div>
          ) : (
            entries.map((entry) => {
              const dt = new Date(entry.timestamp);
              const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              const dateStr = dt.toLocaleDateString();
              return (
                <div
                  key={entry.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '9px 6px',
                    borderBottom: '1px solid var(--rule)',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 2 }}>
                      <strong style={{ fontSize: 12.5, color: 'var(--text)' }}>{entry.user}</strong>
                      <span
                        style={{
                          fontSize: 11,
                          padding: '0 6px',
                          borderRadius: 4,
                          background: 'var(--raised)',
                          color: 'var(--muted)',
                        }}
                      >
                        {entry.area}
                      </span>
                      <span className="num" style={{ fontSize: 11, color: 'var(--faint)' }}>
                        {dateStr} {timeStr}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#d4d6dc' }}>{entry.action}</div>
                  </div>
                  {entry.snapshot ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => revertToActivity(entry.id)}
                      title="Revert board state to this version"
                    >
                      <RotateCcw size={11} /> Revert
                    </button>
                  ) : (
                    <span style={{ fontSize: 11, color: 'var(--faint)' }}>No snapshot</span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
