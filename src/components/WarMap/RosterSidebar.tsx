import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  Ungroup,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useBoard } from '../../context/BoardContext';
import { findPathwayByName, getAllPathways, getAllWeaponNames, getPlayerPathway } from '../../lib/weapons';
import type { Role } from '../../types/board';

interface RosterSidebarProps {
  onOpenRosterSheet: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const RosterSidebar: React.FC<RosterSidebarProps> = ({
  onOpenRosterSheet,
  mobileOpen = false,
  onMobileClose,
}) => {
  const {
    state,
    addPlayer,
    updatePlayer,
    deletePlayer,
    addTeam,
    renameTeam,
    deleteTeam,
    placePlayer,
    placeTeam,
    splitTeamByIdOnMap,
    compactTeamOnMap,
    showToast,
  } = useBoard();

  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [viewMode, setViewMode] = useState<'grouped' | 'flat'>('grouped');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingTeamName, setEditingTeamName] = useState('');
  const [collapsedTeams, setCollapsedTeams] = useState<Record<string, boolean>>({});

  const toggleTeamCollapsed = (key: string) => {
    setCollapsedTeams((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Add player modal state
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<Role>('DPS');
  const [newTeamId, setNewTeamId] = useState<string>('');
  const [newW1, setNewW1] = useState('');
  const [newW2, setNewW2] = useState('');

  const allPathways = useMemo(() => getAllPathways(state.customPathways), [state.customPathways]);
  const allWeapons = useMemo(
    () => getAllWeaponNames(state.customPathways, state.customWeapons),
    [state.customPathways, state.customWeapons],
  );
  const modalPathway = useMemo(
    () => getPlayerPathway(newW1, newW2, state.customPathways),
    [newW1, newW2, state.customPathways],
  );

  const placedPlayerIds = useMemo(
    () => new Set(state.placements.filter((p) => p.kind === 'player').map((p) => p.refId)),
    [state.placements],
  );
  const placedTeamIds = useMemo(
    () => new Set(state.placements.filter((p) => p.kind === 'team').map((p) => p.refId)),
    [state.placements],
  );

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.players
      .filter((p) => {
        if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.weapon1.toLowerCase().includes(q) && !p.weapon2.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  }, [state.players, search, roleFilter]);

  const counts = useMemo(() => {
    const tanks = state.players.filter((p) => p.role === 'Tank').length;
    const dps = state.players.filter((p) => p.role === 'DPS').length;
    const healers = state.players.filter((p) => p.role === 'Healer').length;
    const playerIdSet = new Set(state.players.map((p) => p.id));
    const placedUniqueIds = new Set<string>();
    for (const pl of state.placements) {
      if (pl.kind === 'player' && playerIdSet.has(pl.refId)) {
        placedUniqueIds.add(pl.refId);
      } else if (pl.kind === 'team') {
        for (const p of state.players) {
          if (p.teamId === pl.refId) {
            placedUniqueIds.add(p.id);
          }
        }
      }
    }
    return { tanks, dps, healers, placedCount: placedUniqueIds.size };
  }, [state.players, state.placements]);

  const handleAddPlayerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addPlayer({
      name: newName.trim(),
      role: newRole,
      teamId: newTeamId || null,
      weapon1: newW1,
      weapon2: newW2,
      notes: '',
    });
    setNewName('');
    setNewW1('');
    setNewW2('');
    setShowAddModal(false);
    showToast('Player added to roster.');
  };

  if (collapsed && !mobileOpen) {
    return (
      <aside className="dock collapsed">
        <button
          type="button"
          className="btn btn-icon"
          style={{ marginTop: 8, border: 'none', background: 'transparent' }}
          onClick={() => setCollapsed(false)}
          title="Expand Teams & Players"
        >
          <ChevronRight size={15} />
        </button>
        <div className="vertical-label" onClick={() => setCollapsed(false)}>
          Teams &amp; Players
        </div>
      </aside>
    );
  }

  return (
    <aside className={`dock ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="dock-header">
        <span className="dock-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Users size={13} />
          Teams and players
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            className="btn btn-icon hide-mobile"
            style={{ border: 'none', background: 'transparent', width: 22, height: 22, minWidth: 22 }}
            onClick={() => setCollapsed(true)}
            title="Collapse panel"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="btn btn-icon show-mobile"
            style={{ border: 'none', background: 'transparent', width: 26, height: 26, minWidth: 26 }}
            onClick={onMobileClose}
            title="Close panel"
            aria-label="Close Teams and players"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="dock-body">
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-gold" style={{ flex: 1 }} onClick={() => setShowAddModal(true)}>
            <UserPlus size={13} /> Add player
          </button>
          <button type="button" className="btn" onClick={() => addTeam()} title="Add Team">
            <Plus size={13} /> Team
          </button>
        </div>

        <button
          type="button"
          className="btn"
          style={{ justifyContent: 'space-between', color: 'var(--gold-muted)', borderColor: 'rgba(255, 207, 112, 0.25)' }}
          onClick={onOpenRosterSheet}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Table2 size={13} /> Edit in Roster Sheet
          </span>
          <ExternalLink size={12} />
        </button>

        <div style={{ position: 'relative' }}>
          <Search
            size={13}
            style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 28 }}
            placeholder="Search players or weapons…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <select
            className="select"
            style={{ flex: 1 }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'ALL' | Role)}
            aria-label="Filter by role"
          >
            <option value="ALL">All roles</option>
            <option value="Tank">Tank</option>
            <option value="DPS">DPS</option>
            <option value="Healer">Healer</option>
          </select>
          <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'grouped' ? 'btn-active' : ''}`}
              style={{ border: 'none', borderRadius: 0 }}
              onClick={() => setViewMode('grouped')}
              title="Grouped by team"
            >
              Teams
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'flat' ? 'btn-active' : ''}`}
              style={{ border: 'none', borderRadius: 0 }}
              onClick={() => setViewMode('flat')}
              title="Players only"
            >
              List
            </button>
          </div>
        </div>

        <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', padding: '0 2px' }}>
          <span>{state.players.length} players · {counts.placedCount} placed</span>
          <span>
            <span style={{ color: 'var(--tank)' }}>{counts.tanks}T</span>{' '}
            <span style={{ color: 'var(--dps)' }}>{counts.dps}D</span>{' '}
            <span style={{ color: 'var(--healer)' }}>{counts.healers}H</span>
          </span>
        </div>

        {viewMode === 'grouped' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(() => {
              const unassignedMembers = filteredPlayers.filter(
                (p) => !p.teamId || !state.teams.some((t) => t.id === p.teamId),
              );
              const allKeys = [
                ...state.teams.map((t) => t.id),
                ...(unassignedMembers.length > 0 ? ['__unassigned__'] : []),
              ];
              const allCollapsed = allKeys.length > 0 && allKeys.every((k) => Boolean(collapsedTeams[k]));
              return (
                <>
                  {state.teams.length > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ padding: '0 7px', height: 22, fontSize: 11 }}
                        onClick={() => {
                          const next: Record<string, boolean> = {};
                          for (const k of allKeys) next[k] = !allCollapsed;
                          setCollapsedTeams(next);
                        }}
                      >
                        {allCollapsed ? 'Expand all' : 'Collapse all'}
                      </button>
                    </div>
                  )}

                  {state.teams.map((team) => {
                    const members = filteredPlayers.filter((p) => p.teamId === team.id);
                    const isPlaced = placedTeamIds.has(team.id);
                    const isCollapsed = Boolean(collapsedTeams[team.id]);
                    return (
                      <div key={team.id} className="team-block">
                        <div
                          className="team-header"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('application/x-wwm-item', JSON.stringify({ kind: 'team', id: team.id }));
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, flex: 1 }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTeamCollapsed(team.id);
                              }}
                              aria-expanded={!isCollapsed}
                              aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${team.name}`}
                              title={isCollapsed ? 'Show members' : 'Hide members'}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 16,
                                height: 18,
                                padding: 0,
                                border: 'none',
                                background: 'transparent',
                                color: 'var(--muted)',
                                flexShrink: 0,
                              }}
                            >
                              {isCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                            </button>
                            <span className="team-dot" style={{ background: team.color }} />
                            {editingTeamId === team.id ? (
                              <input
                                className="input"
                                style={{ padding: '2px 5px', fontSize: 12 }}
                                value={editingTeamName}
                                autoFocus
                                onChange={(e) => setEditingTeamName(e.target.value)}
                                onBlur={() => {
                                  renameTeam(team.id, editingTeamName);
                                  setEditingTeamId(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    renameTeam(team.id, editingTeamName);
                                    setEditingTeamId(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingTeamId(null);
                                  }
                                }}
                              />
                            ) : (
                              <span
                                style={{ fontWeight: 600, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                onDoubleClick={() => {
                                  setEditingTeamId(team.id);
                                  setEditingTeamName(team.name);
                                }}
                                title="Double-click to rename, or drag onto map"
                              >
                                {team.name}
                              </span>
                            )}
                            <span style={{ fontSize: 11, color: 'var(--text-dim)', fontVariantNumeric: 'tabular-nums' }}>
                              ({members.length})
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 2 }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{ padding: '0 4px', height: 22 }}
                              onClick={() => {
                                setEditingTeamId(team.id);
                                setEditingTeamName(team.name);
                              }}
                              title={`Rename ${team.name}`}
                            >
                              <Pencil size={10} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{ padding: '0 4px', height: 22 }}
                              onClick={() => splitTeamByIdOnMap(team.id)}
                              title={`Split all players of ${team.name} onto map`}
                            >
                              <Ungroup size={11} />
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                state.placements.some((pl) => pl.kind === 'team' && pl.refId === team.id && pl.shape === 'compact')
                                  ? 'btn-active'
                                  : ''
                              }`}
                              style={{ padding: '0 4px', height: 22 }}
                              onClick={() => compactTeamOnMap(team.id)}
                              title={
                                state.placements.some((pl) => pl.kind === 'team' && pl.refId === team.id && pl.shape === 'compact')
                                  ? `Expand ${team.name}`
                                  : `Compact ${team.name} into same radius`
                              }
                            >
                              {state.placements.some((pl) => pl.kind === 'team' && pl.refId === team.id && pl.shape === 'compact') ? (
                                <Maximize2 size={10} />
                              ) : (
                                <Minimize2 size={10} />
                              )}
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${isPlaced ? 'btn-active' : ''}`}
                              style={{ padding: '0 4px', height: 22 }}
                              onClick={() => placeTeam(team.id)}
                              title={`Place ${team.name} on map`}
                            >
                              <MapPin size={10} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{ padding: '0 4px', height: 22, color: 'var(--danger)' }}
                              onClick={() => deleteTeam(team.id)}
                              title={`Delete ${team.name}`}
                            >
                              <Trash2 size={10} />
                            </button>
                          </div>
                        </div>
                        {!isCollapsed && (
                          <div>
                            {members.length === 0 ? (
                              <div style={{ padding: '6px 8px', fontSize: 11, color: 'var(--text-dim)' }}>No matching members</div>
                            ) : (
                              members.map((player) => {
                                const pathway = getPlayerPathway(player.weapon1, player.weapon2, state.customPathways);
                                const isPl = placedPlayerIds.has(player.id);
                                return (
                                  <div
                                    key={player.id}
                                    className={`player-item ${isPl || isPlaced ? 'placed' : ''}`}
                                    draggable
                                    onDragStart={(e) => {
                                      e.dataTransfer.setData('application/x-wwm-item', JSON.stringify({ kind: 'player', id: player.id }));
                                    }}
                                  >
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                        <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {player.name}
                                        </span>
                                        <span className={`role-badge ${player.role}`}>{player.role[0]}</span>
                                      </div>
                                      {pathway && (
                                        <div style={{ fontSize: 10, color: pathway.color, opacity: 0.9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {pathway.label}
                                        </div>
                                      )}
                                      <select
                                        className="select"
                                        style={{ marginTop: 3, padding: '2px 4px', fontSize: 10 }}
                                        value={player.teamId ?? ''}
                                        aria-label={`Assign ${player.name} to team`}
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={(e) => updatePlayer(player.id, { teamId: e.target.value || null })}
                                      >
                                        <option value="">Unassigned</option>
                                        {state.teams.map((t) => (
                                          <option key={t.id} value={t.id}>{t.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <button
                                      type="button"
                                      className={`btn btn-sm ${isPl ? 'btn-active' : ''}`}
                                      style={{ padding: '2px 5px' }}
                                      onClick={() => placePlayer(player.id)}
                                      title={`Place ${player.name} on map`}
                                    >
                                      <MapPin size={10} />
                                    </button>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Unassigned bucket */}
                  {unassignedMembers.length > 0 && (() => {
                    const isUnassignedCollapsed = Boolean(collapsedTeams['__unassigned__']);
                    return (
                      <div className="team-block">
                        <div className="team-header" style={{ cursor: 'default' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <button
                              type="button"
                              onClick={() => toggleTeamCollapsed('__unassigned__')}
                              aria-expanded={!isUnassignedCollapsed}
                              aria-label={`${isUnassignedCollapsed ? 'Expand' : 'Collapse'} Unassigned`}
                              title={isUnassignedCollapsed ? 'Show members' : 'Hide members'}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 16,
                                height: 18,
                                padding: 0,
                                border: 'none',
                                background: 'transparent',
                                color: 'var(--muted)',
                                flexShrink: 0,
                              }}
                            >
                              {isUnassignedCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                            </button>
                            <span style={{ fontWeight: 600, fontSize: 11, color: 'var(--text-muted)' }}>Unassigned</span>
                            <span style={{ fontSize: 11, color: 'var(--text-dim)', fontVariantNumeric: 'tabular-nums' }}>
                              ({unassignedMembers.length})
                            </span>
                          </div>
                        </div>
                        {!isUnassignedCollapsed &&
                          unassignedMembers.map((player) => (
                            <div
                              key={player.id}
                              className={`player-item ${placedPlayerIds.has(player.id) ? 'placed' : ''}`}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('application/x-wwm-item', JSON.stringify({ kind: 'player', id: player.id }));
                              }}
                            >
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                  <span>{player.name}</span>
                                  <span className={`role-badge ${player.role}`}>{player.role[0]}</span>
                                </div>
                                <select
                                  className="select"
                                  style={{ marginTop: 3, padding: '2px 4px', fontSize: 10 }}
                                  value={player.teamId ?? ''}
                                  onChange={(e) => updatePlayer(player.id, { teamId: e.target.value || null })}
                                >
                                  <option value="">Unassigned</option>
                                  {state.teams.map((t) => (
                                    <option key={t.id} value={t.id}>{t.name}</option>
                                  ))}
                                </select>
                              </div>
                              <div style={{ display: 'flex', gap: 3 }}>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  style={{ padding: '2px 5px' }}
                                  onClick={() => placePlayer(player.id)}
                                  title="Place on map"
                                >
                                  <MapPin size={10} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  style={{ padding: '2px 5px', color: 'var(--danger)' }}
                                  onClick={() => deletePlayer(player.id)}
                                  title="Delete player"
                                >
                                  <Trash2 size={10} />
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    );
                  })()}
                </>
              );
            })()}
          </div>
        ) : (
          <div className="team-block">
            {filteredPlayers.map((player) => (
              <div
                key={player.id}
                className={`player-item ${placedPlayerIds.has(player.id) || (player.teamId ? placedTeamIds.has(player.teamId) : false) ? 'placed' : ''}`}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-wwm-item', JSON.stringify({ kind: 'player', id: player.id }));
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ fontWeight: 500 }}>{player.name}</span>
                    <span className={`role-badge ${player.role}`}>{player.role}</span>
                  </div>
                  <select
                    className="select"
                    style={{ marginTop: 3, padding: '2px 4px', fontSize: 10 }}
                    value={player.teamId ?? ''}
                    aria-label={`Assign ${player.name} to team`}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => updatePlayer(player.id, { teamId: e.target.value || null })}
                  >
                    <option value="">Unassigned</option>
                    {state.teams.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ padding: '2px 5px' }}
                  onClick={() => placePlayer(player.id)}
                  title="Place on map"
                >
                  <MapPin size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Player Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <div className="modal-title">Add player</div>
              <button type="button" className="btn btn-icon" onClick={() => setShowAddModal(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleAddPlayerSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Name *</label>
                <input
                  className="input"
                  required
                  autoFocus
                  placeholder="Player ign"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Role</label>
                  <select className="select" value={newRole} onChange={(e) => setNewRole(e.target.value as Role)}>
                    <option value="DPS">DPS</option>
                    <option value="Tank">Tank</option>
                    <option value="Healer">Healer</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Team</label>
                  <select className="select" value={newTeamId} onChange={(e) => setNewTeamId(e.target.value)}>
                    <option value="">Unassigned</option>
                    {state.teams.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Pathway (auto-fills weapons)</label>
                <select
                  className="select"
                  value={modalPathway?.label ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      setNewW1('');
                      setNewW2('');
                      return;
                    }
                    if (val === 'Hybrid') return;
                    const found = findPathwayByName(val, state.customPathways);
                    if (found) {
                      setNewW1(found.weapon1);
                      setNewW2(found.weapon2);
                    }
                  }}
                >
                  <option value="">None</option>
                  <option value="Hybrid">Hybrid (mixed weapons)</option>
                  {allPathways.map((pw) => (
                    <option key={pw.name} value={pw.name}>
                      {pw.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Weapon 1</label>
                <select className="select" value={newW1} onChange={(e) => setNewW1(e.target.value)}>
                  <option value="">None</option>
                  {allWeapons.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Weapon 2</label>
                <select className="select" value={newW2} onChange={(e) => setNewW2(e.target.value)}>
                  <option value="">None</option>
                  {allWeapons.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-gold">Add to roster</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
};
