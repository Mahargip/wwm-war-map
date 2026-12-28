import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  HelpCircle,
  Image as ImageIcon,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react';
import { useBoard } from '../context/BoardContext';
import { MAP_PRESETS } from '../lib/defaultState';
import { RosterSidebar } from '../components/WarMap/RosterSidebar';
import { BattlefieldCanvas } from '../components/WarMap/BattlefieldCanvas';
import { ToolsSidebar } from '../components/WarMap/ToolsSidebar';
import { JungleTimer } from '../components/WarMap/JungleTimer';
import { HelpModal } from '../components/WarMap/HelpModal';
import type { MarkerType, SelectionState, ToolMode } from '../types/board';

interface WarMapPageProps {
  onOpenRosterSheet: () => void;
}

export const WarMapPage: React.FC<WarMapPageProps> = ({ onOpenRosterSheet }) => {
  const {
    state,
    shareCursor,
    setShareCursor,
    canUndo,
    canRedo,
    undo,
    redo,
    addMarker,
    removePlacement,
    removeMarker,
    removeStroke,
    setMapPreset,
    switchSides,
    setCustomMap,
    saveStrategySlot,
    loadStrategySlot,
    deleteStrategySlot,
    showToast,
  } = useBoard();

  const [tool, setTool] = useState<ToolMode>('select');
  const [activeMarker, setActiveMarker] = useState<MarkerType>('attack');
  const [inkColor, setInkColor] = useState('#ffcf70');
  const [inkWidth, setInkWidth] = useState(3);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showRoleRadius, setShowRoleRadius] = useState(true);
  const [showHoverCards, setShowHoverCards] = useState(true);
  const [showRemoteCursors, setShowRemoteCursors] = useState(true);
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [slotsOpen, setSlotsOpen] = useState(false);
  const [slotNameDraft, setSlotNameDraft] = useState('');
  const [mobileDrawer, setMobileDrawer] = useState<null | 'roster' | 'tools'>(null);
  const mapUploadRef = useRef<HTMLInputElement>(null);

  // Global keyboard shortcuts for Roti War Map
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (inInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setHelpOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'd') {
        setTool((prev) => (prev === 'freehand' ? 'select' : 'freehand'));
      } else if (e.key.toLowerCase() === 'o') {
        const created = addMarker('attack', 0.5, 0.5);
        setSelection({ kind: 'marker', id: created.id });
        showToast('Placed Attack objective marker.');
      } else if (e.key === 'Escape') {
        setTool('select');
        setSelection(null);
        setHelpOpen(false);
        setSlotsOpen(false);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selection) {
        e.preventDefault();
        if (selection.kind === 'placement') removePlacement(selection.id);
        if (selection.kind === 'marker') removeMarker(selection.id);
        if (selection.kind === 'stroke') removeStroke(selection.id);
        setSelection(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, addMarker, removePlacement, removeMarker, removeStroke, selection, showToast]);

  const handleUploadCustomMap = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      showToast('Map image too large. Maximum allowed size is 8 MB.');
      e.target.value = '';
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please upload a JPG, PNG, or WebP map image.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1440;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let quality = 0.8;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 350_000 && quality > 0.3) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 450_000) {
          showToast('Compressed image still exceeds cloud sync limit (350 KB).');
          return;
        }
        setCustomMap(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="war-map-page">
      <div className="map-toolbar">
        <div className="toolbar-group">
          <span className="toolbar-title">War Map</span>
          <button type="button" className="btn btn-icon" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            <Undo2 size={14} />
          </button>
          <button type="button" className="btn btn-icon" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
            <Redo2 size={14} />
          </button>
          <div className="zoom-group">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))} title="Zoom out">
              <Minus size={13} />
            </button>
            <span className="zoom-readout">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.15).toFixed(2))))} title="Zoom in">
              <Plus size={13} />
            </button>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            title="Reset zoom and pan"
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>

        <div className="toolbar-group">
          <div
            className="preset-tabs"
            role="group"
            aria-label="Map style switcher"
          >
            {MAP_PRESETS.map((preset) => {
              const isActive = !state.customMapDataUrl && state.mapPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-tab ${isActive ? 'active' : ''}`}
                  onClick={() => setMapPreset(preset.id)}
                  title={`Switch map to ${preset.label}`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className={`btn btn-sm ${shareCursor ? 'btn-active' : ''}`}
            onClick={() => setShareCursor(!shareCursor)}
            aria-pressed={shareCursor}
            title="Broadcast your named cursor live on the War Map (~10 updates/sec while moving)"
          >
            <MousePointer2 size={13} />
            {shareCursor ? 'Sharing Cursor' : 'Share Cursor'}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={switchSides}
            title="Switch Blue & Red sides (mirrors units, markers, and drawings)"
          >
            <ArrowLeftRight size={13} />
            <span style={{ color: state.sidesSwapped ? '#ff7c7c' : '#78b8ff', fontWeight: 600 }}>
              {state.sidesSwapped ? 'Red' : 'Blue'}
            </span>
            <span style={{ color: 'var(--text-dim)' }}>⇄</span>
            <span style={{ color: state.sidesSwapped ? '#78b8ff' : '#ff7c7c', fontWeight: 600 }}>
              {state.sidesSwapped ? 'Blue' : 'Red'}
            </span>
          </button>

          <input
            ref={mapUploadRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleUploadCustomMap}
          />
          <button type="button" className="btn btn-sm" onClick={() => mapUploadRef.current?.click()}>
            <ImageIcon size={13} /> Upload Map
          </button>
          {state.customMapDataUrl && (
            <button type="button" className="btn btn-sm btn-danger" onClick={() => setCustomMap(null)}>
              Reset Map
            </button>
          )}

          {/* 5 Saved Strategy Slots */}
          <div className="popover-anchor">
            <button type="button" className="btn btn-sm btn-gold" onClick={() => setSlotsOpen((v) => !v)}>
              <Bookmark size={13} /> Saved strategies ({state.strategySlots.length}/5)
            </button>
            {slotsOpen && (
              <div className="popover-menu">
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>
                  Strategy slots (synced)
                </div>
                <input
                  className="input"
                  placeholder="Optional label before saving…"
                  value={slotNameDraft}
                  onChange={(e) => setSlotNameDraft(e.target.value)}
                  style={{ marginBottom: 8 }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((slot) => {
                    const entry = state.strategySlots.find((s) => s.slot === slot);
                    return (
                      <div
                        key={slot}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                          padding: '6px 8px',
                          borderRadius: 6,
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            Slot {slot}: {entry ? entry.name : <span style={{ color: 'var(--text-dim)', fontWeight: 400 }}>Empty</span>}
                          </div>
                          {entry && (
                            <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>
                              {new Date(entry.updatedAt).toLocaleString()}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            saveStrategySlot(slot, slotNameDraft || entry?.name || `Strategy ${slot}`);
                            setSlotNameDraft('');
                          }}
                          title="Save current board to slot"
                        >
                          <Save size={11} />
                        </button>
                        {entry && (
                          <>
                            <button type="button" className="btn btn-sm btn-gold" onClick={() => loadStrategySlot(slot)}>
                              Load
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              style={{ padding: '3px 5px' }}
                              onClick={() => deleteStrategySlot(slot)}
                              title="Clear slot"
                            >
                              <Trash2 size={11} />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button type="button" className="btn btn-sm" onClick={() => setHelpOpen(true)}>
            <HelpCircle size={13} /> Help
          </button>
        </div>
      </div>

      <main className="map-workspace">
        {mobileDrawer !== null && (
          <div className="mobile-drawer-backdrop" onClick={() => setMobileDrawer(null)} />
        )}
        <RosterSidebar
          onOpenRosterSheet={onOpenRosterSheet}
          mobileOpen={mobileDrawer === 'roster'}
          onMobileClose={() => setMobileDrawer(null)}
        />
        <BattlefieldCanvas
          tool={tool}
          setTool={setTool}
          activeMarker={activeMarker}
          inkColor={inkColor}
          inkWidth={inkWidth}
          zoom={zoom}
          setZoom={setZoom}
          pan={pan}
          setPan={setPan}
          showRoleRadius={showRoleRadius}
          showHoverCards={showHoverCards}
          showRemoteCursors={showRemoteCursors}
          selection={selection}
          setSelection={setSelection}
        />
        <ToolsSidebar
          tool={tool}
          setTool={setTool}
          activeMarker={activeMarker}
          setActiveMarker={setActiveMarker}
          inkColor={inkColor}
          setInkColor={setInkColor}
          inkWidth={inkWidth}
          setInkWidth={setInkWidth}
          showRoleRadius={showRoleRadius}
          setShowRoleRadius={setShowRoleRadius}
          showHoverCards={showHoverCards}
          setShowHoverCards={setShowHoverCards}
          showRemoteCursors={showRemoteCursors}
          setShowRemoteCursors={setShowRemoteCursors}
          selection={selection}
          setSelection={setSelection}
          timerOpen={timerOpen}
          onToggleTimer={() => setTimerOpen((v) => !v)}
          mobileOpen={mobileDrawer === 'tools'}
          onMobileClose={() => setMobileDrawer(null)}
        />
      </main>

      <div className="mobile-map-bar" aria-label="Mobile map actions">
        <button
          type="button"
          className={`btn ${mobileDrawer === 'roster' ? 'btn-active' : ''}`}
          style={{ flex: 1, height: 34 }}
          onClick={() => setMobileDrawer((d) => (d === 'roster' ? null : 'roster'))}
        >
          <Users size={14} /> Teams ({state.players.length})
        </button>
        <button
          type="button"
          className={`btn ${mobileDrawer === 'tools' ? 'btn-active' : ''}`}
          style={{ flex: 1, height: 34, position: 'relative' }}
          onClick={() => setMobileDrawer((d) => (d === 'tools' ? null : 'tools'))}
        >
          <SlidersHorizontal size={14} /> Map Tools
          {selection && (
            <span
              aria-hidden="true"
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: 'var(--accent)',
                marginLeft: 2,
              }}
            />
          )}
        </button>
        {selection && (
          <button
            type="button"
            className="btn btn-danger btn-icon"
            style={{ width: 34, height: 34 }}
            aria-label="Remove selected"
            onClick={() => {
              if (selection.kind === 'placement') removePlacement(selection.id);
              if (selection.kind === 'marker') removeMarker(selection.id);
              if (selection.kind === 'stroke') removeStroke(selection.id);
              setSelection(null);
            }}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>

      {timerOpen && <JungleTimer onClose={() => setTimerOpen(false)} />}
      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
    </div>
  );
};
