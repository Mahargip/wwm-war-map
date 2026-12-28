import React, { useState } from 'react';
import { useBoard } from '../context/BoardContext';

export const NamePromptModal: React.FC = () => {
  const { setUserName, showToast } = useBoard();
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().slice(0, 32);
    if (!clean) return;
    setUserName(clean);
    showToast(`Joined as ${clean}.`);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: 380 }}>
        <div className="modal-header" style={{ marginBottom: 8 }}>
          <div className="modal-title">Enter your name</div>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--muted)' }}>
          Shown in live participants and the board activity history.
        </p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            className="input"
            required
            autoFocus
            maxLength={32}
            placeholder="Your IGN or nickname"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Your display name"
          />
          <button type="submit" className="btn btn-gold" style={{ height: 34 }}>
            Join board
          </button>
        </form>
      </div>
    </div>
  );
};
