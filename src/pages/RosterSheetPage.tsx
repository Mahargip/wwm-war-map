import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ClipboardCopy,
  Copy,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useBoard } from '../context/BoardContext';
import { findPathwayByName, getAllPathways, getAllWeaponNames, getPlayerPathway } from '../lib/weapons';
import { PathwaysModal } from '../components/PathwaysModal';
import {
  downloadRosterTemplate,
  exportRosterToExcel,
  formatPlayersAsTsv,
  importRosterFromFile,
  parseTsvPaste,
} from '../lib/excel';
import type { Role } from '../types/board';

type SortKey = 'name' | 'role' | 'team' | 'weapon1' | 'weapon2';

interface RosterSheetPageProps {
  onGoToMap: () => void;
}

export const RosterSheetPage: React.FC<RosterSheetPageProps> = ({ onGoToMap }) => {
  const {
    state,
    addPlayer,
    addMultiplePlayers,
    updatePlayer,
    deletePlayer,
    duplicatePlayer,
    addTeam,
    renameTeam,
    deleteTeam,
    placePlayer,
    removePlacement,
    showToast,
  } = useBoard();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [newTeamName, setNewTeamName] = useState('');
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingTeamName, setEditingTeamName] = useState('');
  const [pathwaysModalOpen, setPathwaysModalOpen] = useState(false);
  const [mobileRosterView, setMobileRosterView] = useState<'cards' | 'grid'>('cards');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allPathways = useMemo(() => getAllPathways(state.customPathways), [state.customPathways]);
  const allWeapons = useMemo(
    () => getAllWeaponNames(state.customPathways, state.customWeapons),
    [state.customPathways, state.customWeapons],
  );

  const placedPlayerMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const pl of state.placements) {
      if (pl.kind === 'player') map.set(pl.refId, pl.id);
    }
    return map;
  }, [state.placements]);

  const teamNameMap = useMemo(() => new Map(state.teams.map((t) => [t.id, t.name])), [state.teams]);

  const visiblePlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = state.players.filter((p) => {
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      if (teamFilter === 'UNASSIGNED' && p.teamId) return false;
      if (teamFilter !== 'ALL' && teamFilter !== 'UNASSIGNED' && p.teamId !== teamFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.weapon1.toLowerCase().includes(q) &&
        !p.weapon2.toLowerCase().includes(q) &&
        !p.notes.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortKey) {
      list = [...list].sort((a, b) => {
        const valA = sortKey === 'team' ? (a.teamId ? teamNameMap.get(a.teamId) ?? '' : 'ZZZ') : a[sortKey];
        const valB = sortKey === 'team' ? (b.teamId ? teamNameMap.get(b.teamId) ?? '' : 'ZZZ') : b[sortKey];
        const cmp = String(valA).localeCompare(String(valB));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [state.players, search, roleFilter, teamFilter, sortKey, sortDir, teamNameMap]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else {
        setSortKey(null);
        setSortDir('asc');
      }
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleAddRows = (count: number) => {
    const defaultTeamId = teamFilter !== 'ALL' && teamFilter !== 'UNASSIGNED' ? teamFilter : state.teams[0]?.id ?? null;
    if (count === 1) {
      addPlayer({ name: '', role: 'DPS', teamId: defaultTeamId, weapon1: '', weapon2: '', notes: '' });
    } else {
      const batch = Array.from({ length: count }, () => ({
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        name: '',
        role: 'DPS' as Role,
        teamId: defaultTeamId,
        weapon1: '',
        weapon2: '',
        notes: '',
      }));
      addMultiplePlayers(batch);
    }
    showToast(`Added ${count} row${count === 1 ? '' : 's'}.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { players, teams } = await importRosterFromFile(file, state.teams);
      if (players.length === 0) {
        showToast('No player rows found. Check Name column.');
      } else {
        addMultiplePlayers(players, teams);
        showToast(`Imported ${players.length} players from ${file.name}.`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed.');
    }
    e.target.value = '';
  };

  const handleSheetPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const text = e.clipboardData.getData('text/plain');
    // Only intercept multi-column or multi-line Excel/Sheets pastes
    if (!text.includes('\t') && !text.includes('\n')) return;
    e.preventDefault();
    const { players, teams } = parseTsvPaste(text, state.teams);
    if (players.length > 0) {
      addMultiplePlayers(players, teams);
      showToast(`Pasted ${players.length} player row${players.length === 1 ? '' : 's'} from spreadsheet.`);
    }
  };

  const handleCopyTsv = async () => {
    const tsv = formatPlayersAsTsv(visiblePlayers, state.teams);
    try {
      await navigator.clipboard.writeText(tsv);
      showToast(`Copied ${visiblePlayers.length} rows (ready to paste into Excel/Sheets).`);
    } catch {
      showToast('Clipboard copy blocked by browser.');
    }
  };

  const handleCellKeyNav = (e: React.KeyboardEvent<HTMLElement>, rowIdx: number, colIdx: number) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      const next = document.querySelector<HTMLElement>(`[data-cell="${rowIdx + 1}-${colIdx}"]`);
      if (next) {
        e.preventDefault();
        next.focus();
      }
    } else if (e.key === 'ArrowUp') {
      const prev = document.querySelector<HTMLElement>(`[data-cell="${rowIdx - 1}-${colIdx}"]`);
      if (prev) {
        e.preventDefault();
        prev.focus();
      }
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />;
  };

  const totalTanks = state.players.filter((p) => p.role === 'Tank').length;
  const totalDps = state.players.filter((p) => p.role === 'DPS').length;
  const totalHealers = state.players.filter((p) => p.role === 'Healer').length;

  return (
    <div className="roster-page" onPaste={handleSheetPaste}>
      <div className="roster-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileSpreadsheet size={18} /> Roster Sheet
          </h1>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {state.players.length} total · <span style={{ color: 'var(--tank)' }}>{totalTanks} Tank</span> ·{' '}
            <span style={{ color: 'var(--dps)' }}>{totalDps} DPS</span> ·{' '}
            <span style={{ color: 'var(--healer)' }}>{totalHealers} Healer</span>
          </span>
        </div>

        <div className="roster-actions-row" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-gold" onClick={() => handleAddRows(1)}>
            <Plus size={13} /> Add Row
          </button>
          <button type="button" className="btn" onClick={() => handleAddRows(5)}>
            +5 Rows
          </button>
          <button type="button" className="btn" onClick={() => setPathwaysModalOpen(true)} title="Add new pathways or martial arts weapons">
            <Sparkles size={13} /> + Pathway / Weapon
          </button>
          <button type="button" className="btn" onClick={handleCopyTsv} title="Copy visible rows as Excel TSV">
            <ClipboardCopy size={13} /> Copy TSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
          <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={13} /> Import .xlsx/.csv
          </button>
          <button type="button" className="btn" onClick={() => { void exportRosterToExcel(state.players, state.teams); }}>
            <Download size={13} /> Export .xlsx
          </button>
          <button type="button" className="btn" onClick={() => { void downloadRosterTemplate(); }}>
            Template
          </button>
        </div>
      </div>

      {/* Team Summary Filter Strip */}
      <div className="roster-team-summary">
        <button
          type="button"
          className={`team-chip ${teamFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => setTeamFilter('ALL')}
        >
          <strong>All Teams</strong>
          <span style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>{state.players.length}</span>
        </button>

        {state.teams.map((t) => {
          const members = state.players.filter((p) => p.teamId === t.id);
          const tk = members.filter((m) => m.role === 'Tank').length;
          const dp = members.filter((m) => m.role === 'DPS').length;
          const hl = members.filter((m) => m.role === 'Healer').length;
          const isEditing = editingTeamId === t.id;
          return (
            <div
              key={t.id}
              className={`team-chip ${teamFilter === t.id ? 'active' : ''}`}
              onClick={() => {
                if (!isEditing) setTeamFilter(t.id);
              }}
            >
              <span className="team-dot" style={{ background: t.color }} />
              {isEditing ? (
                <input
                  className="input"
                  style={{ width: 120, padding: '2px 5px', height: 22, fontSize: 12 }}
                  value={editingTeamName}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setEditingTeamName(e.target.value)}
                  onBlur={() => {
                    renameTeam(t.id, editingTeamName);
                    setEditingTeamId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      renameTeam(t.id, editingTeamName);
                      setEditingTeamId(null);
                    } else if (e.key === 'Escape') {
                      setEditingTeamId(null);
                    }
                  }}
                />
              ) : (
                <strong
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingTeamId(t.id);
                    setEditingTeamName(t.name);
                  }}
                  title="Double-click or click pencil to rename"
                >
                  {t.name}
                </strong>
              )}
              <span style={{ fontSize: 11, fontVariantNumeric: 'tabular-nums', color: 'var(--text-muted)' }}>
                {tk}T/{dp}D/{hl}H
              </span>
              <button
                type="button"
                style={{ border: 'none', background: 'transparent', color: 'var(--muted)', padding: '0 2px', display: 'inline-flex' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingTeamId(t.id);
                  setEditingTeamName(t.name);
                }}
                title={`Rename ${t.name}`}
              >
                <Pencil size={11} />
              </button>
              <button
                type="button"
                style={{ border: 'none', background: 'transparent', color: 'var(--danger)', padding: '0 2px', display: 'inline-flex' }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (teamFilter === t.id) setTeamFilter('ALL');
                  deleteTeam(t.id);
                }}
                title={`Delete ${t.name}`}
              >
                <Trash2 size={11} />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          className={`team-chip ${teamFilter === 'UNASSIGNED' ? 'active' : ''}`}
          onClick={() => setTeamFilter('UNASSIGNED')}
        >
          <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
          <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--text-dim)' }}>
            {state.players.filter((p) => !p.teamId || !state.teams.some((t) => t.id === p.teamId)).length}
          </span>
        </button>

        <form
          style={{ display: 'inline-flex', gap: 4, marginLeft: 4 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTeamName.trim()) return;
            addTeam(newTeamName.trim());
            setNewTeamName('');
            showToast('Created new team.');
          }}
        >
          <input
            className="input"
            style={{ width: 135, padding: '4px 8px', height: 30 }}
            placeholder="New team name…"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
          />
          <button type="submit" className="btn btn-sm" style={{ height: 30 }}>
            + Team
          </button>
        </form>
      </div>

      {/* Filter & Paste Hint Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 260px', minWidth: 0 }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 240, minWidth: 0 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 28 }}
              placeholder="Search name, weapon, notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ width: 112, flexShrink: 0 }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'ALL' | Role)}
          >
            <option value="ALL">All roles</option>
            <option value="Tank">Tank</option>
            <option value="DPS">DPS</option>
            <option value="Healer">Healer</option>
          </select>
        </div>

        <div className="show-mobile-flex" style={{ gap: 4 }}>
          <button
            type="button"
            className={`btn btn-sm ${mobileRosterView === 'cards' ? 'btn-active' : ''}`}
            onClick={() => setMobileRosterView('cards')}
          >
            <LayoutGrid size={12} /> Cards
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mobileRosterView === 'grid' ? 'btn-active' : ''}`}
            onClick={() => setMobileRosterView('grid')}
          >
            <Table2 size={12} /> Grid
          </button>
        </div>

        <div className="hide-mobile" style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
          Tip: <strong style={{ color: 'var(--gold-muted)' }}>Ctrl+V</strong> multi-row cells directly from Excel / Google Sheets (Name · Role · Team · Weapon 1 · Weapon 2 · Notes). All edits sync live to the War Map.
        </div>
      </div>

      {/* Mobile Touch-Friendly Cards */}
      <div className={`roster-mobile-cards ${mobileRosterView === 'cards' ? 'show-mobile-flex' : ''}`}>
        {visiblePlayers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 28, color: 'var(--text-dim)', fontSize: 13 }}>
            No players match your filter. Tap <strong>Add Row</strong> to create one.
          </div>
        ) : (
          visiblePlayers.map((p) => {
            const pathway = getPlayerPathway(p.weapon1, p.weapon2, state.customPathways);
            const placementId = placedPlayerMap.get(p.id);
            return (
              <div key={p.id} className="roster-mobile-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    className="input"
                    style={{ flex: 1, fontWeight: 600 }}
                    value={p.name}
                    placeholder="Player IGN"
                    onChange={(e) => updatePlayer(p.id, { name: e.target.value })}
                  />
                  <select
                    className="select"
                    style={{ width: 88, flexShrink: 0 }}
                    value={p.role}
                    onChange={(e) => updatePlayer(p.id, { role: e.target.value as Role })}
                  >
                    <option value="Tank">Tank</option>
                    <option value="DPS">DPS</option>
                    <option value="Healer">Healer</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <select
                    className="select"
                    value={p.teamId ?? ''}
                    onChange={(e) => updatePlayer(p.id, { teamId: e.target.value || null })}
                    aria-label="Team"
                  >
                    <option value="">Unassigned</option>
                    {state.teams.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                  <select
                    className="select"
                    value={pathway?.label ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        updatePlayer(p.id, { weapon1: '', weapon2: '' });
                        return;
                      }
                      if (val === 'Hybrid') return;
                      const found = findPathwayByName(val, state.customPathways);
                      if (found) {
                        updatePlayer(p.id, { weapon1: found.weapon1, weapon2: found.weapon2 });
                      }
                    }}
                    aria-label="Pathway"
                  >
                    <option value="">Pathway…</option>
                    <option value="Hybrid">Hybrid</option>
                    {allPathways.map((pw) => (
                      <option key={pw.name} value={pw.name}>{pw.name}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <select
                    className="select"
                    value={p.weapon1}
                    onChange={(e) => updatePlayer(p.id, { weapon1: e.target.value })}
                    aria-label="Weapon 1"
                  >
                    <option value="">Weapon 1…</option>
                    {allWeapons.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                  <select
                    className="select"
                    value={p.weapon2}
                    onChange={(e) => updatePlayer(p.id, { weapon2: e.target.value })}
                    aria-label="Weapon 2"
                  >
                    <option value="">Weapon 2…</option>
                    {allWeapons.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>

                <input
                  className="input"
                  value={p.notes}
                  placeholder="Role note / build…"
                  onChange={(e) => updatePlayer(p.id, { notes: e.target.value })}
                />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  {placementId ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-active"
                      onClick={() => removePlacement(placementId)}
                    >
                      <MapPin size={11} /> On Map
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        placePlayer(p.id);
                        showToast(`Placed ${p.name || 'player'} on War Map.`);
                        onGoToMap();
                      }}
                    >
                      <MapPin size={11} /> Place on Map
                    </button>
                  )}
                  <div style={{ display: 'inline-flex', gap: 4 }}>
                    <button type="button" className="btn btn-sm" onClick={() => duplicatePlayer(p.id)} aria-label="Duplicate player">
                      <Copy size={12} />
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => deletePlayer(p.id)} aria-label="Delete player">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Excel-Style Grid */}
      <div className={`spreadsheet-wrap ${mobileRosterView === 'cards' ? 'hide-mobile-block' : ''}`}>
        <table className="excel-table">
          <thead>
            <tr>
              <th style={{ width: 42, textAlign: 'center', padding: '8px 0' }}>#</th>
              <th style={{ width: 165 }}>
                <button type="button" className="excel-th-btn" onClick={() => toggleSort('name')}>
                  Name {renderSortIcon('name')}
                </button>
              </th>
              <th style={{ width: 105 }}>
                <button type="button" className="excel-th-btn" onClick={() => toggleSort('role')}>
                  Role {renderSortIcon('role')}
                </button>
              </th>
              <th style={{ width: 175 }}>
                <button type="button" className="excel-th-btn" onClick={() => toggleSort('team')}>
                  Team {renderSortIcon('team')}
                </button>
              </th>
              <th style={{ width: 185 }}>
                <button type="button" className="excel-th-btn" onClick={() => toggleSort('weapon1')}>
                  Weapon 1 {renderSortIcon('weapon1')}
                </button>
              </th>
              <th style={{ width: 185 }}>
                <button type="button" className="excel-th-btn" onClick={() => toggleSort('weapon2')}>
                  Weapon 2 {renderSortIcon('weapon2')}
                </button>
              </th>
              <th style={{ width: 145, padding: '8px 10px' }}>Pathway</th>
              <th style={{ width: 96, textAlign: 'center', padding: '8px 6px' }}>On Map</th>
              <th style={{ width: 200, padding: '8px 10px' }}>Notes</th>
              <th style={{ width: 68, textAlign: 'center', padding: '8px 4px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visiblePlayers.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: 28, color: 'var(--text-dim)' }}>
                  No players match your filter. Click <strong>+ Add Row</strong> or paste rows from Excel.
                </td>
              </tr>
            ) : (
              visiblePlayers.map((p, rIdx) => {
                const pathway = getPlayerPathway(p.weapon1, p.weapon2, state.customPathways);
                const placementId = placedPlayerMap.get(p.id);
                return (
                  <tr key={p.id}>
                    <td className="excel-row-num">{rIdx + 1}</td>
                    <td>
                      <input
                        className="excel-cell-input"
                        data-cell={`${rIdx}-0`}
                        value={p.name}
                        placeholder="Player name"
                        onChange={(e) => updatePlayer(p.id, { name: e.target.value })}
                        onKeyDown={(e) => handleCellKeyNav(e, rIdx, 0)}
                      />
                    </td>
                    <td>
                      <select
                        className={`excel-cell-select role-${p.role}`}
                        data-cell={`${rIdx}-1`}
                        value={p.role}
                        onChange={(e) => updatePlayer(p.id, { role: e.target.value as Role })}
                        onKeyDown={(e) => handleCellKeyNav(e, rIdx, 1)}
                      >
                        <option value="Tank">Tank</option>
                        <option value="DPS">DPS</option>
                        <option value="Healer">Healer</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className="excel-cell-select"
                        data-cell={`${rIdx}-2`}
                        value={p.teamId ?? ''}
                        onChange={(e) => updatePlayer(p.id, { teamId: e.target.value || null })}
                        onKeyDown={(e) => handleCellKeyNav(e, rIdx, 2)}
                      >
                        <option value="">Unassigned</option>
                        {state.teams.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="excel-cell-select"
                        data-cell={`${rIdx}-3`}
                        value={p.weapon1}
                        onChange={(e) => updatePlayer(p.id, { weapon1: e.target.value })}
                        onKeyDown={(e) => handleCellKeyNav(e, rIdx, 3)}
                      >
                        <option value="">None</option>
                        {allWeapons.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="excel-cell-select"
                        data-cell={`${rIdx}-4`}
                        value={p.weapon2}
                        onChange={(e) => updatePlayer(p.id, { weapon2: e.target.value })}
                        onKeyDown={(e) => handleCellKeyNav(e, rIdx, 4)}
                      >
                        <option value="">None</option>
                        {allWeapons.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="excel-cell-select"
                        value={pathway?.label ?? ''}
                        style={{ color: pathway?.color ?? 'var(--faint)', fontWeight: pathway ? 500 : 400 }}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) {
                            updatePlayer(p.id, { weapon1: '', weapon2: '' });
                            return;
                          }
                          if (val === 'Hybrid') return;
                          const def = findPathwayByName(val, state.customPathways);
                          if (def) {
                            updatePlayer(p.id, { weapon1: def.weapon1, weapon2: def.weapon2 });
                          }
                        }}
                        title="Pick a pathway to auto-fill Weapon 1 & Weapon 2"
                      >
                        <option value="">None</option>
                        <option value="Hybrid">Hybrid</option>
                        {allPathways.map((pw) => (
                          <option key={pw.name} value={pw.name}>
                            {pw.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ textAlign: 'center', padding: '0 4px' }}>
                      {placementId ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-active"
                          onClick={() => removePlacement(placementId)}
                          title="Click to remove from map"
                        >
                          <MapPin size={11} /> Placed
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            placePlayer(p.id);
                            showToast(`Placed ${p.name || 'player'} on War Map.`);
                            onGoToMap();
                          }}
                          title="Place on War Map and jump to map"
                        >
                          Place
                        </button>
                      )}
                    </td>
                    <td>
                      <input
                        className="excel-cell-input"
                        data-cell={`${rIdx}-5`}
                        value={p.notes}
                        placeholder="Role note / build…"
                        onChange={(e) => updatePlayer(p.id, { notes: e.target.value })}
                        onKeyDown={(e) => handleCellKeyNav(e, rIdx, 5)}
                      />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: 3 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: '3px 5px', border: 'none', background: 'transparent' }}
                          onClick={() => duplicatePlayer(p.id)}
                          title="Duplicate row"
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: '3px 5px', border: 'none', background: 'transparent', color: 'var(--danger)' }}
                          onClick={() => deletePlayer(p.id)}
                          title="Delete row"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {pathwaysModalOpen && <PathwaysModal onClose={() => setPathwaysModalOpen(false)} />}
    </div>
  );
};
