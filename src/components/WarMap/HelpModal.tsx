import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Keyboard size={18} /> War Map Help &amp; Shortcuts
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5, color: 'var(--text-muted)' }}>
          <div><strong style={{ color: 'var(--text)' }}>Navigate:</strong> Drag empty ground in Select mode to pan. Scroll mouse wheel to zoom.</div>
          <div><strong style={{ color: 'var(--text)' }}>Place units:</strong> Drag players or teams from the left dock onto the battlefield, or click the pin icon.</div>
          <div><strong style={{ color: 'var(--text)' }}>Quick markers:</strong> Right-click anywhere on the map for the instant marker menu, or drag from the right dock.</div>
          <div><strong style={{ color: 'var(--text)' }}>Formations:</strong> Click a placed team or enemy group to switch between <em>Triangle</em>, <em>Round</em>, and <em>Clumped up</em>, or split members out.</div>
          <div><strong style={{ color: 'var(--text)' }}>Custom map:</strong> Use <em>Upload Map</em> in the toolbar to use your own map image — it syncs live to your friends.</div>
          <div><strong style={{ color: 'var(--text)' }}>Roster Sheet:</strong> Switch to the <em>Roster Sheet</em> tab for an Excel-style grid with multi-row copy/paste and <code>.xlsx</code> import/export.</div>
        </div>

        <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--gold-muted)', marginBottom: 8, fontWeight: 700 }}>
            Keyboard Shortcuts
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: '6px 12px', fontSize: 12 }}>
            {[
              ['?', 'Open this help guide'],
              ['O', 'Place an Attack objective marker'],
              ['D', 'Toggle Freehand draw mode'],
              ['Esc', 'Cancel active tool or clear selection'],
              ['Delete / Backspace', 'Remove selected marker, unit, or drawing'],
              ['Ctrl / Cmd + Z', 'Undo'],
              ['Ctrl / Cmd + Shift + Z', 'Redo'],
            ].map(([key, desc]) => (
              <React.Fragment key={key}>
                <code style={{ background: '#0e1118', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 6px', color: 'var(--gold)', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                  {key}
                </code>
                <span style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>{desc}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
