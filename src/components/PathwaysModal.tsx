import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useBoard } from '../context/BoardContext';
import { BUILTIN_PATHWAYS, PATHWAY_COLORS, getAllWeaponNames } from '../lib/weapons';

interface PathwaysModalProps {
  onClose: () => void;
}

export const PathwaysModal: React.FC<PathwaysModalProps> = ({ onClose }) => {
  const { state, addCustomPathway, deleteCustomPathway, addCustomWeapon, deleteCustomWeapon } = useBoard();
  const [tab, setTab] = useState<'pathway' | 'weapon'>('pathway');

  // New pathway form
  const [pwName, setPwName] = useState('');
  const [pwWeapon1, setPwWeapon1] = useState('');
  const [pwWeapon2, setPwWeapon2] = useState('');
  const [pwColor, setPwColor] = useState(PATHWAY_COLORS[0]);

  // New weapon form
  const [weaponName, setWeaponName] = useState('');

  const allWeapons = getAllWeaponNames(state.customPathways, state.customWeapons);

  const handleAddPathway = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwName.trim() || !pwWeapon1.trim() || !pwWeapon2.trim()) return;
    addCustomPathway({
      name: pwName.trim(),
      weapon1: pwWeapon1.trim(),
      weapon2: pwWeapon2.trim(),
      color: pwColor,
    });
    setPwName('');
    setPwWeapon1('');
    setPwWeapon2('');
  };

  const handleAddWeapon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!weaponName.trim()) return;
    addCustomWeapon(weaponName.trim());
    setWeaponName('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 580 }}>
        <div className="modal-header">
          <div className="modal-title">Manage Pathways &amp; Weapons</div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="roster-team-summary" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`team-chip ${tab === 'pathway' ? 'active' : ''}`}
            onClick={() => setTab('pathway')}
          >
            Pathways ({BUILTIN_PATHWAYS.length + state.customPathways.length})
          </button>
          <button
            type="button"
            className={`team-chip ${tab === 'weapon' ? 'active' : ''}`}
            onClick={() => setTab('weapon')}
          >
            Weapons / Martial Arts ({allWeapons.length})
          </button>
        </div>

        {tab === 'pathway' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <form onSubmit={handleAddPathway} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                    New pathway name
                  </label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Ironveil Gale"
                    value={pwName}
                    onChange={(e) => setPwName(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                    Color
                  </label>
                  <input
                    type="color"
                    value={pwColor}
                    onChange={(e) => setPwColor(e.target.value)}
                    style={{ width: 42, height: 32, padding: 0, border: '1px solid var(--control)', borderRadius: 6, background: 'transparent' }}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                    Weapon 1 (existing or new)
                  </label>
                  <input
                    className="input"
                    list="roti-weapon-suggestions"
                    required
                    placeholder="e.g. Cloudstep Blade"
                    value={pwWeapon1}
                    onChange={(e) => setPwWeapon1(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                    Weapon 2 (existing or new)
                  </label>
                  <input
                    className="input"
                    list="roti-weapon-suggestions"
                    required
                    placeholder="e.g. Mistweave Fan"
                    value={pwWeapon2}
                    onChange={(e) => setPwWeapon2(e.target.value)}
                  />
                </div>
              </div>
              <datalist id="roti-weapon-suggestions">
                {allWeapons.map((w) => (
                  <option key={w} value={w} />
                ))}
              </datalist>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-gold">
                  <Plus size={13} /> Add pathway
                </button>
              </div>
            </form>

            {state.customPathways.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)', marginBottom: 6 }}>
                  Custom pathways (synced)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {state.customPathways.map((cp) => (
                    <div
                      key={cp.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 8px',
                        borderBottom: '1px solid var(--rule)',
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <span style={{ color: cp.color, fontWeight: 600 }}>{cp.name}</span>
                        <span style={{ color: 'var(--muted)', fontSize: 12, marginLeft: 8 }}>
                          {cp.weapon1} · {cp.weapon2}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => deleteCustomPathway(cp.id)}
                        title="Remove pathway"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)', marginBottom: 6 }}>
                Built-in pathways ({BUILTIN_PATHWAYS.length})
              </div>
              <div style={{ maxHeight: 190, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                {BUILTIN_PATHWAYS.map((bp) => (
                  <div
                    key={bp.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '5px 4px',
                      borderBottom: '1px solid var(--rule)',
                      fontSize: 12,
                      gap: 8,
                    }}
                  >
                    <span style={{ color: bp.color, fontWeight: 500 }}>{bp.name}</span>
                    <span style={{ color: 'var(--muted)', textAlign: 'right' }}>
                      {bp.weapon1} · {bp.weapon2}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <form onSubmit={handleAddWeapon} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                  New weapon / martial art name
                </label>
                <input
                  className="input"
                  required
                  placeholder="e.g. Jade Lotus Flute"
                  value={weaponName}
                  onChange={(e) => setWeaponName(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-gold" style={{ height: 32 }}>
                <Plus size={13} /> Add weapon
              </button>
            </form>

            {state.customWeapons.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>
                No standalone custom weapons added yet. Added weapons appear immediately in all Roster Sheet and Add player dropdowns.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {state.customWeapons.map((cw) => (
                  <div
                    key={cw}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 4px',
                      borderBottom: '1px solid var(--rule)',
                    }}
                  >
                    <span>{cw}</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => deleteCustomWeapon(cw)}
                      title="Remove weapon"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
