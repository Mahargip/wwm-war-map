import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  Minus,
  MousePointer2,
  MoveUpRight,
  Pencil,
  Plus,
  Timer,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useBoard } from '../../context/BoardContext';
import { DEFAULT_NOTE_STYLE, MARKER_CATALOG, NOTE_THEME_PRESETS } from '../../lib/defaultState';
import { getMarkerSvgDataUrl } from '../../lib/mapIcons';
import type { FormationShape, GvgPhase, MarkerType, SelectionState, ToolMode } from '../../types/board';

const PHASES: GvgPhase[] = [0, 5, 10, 15, 20, 25];

interface ToolsSidebarProps {
  tool: ToolMode;
  setTool: (t: ToolMode) => void;
  activeMarker: MarkerType;
  setActiveMarker: (m: MarkerType) => void;
  inkColor: string;
  setInkColor: (c: string) => void;
  inkWidth: number;
  setInkWidth: (w: number) => void;
  showRoleRadius: boolean;
  setShowRoleRadius: (v: boolean) => void;
  showHoverCards: boolean;
  setShowHoverCards: (v: boolean) => void;
  showRemoteCursors: boolean;
  setShowRemoteCursors: (v: boolean) => void;
  selection: SelectionState | null;
  setSelection: (s: SelectionState | null) => void;
  timerOpen: boolean;
  onToggleTimer: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const ToolsSidebar: React.FC<ToolsSidebarProps> = ({
  tool,
  setTool,
  activeMarker,
  setActiveMarker,
  inkColor,
  setInkColor,
  inkWidth,
  setInkWidth,
  showRoleRadius,
  setShowRoleRadius,
  showHoverCards,
  setShowHoverCards,
  showRemoteCursors,
  setShowRemoteCursors,
  selection,
  setSelection,
  timerOpen,
  onToggleTimer,
  mobileOpen = false,
  onMobileClose,
}) => {
  const {
    state,
    quickPopulateEnemies,
    setPlacementShape,
    splitEnemyMember,
    splitTeamPlayerOut,
    splitTeamIntoSinglePlayers,
    updatePlayer,
    updateMarker,
    duplicateMarker,
    updateStroke,
    removePlacement,
    removeMarker,
    removeStroke,
    clearDrawings,
    clearPlacements,
    toggleObjectiveLayer,
    updateLabelStyle,
    resetLabelStyle,
    setGvgPhase,
  } = useBoard();

  const [collapsed, setCollapsed] = React.useState(false);
  const [selectedSplitId, setSelectedSplitId] = React.useState<string>('');

  const selectedPlacement =
    selection?.kind === 'placement' ? state.placements.find((p) => p.id === selection.id) : undefined;
  const selectedMarker =
    selection?.kind === 'marker' ? state.markers.find((m) => m.id === selection.id) : undefined;
  const selectedStroke =
    selection?.kind === 'stroke' ? state.strokes.find((s) => s.id === selection.id) : undefined;

  const selectedPlayer =
    selectedPlacement?.kind === 'player'
      ? state.players.find((p) => p.id === selectedPlacement.refId)
      : undefined;

  const selectedTeamMembers =
    selectedPlacement?.kind === 'team'
      ? state.players
          .filter((p) => p.teamId === selectedPlacement.refId)
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
      : [];

  const handleDeleteSelected = () => {
    if (!selection) return;
    if (selection.kind === 'placement') removePlacement(selection.id);
    if (selection.kind === 'marker') removeMarker(selection.id);
    if (selection.kind === 'stroke') removeStroke(selection.id);
    setSelection(null);
  };

  const phaseIdx = PHASES.indexOf(state.gvgPhase);
  const stepPhase = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(PHASES.length - 1, (phaseIdx === -1 ? 0 : phaseIdx) + delta));
    setGvgPhase(PHASES[nextIdx]);
  };

  if (collapsed && !mobileOpen) {
    return (
      <aside className="dock right collapsed">
        <button
          type="button"
          className="btn btn-icon"
          style={{ marginTop: 8, border: 'none', background: 'transparent' }}
          onClick={() => setCollapsed(false)}
          title="Expand Map tools"
        >
          <ChevronLeft size={15} />
        </button>
        <div className="vertical-label" onClick={() => setCollapsed(false)}>
          Map tools
        </div>
      </aside>
    );
  }

  return (
    <aside className={`dock right ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="dock-header">
        <span className="dock-title">Map tools</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            className="btn btn-icon hide-mobile"
            style={{ border: 'none', background: 'transparent', width: 22, height: 22, minWidth: 22 }}
            onClick={() => setCollapsed(true)}
            title="Collapse panel"
          >
            <ChevronRight size={14} />
          </button>
          <button
            type="button"
            className="btn btn-icon show-mobile"
            style={{ border: 'none', background: 'transparent', width: 26, height: 26, minWidth: 26 }}
            onClick={onMobileClose}
            title="Close panel"
            aria-label="Close Map tools"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="dock-body">
        {/* Drawing Mode */}
        <section className="dock-section">
          <div className="dock-section-title">Tool mode</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
            <button
              type="button"
              className={`btn btn-sm ${tool === 'select' ? 'btn-active' : ''}`}
              onClick={() => setTool('select')}
              title="Select or pan (Esc)"
            >
              <MousePointer2 size={12} /> Select
            </button>
            <button
              type="button"
              className={`btn btn-sm ${tool === 'freehand' ? 'btn-active' : ''}`}
              onClick={() => setTool('freehand')}
              title="Freehand draw (D)"
            >
              <Pencil size={12} /> Draw
            </button>
            <button
              type="button"
              className={`btn btn-sm ${tool === 'arrow' ? 'btn-active' : ''}`}
              onClick={() => setTool('arrow')}
              title="Draw arrow"
            >
              <MoveUpRight size={12} /> Arrow
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)', flex: 1 }}>
              Ink
              <input
                type="color"
                value={inkColor}
                onChange={(e) => setInkColor(e.target.value)}
                style={{ width: 28, height: 22, padding: 0, border: '1px solid var(--border)', borderRadius: 4, background: 'transparent' }}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
              Width
              <input
                type="number"
                className="input"
                min={1}
                max={20}
                value={inkWidth}
                onChange={(e) => setInkWidth(Math.max(1, Math.min(20, Number(e.target.value) || 3)))}
                style={{ width: 52, padding: '3px 6px' }}
              />
            </label>
          </div>
        </section>

        {/* Marker Palette */}
        <section className="dock-section">
          <div className="dock-section-title">
            <span>Markers (13)</span>
            <span style={{ fontWeight: 400, color: 'var(--text-dim)', textTransform: 'none' }}>click or drag</span>
          </div>
          <div className="marker-grid">
            {MARKER_CATALOG.map((m) => {
              const svgUrl = getMarkerSvgDataUrl(m.type);
              return (
                <button
                  key={m.type}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-wwm-marker', m.type);
                  }}
                  className={`marker-btn ${tool === 'marker' && activeMarker === m.type ? 'active' : ''}`}
                  onClick={() => {
                    setActiveMarker(m.type);
                    setTool('marker');
                  }}
                  title={m.label}
                >
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: m.bg,
                      border: `1px solid ${m.color}`,
                    }}
                  >
                    {svgUrl ? (
                      <img src={svgUrl} alt="" width={15} height={15} draggable={false} />
                    ) : (
                      <span style={{ fontSize: 9, fontWeight: 700, color: m.color }}>{m.shortLabel.slice(0, 2)}</span>
                    )}
                  </span>
                  <span style={{ lineHeight: 1.1 }}>{m.label.replace('Enemy ', 'E. ')}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Populate */}
        <button
          type="button"
          className="btn btn-gold"
          style={{ margin: '6px 0', height: 34 }}
          onClick={quickPopulateEnemies}
        >
          <Users size={13} /> Quick Populate Enemy Team
        </button>

        {/* Contextual Selection Inspector */}
        {selectedStroke && (
          <section className="dock-section" style={{ borderColor: 'rgba(255, 207, 112, 0.4)' }}>
            <div className="dock-section-title">Selected {selectedStroke.kind}</div>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
              <span>Colour</span>
              <input
                type="color"
                value={selectedStroke.color}
                onChange={(e) => updateStroke(selectedStroke.id, { color: e.target.value })}
                style={{ width: 32, height: 22, padding: 0, border: '1px solid var(--border)' }}
              />
            </label>
          </section>
        )}

        {selectedPlayer && (
          <section className="dock-section" style={{ borderColor: 'rgba(255, 207, 112, 0.4)' }}>
            <div className="dock-section-title">Selected player: {selectedPlayer.name}</div>
            <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>Assign to team</label>
            <select
              className="select"
              value={selectedPlayer.teamId ?? ''}
              onChange={(e) => updatePlayer(selectedPlayer.id, { teamId: e.target.value || null })}
            >
              <option value="">Unassigned</option>
              {state.teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </section>
        )}

        {selectedPlacement && (selectedPlacement.kind === 'team' || selectedPlacement.kind === 'enemy_group') && (
          <section className="dock-section" style={{ borderColor: 'rgba(255, 207, 112, 0.4)' }}>
            <div className="dock-section-title">
              Formation: {selectedPlacement.label}
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Shape</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select
                  className="select"
                  style={{ flex: 1 }}
                  value={selectedPlacement.shape ?? 'round'}
                  onChange={(e) => setPlacementShape(selectedPlacement.id, e.target.value as FormationShape)}
                >
                  <option value="triangle">Triangle</option>
                  <option value="round">Round</option>
                  <option value="clumped">Clumped up</option>
                  <option value="compact">Compact (same radius)</option>
                </select>
                <button
                  type="button"
                  className={`btn btn-sm ${selectedPlacement.shape === 'compact' ? 'btn-active' : ''}`}
                  style={{ height: 30 }}
                  onClick={() =>
                    setPlacementShape(
                      selectedPlacement.id,
                      selectedPlacement.shape === 'compact' ? 'triangle' : 'compact',
                    )
                  }
                  title="Compact all members into the same radius"
                >
                  {selectedPlacement.shape === 'compact' ? 'Expand' : 'Compact'}
                </button>
              </div>
            </div>
            {selectedPlacement.kind === 'enemy_group' && selectedPlacement.enemyMembers && (
              <>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {selectedPlacement.enemyMembers.length} enemies ·{' '}
                  {selectedPlacement.enemyMembers.filter((m) => m.role === 'healer').length} Healer
                </div>
                {selectedPlacement.enemyMembers.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => splitEnemyMember(selectedPlacement.id, selectedPlacement.enemyMembers![0].id)}
                  >
                    Split 1 member out
                  </button>
                )}
              </>
            )}
            {selectedPlacement.kind === 'team' && selectedTeamMembers.length > 0 && (
              <>
                <div style={{ display: 'flex', gap: 5 }}>
                  <select
                    className="select"
                    value={selectedSplitId}
                    onChange={(e) => setSelectedSplitId(e.target.value)}
                  >
                    <option value="">Pick member…</option>
                    {selectedTeamMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={!selectedSplitId}
                    onClick={() => {
                      if (selectedSplitId) {
                        splitTeamPlayerOut(selectedPlacement.id, selectedSplitId);
                        setSelectedSplitId('');
                      }
                    }}
                  >
                    Split
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => splitTeamIntoSinglePlayers(selectedPlacement.id)}
                >
                  Split into solo players
                </button>
              </>
            )}
          </section>
        )}

        {selectedMarker?.type === 'note' && (
          <section className="dock-section" style={{ borderColor: 'rgba(217, 164, 65, 0.45)' }}>
            <div className="dock-section-title">Selected note</div>
            <label style={{ fontSize: 11, color: 'var(--muted)' }}>
              Title (blank hides header)
              <input
                className="input"
                maxLength={60}
                placeholder="NOTE"
                value={selectedMarker.title !== undefined ? selectedMarker.title : DEFAULT_NOTE_STYLE.title}
                onChange={(e) => updateMarker(selectedMarker.id, { title: e.target.value })}
                style={{ marginTop: 3 }}
              />
            </label>
            <textarea
              className="textarea"
              rows={4}
              value={selectedMarker.text ?? ''}
              onChange={(e) => updateMarker(selectedMarker.id, { text: e.target.value })}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {NOTE_THEME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="btn btn-sm"
                  style={{
                    padding: '0 7px',
                    height: 24,
                    fontSize: 11,
                    borderColor: preset.borderColor,
                    color: preset.textColor,
                    background: preset.bgOpacity > 0 ? preset.bgColor : 'transparent',
                  }}
                  onClick={() =>
                    updateMarker(selectedMarker.id, {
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

            <label style={{ fontSize: 11, color: 'var(--muted)' }}>
              Width: <span className="num" style={{ color: 'var(--text)' }}>{selectedMarker.width ?? DEFAULT_NOTE_STYLE.width}px</span>
              <input
                type="range"
                min={110}
                max={480}
                value={selectedMarker.width ?? DEFAULT_NOTE_STYLE.width}
                onChange={(e) => updateMarker(selectedMarker.id, { width: Number(e.target.value) })}
                style={{ width: '100%', marginTop: 2 }}
              />
            </label>
            <label style={{ fontSize: 11, color: 'var(--muted)' }}>
              Height: <span className="num" style={{ color: 'var(--text)' }}>{selectedMarker.height ?? DEFAULT_NOTE_STYLE.height}px</span>
              <input
                type="range"
                min={56}
                max={380}
                value={selectedMarker.height ?? DEFAULT_NOTE_STYLE.height}
                onChange={(e) => updateMarker(selectedMarker.id, { height: Number(e.target.value) })}
                style={{ width: '100%', marginTop: 2 }}
              />
            </label>
            <label style={{ fontSize: 11, color: 'var(--muted)' }}>
              Font size: <span className="num" style={{ color: 'var(--text)' }}>{selectedMarker.fontSize ?? DEFAULT_NOTE_STYLE.fontSize}px</span>
              <input
                type="range"
                min={9}
                max={24}
                value={selectedMarker.fontSize ?? DEFAULT_NOTE_STYLE.fontSize}
                onChange={(e) => updateMarker(selectedMarker.id, { fontSize: Number(e.target.value) })}
                style={{ width: '100%', marginTop: 2 }}
              />
            </label>
            <label style={{ fontSize: 11, color: 'var(--muted)' }}>
              Bg opacity: <span className="num" style={{ color: 'var(--text)' }}>{selectedMarker.bgOpacity ?? DEFAULT_NOTE_STYLE.bgOpacity}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={selectedMarker.bgOpacity ?? DEFAULT_NOTE_STYLE.bgOpacity}
                onChange={(e) => updateMarker(selectedMarker.id, { bgOpacity: Number(e.target.value) })}
                style={{ width: '100%', marginTop: 2 }}
              />
            </label>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }}>
                Text
                <input
                  type="color"
                  value={selectedMarker.textColor ?? DEFAULT_NOTE_STYLE.textColor}
                  onChange={(e) => updateMarker(selectedMarker.id, { textColor: e.target.value })}
                  style={{ width: 24, height: 20, padding: 0, border: '1px solid var(--control)', borderRadius: 4, background: 'transparent' }}
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }}>
                Fill
                <input
                  type="color"
                  value={selectedMarker.bgColor ?? DEFAULT_NOTE_STYLE.bgColor}
                  onChange={(e) => updateMarker(selectedMarker.id, { bgColor: e.target.value })}
                  style={{ width: 24, height: 20, padding: 0, border: '1px solid var(--control)', borderRadius: 4, background: 'transparent' }}
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }}>
                Border
                <input
                  type="color"
                  value={selectedMarker.borderColor ?? DEFAULT_NOTE_STYLE.borderColor}
                  onChange={(e) => updateMarker(selectedMarker.id, { borderColor: e.target.value })}
                  style={{ width: 24, height: 20, padding: 0, border: '1px solid var(--control)', borderRadius: 4, background: 'transparent' }}
                />
              </label>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <div style={{ display: 'flex', gap: 3 }}>
                {(['left', 'center', 'right'] as const).map((al) => (
                  <button
                    key={al}
                    type="button"
                    className={`btn btn-sm ${(selectedMarker.textAlign ?? DEFAULT_NOTE_STYLE.textAlign) === al ? 'btn-active' : ''}`}
                    style={{ padding: '0 7px', height: 24, fontSize: 11 }}
                    onClick={() => updateMarker(selectedMarker.id, { textAlign: al })}
                  >
                    {al === 'left' ? 'L' : al === 'center' ? 'C' : 'R'}
                  </button>
                ))}
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={selectedMarker.bold ?? DEFAULT_NOTE_STYLE.bold}
                  onChange={(e) => updateMarker(selectedMarker.id, { bold: e.target.checked })}
                />
                Bold
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => updateMarker(selectedMarker.id, { collapsed: !selectedMarker.collapsed })}
              >
                {selectedMarker.collapsed ? 'Expand' : 'Collapse'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const copy = duplicateMarker(selectedMarker.id);
                  if (copy) setSelection({ kind: 'marker', id: copy.id });
                }}
              >
                <Copy size={11} /> Duplicate
              </button>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                updateMarker(selectedMarker.id, {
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
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
              Drag the bottom-right corner on the map to resize.
            </div>
          </section>
        )}

        {/* Display Toggles & Label Text Style */}
        <section className="dock-section">
          <div className="dock-section-title">Display</div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, cursor: 'pointer' }}>
            <input type="checkbox" checked={showRoleRadius} onChange={(e) => setShowRoleRadius(e.target.checked)} />
            Role radius
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, cursor: 'pointer' }}>
            <input type="checkbox" checked={showHoverCards} onChange={(e) => setShowHoverCards(e.target.checked)} />
            Player hover cards
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, cursor: 'pointer' }}>
            <input type="checkbox" checked={showRemoteCursors} onChange={(e) => setShowRemoteCursors(e.target.checked)} />
            Live cursors
          </label>

          <details style={{ marginTop: 4 }}>
            <summary style={{ fontSize: 12, fontWeight: 500, color: 'var(--text)', cursor: 'pointer', padding: '4px 0' }}>
              Label text style (IGN / Team)
            </summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 6 }}>
              <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                Font size: <span className="num" style={{ color: 'var(--text)' }}>{state.labelStyle.fontSize}px</span>
                <input
                  type="range"
                  min={8}
                  max={22}
                  value={state.labelStyle.fontSize}
                  onChange={(e) => updateLabelStyle({ fontSize: Number(e.target.value) })}
                  style={{ width: '100%', marginTop: 3 }}
                />
              </label>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--muted)' }}>
                  Text
                  <input
                    type="color"
                    value={state.labelStyle.color}
                    onChange={(e) => updateLabelStyle({ color: e.target.value })}
                    style={{ width: 26, height: 20, padding: 0, border: '1px solid var(--control)', borderRadius: 4, background: 'transparent' }}
                  />
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--muted)' }}>
                  Background
                  <input
                    type="color"
                    value={state.labelStyle.bgColor}
                    onChange={(e) => updateLabelStyle({ bgColor: e.target.value })}
                    style={{ width: 26, height: 20, padding: 0, border: '1px solid var(--control)', borderRadius: 4, background: 'transparent' }}
                  />
                </label>
              </div>

              <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                Text opacity: <span className="num" style={{ color: 'var(--text)' }}>{state.labelStyle.textOpacity}%</span>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={state.labelStyle.textOpacity}
                  onChange={(e) => updateLabelStyle({ textOpacity: Number(e.target.value) })}
                  style={{ width: '100%', marginTop: 3 }}
                />
              </label>

              <label style={{ fontSize: 11, color: 'var(--muted)' }}>
                Background opacity: <span className="num" style={{ color: 'var(--text)' }}>{state.labelStyle.bgOpacity}%</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.labelStyle.bgOpacity}
                  onChange={(e) => updateLabelStyle({ bgOpacity: Number(e.target.value) })}
                  style={{ width: '100%', marginTop: 3 }}
                />
              </label>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={state.labelStyle.bold}
                    onChange={(e) => updateLabelStyle({ bold: e.target.checked })}
                  />
                  Bold text
                </label>
                <button type="button" className="btn btn-sm" onClick={resetLabelStyle}>
                  Reset
                </button>
              </div>
            </div>
          </details>
        </section>

        {/* GvG Phase Overlay */}
        <section className="dock-section">
          <div className="dock-section-title">GvG phase</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <button type="button" className="btn btn-icon" onClick={() => stepPhase(-1)} disabled={phaseIdx <= 0} aria-label="Previous phase">
              <Minus size={13} />
            </button>
            <strong style={{ fontVariantNumeric: 'tabular-nums', color: state.gvgPhase === 0 ? 'var(--text-muted)' : 'var(--gold)' }}>
              {state.gvgPhase === 0 ? 'Off' : `${state.gvgPhase} min`}
            </strong>
            <button type="button" className="btn btn-icon" onClick={() => stepPhase(1)} disabled={phaseIdx === PHASES.length - 1} aria-label="Next phase">
              <Plus size={13} />
            </button>
          </div>
        </section>

        {/* Jungle Timer */}
        <button
          type="button"
          className={`btn ${timerOpen ? 'btn-active' : ''}`}
          style={{ margin: '6px 0', height: 34 }}
          onClick={onToggleTimer}
        >
          <Timer size={13} /> Jungle timer
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>(Beta)</span>
        </button>

        {/* Battlefield Objectives */}
        <section className="dock-section">
          <div className="dock-section-title">Battlefield Objectives</div>
          {(
            [
              ['showLabels', 'Objective names'],
              ['bosses', 'Bosses (2 NW/SE)'],
              ['outposts', 'Outposts (2 NE/SW)'],
              ['towers', 'Bulwark (6)'],
              ['jungleMobs', 'Jungle mobs (8)'],
              ['trees', 'Trees (draggable)'],
              ['geese', 'Geese (base-bound)'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={state.objectives[key]}
                onChange={() => toggleObjectiveLayer(key)}
              />
              {label}
            </label>
          ))}
        </section>

        {/* Cleanup */}
        <section className="dock-section">
          <div className="dock-section-title">Cleanup</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-sm" style={{ flex: 1 }} onClick={clearDrawings}>
              <Eraser size={12} /> Clear drawings
            </button>
            <button type="button" className="btn btn-sm" style={{ flex: 1 }} onClick={clearPlacements}>
              Clear markers
            </button>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            disabled={!selection}
            onClick={handleDeleteSelected}
          >
            <Trash2 size={12} /> Remove selected
          </button>
        </section>
      </div>
    </aside>
  );
};
