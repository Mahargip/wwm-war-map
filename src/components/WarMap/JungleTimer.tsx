import React, { useEffect, useRef, useState } from 'react';
import { Minimize2, Pause, Play, RotateCcw, Settings, X } from 'lucide-react';
import { AUDIO_PROMPTS, playJungleCue, type AudioPromptId } from '../../lib/audio';

const INTERVAL_SEC = 300; // 5 minutes

interface JungleTimerProps {
  onClose: () => void;
}

export const JungleTimer: React.FC<JungleTimerProps> = ({ onClose }) => {
  const [secondsLeft, setSecondsLeft] = useState(INTERVAL_SEC);
  const [running, setRunning] = useState(false);
  const [compact, setCompact] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [volume, setVolume] = useState(65);
  const [promptId, setPromptId] = useState<AudioPromptId>('ready');
  const cuedRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playJungleCue(promptId, volume);
          cuedRef.current = false;
          return INTERVAL_SEC;
        }
        if (prev === 11 && !cuedRef.current) {
          cuedRef.current = true;
          playJungleCue(promptId, volume);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, promptId, volume]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const display = `${mins}:${secs.toString().padStart(2, '0')}`;

  const statusText = !running
    ? 'Ready'
    : secondsLeft <= 10
      ? 'Get ready — jungle spawning!'
      : 'Next jungle cue';

  return (
    <aside className={`jungle-timer ${compact ? 'compact' : ''}`} aria-label="Jungle timer">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <strong style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--gold-muted)' }}>
          Jungle timer
        </strong>
        <div style={{ display: 'flex', gap: 3 }}>
          <button
            type="button"
            className="btn btn-icon"
            style={{ width: 22, height: 22, minWidth: 22, padding: 0 }}
            onClick={() => setShowSettings((v) => !v)}
            title="Timer settings"
          >
            <Settings size={12} />
          </button>
          <button
            type="button"
            className="btn btn-icon"
            style={{ width: 22, height: 22, minWidth: 22, padding: 0 }}
            onClick={() => setCompact((v) => !v)}
            title="Compact mode"
          >
            <Minimize2 size={12} />
          </button>
          <button
            type="button"
            className="btn btn-icon"
            style={{ width: 22, height: 22, minWidth: 22, padding: 0 }}
            onClick={onClose}
            title="Hide timer"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      <div className="jungle-time-display">{display}</div>
      {!compact && (
        <div style={{ textAlign: 'center', fontSize: 11, color: secondsLeft <= 10 && running ? 'var(--gold)' : 'var(--text-muted)', marginBottom: 8 }}>
          {statusText}
        </div>
      )}

      <div style={{ display: 'flex', gap: 5, justifyContent: 'center' }}>
        <button
          type="button"
          className={`btn btn-sm ${running ? 'btn-danger' : 'btn-gold'}`}
          style={{ flex: 1 }}
          onClick={() => setRunning((r) => !r)}
        >
          {running ? <><Pause size={12} /> Stop</> : <><Play size={12} /> Start</>}
        </button>
        {!compact && (
          <>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSecondsLeft((s) => Math.max(0, s - 10))}
              title="Subtract 10 seconds"
            >
              −10s
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSecondsLeft((s) => Math.min(600, s + 10))}
              title="Add 10 seconds"
            >
              +10s
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                cuedRef.current = false;
                setSecondsLeft(INTERVAL_SEC);
              }}
              title="Resync to 5:00"
            >
              <RotateCcw size={12} />
            </button>
          </>
        )}
      </div>

      {showSettings && !compact && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Alarm volume: <strong style={{ color: 'var(--gold)' }}>{volume}%</strong>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              style={{ width: '100%', marginTop: 4 }}
            />
          </label>
          <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Audio prompt
            <select
              className="select"
              style={{ marginTop: 4 }}
              value={promptId}
              onChange={(e) => setPromptId(e.target.value as AudioPromptId)}
            >
              {AUDIO_PROMPTS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-sm" onClick={() => playJungleCue(promptId, volume)}>
            Test audio cue
          </button>
        </div>
      )}
    </aside>
  );
};
