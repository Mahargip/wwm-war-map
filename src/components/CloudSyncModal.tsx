import React, { useState } from 'react';
import { Cloud, Copy, X } from 'lucide-react';
import { getCloudConfig, getCloudConfigSource, hasEnvCloudConfig, saveCloudConfig } from '../lib/sync';
import { useBoard } from '../context/BoardContext';

const SQL_SNIPPET = `create table if not exists public.war_boards (
  room_id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.war_boards to anon, authenticated;

alter table public.war_boards enable row level security;

drop policy if exists "Open read" on public.war_boards;
create policy "Open read" on public.war_boards
  for select to anon, authenticated using (true);
drop policy if exists "Open insert" on public.war_boards;
create policy "Open insert" on public.war_boards
  for insert to anon, authenticated with check (true);
drop policy if exists "Open update" on public.war_boards;
create policy "Open update" on public.war_boards
  for update to anon, authenticated using (true) with check (true);

do $$
begin
  alter publication supabase_realtime add table public.war_boards;
exception
  when duplicate_object then null;
end $$;`;

interface CloudSyncModalProps {
  onClose: () => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({ onClose }) => {
  const { syncStatus, syncError, reconnectSync, showToast } = useBoard();
  const existing = getCloudConfig();
  const configSource = getCloudConfigSource();
  const envDetected = hasEnvCloudConfig();
  const [url, setUrl] = useState(existing?.supabaseUrl ?? '');
  const [anonKey, setAnonKey] = useState(existing?.supabaseAnonKey ?? '');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !anonKey.trim()) {
      saveCloudConfig(null);
      reconnectSync();
      showToast('Switched to Local Sync mode.');
      onClose();
      return;
    }
    saveCloudConfig({ supabaseUrl: url.trim(), supabaseAnonKey: anonKey.trim() });
    reconnectSync();
    showToast('Cloud sync credentials saved. Connecting…');
    onClose();
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SQL_SNIPPET);
      showToast('Copied Supabase SQL setup script.');
    } catch {
      showToast('Select and copy the SQL box manually.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cloud size={18} />
            Cloud Live Sync Setup
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <p style={{ color: 'var(--text-muted)', marginTop: 0 }}>
          Right now, anyone opening this deployed site with your free <strong style={{ color: 'var(--gold)' }}>Supabase</strong> project
          sees and edits the exact same War Map and Roster Sheet live — no terminal server to keep running.
          Without Supabase configured, changes sync locally across browser tabs on this PC.
        </p>

        <div
          style={{
            padding: '8px 10px',
            borderRadius: 6,
            marginBottom: 14,
            background:
              syncStatus === 'cloud-connected'
                ? 'var(--success-bg)'
                : syncStatus === 'error'
                  ? 'var(--danger-bg)'
                  : 'rgba(110, 168, 254, 0.12)',
            border: '1px solid var(--border)',
            fontSize: 12,
          }}
        >
          <strong>Current status:</strong>{' '}
          {syncStatus === 'cloud-connected' && 'Connected to Supabase Realtime Cloud.'}
          {syncStatus === 'syncing' && 'Syncing latest changes to Supabase…'}
          {syncStatus === 'connecting' && 'Connecting to Supabase…'}
          {syncStatus === 'local' && 'Local Sync mode (this browser & tabs only).'}
          {syncStatus === 'error' && `Connection error: ${syncError ?? 'Check URL, key, and SQL schema.'}`}
          <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: 11.5, color: 'var(--text-muted)' }}>
            <strong>Config source:</strong>{' '}
            {configSource === 'localStorage' && (
              <>
                Manual override in <em>this browser only</em>.{' '}
                {envDetected ? (
                  <span style={{ color: 'var(--success)' }}>
                    Built-in Vercel env vars detected — click &ldquo;Disconnect / Use Local&rdquo; below to switch to them.
                  </span>
                ) : (
                  <span style={{ color: 'var(--gold)' }}>
                    Built-in Vercel env vars NOT detected — set <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code> in Vercel and Redeploy so friends auto-connect.
                  </span>
                )}
              </>
            )}
            {configSource === 'env' && (
              <span style={{ color: 'var(--success)' }}>
                Active via built-in Vercel / .env variables — everyone opening your link auto-connects!
              </span>
            )}
            {configSource === 'none' && (
              <span>
                None configured yet. Set <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code> in Vercel and Redeploy so friends auto-connect.
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 4, color: 'var(--text-muted)', fontSize: 11 }}>
              Supabase Project URL (from Project Settings → Data API, e.g. https://xxxx.supabase.co)
            </label>
            <input
              className="input"
              placeholder="https://your-project-id.supabase.co"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 4, color: 'var(--text-muted)', fontSize: 11 }}>
              Supabase Publishable Key (or Legacy Anon Key)
            </label>
            <input
              className="input"
              placeholder="sb_publishable_... or eyJhbGciOi..."
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                setUrl('');
                setAnonKey('');
                saveCloudConfig(null);
                reconnectSync();
                showToast('Cleared cloud credentials (Local Sync mode).');
              }}
            >
              Disconnect / Use Local
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold">
                Save & Connect
              </button>
            </div>
          </div>
        </form>

        <div style={{ marginTop: 18, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <strong style={{ fontSize: 12, color: 'var(--gold-muted)' }}>
              One-time Supabase SQL Editor Script
            </strong>
            <button type="button" className="btn btn-sm" onClick={handleCopySql}>
              <Copy size={12} /> Copy SQL
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              padding: 10,
              borderRadius: 8,
              background: '#0d1017',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
              color: '#cdd6f4',
              overflowX: 'auto',
              whiteSpace: 'pre-wrap',
            }}
          >
            {SQL_SNIPPET}
          </pre>
          <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 8, marginBottom: 0 }}>
            Tip: For automatic cloud connection for every friend with zero manual setup, set{' '}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your Vercel/Netlify environment variables.
          </p>
        </div>
      </div>
    </div>
  );
};
