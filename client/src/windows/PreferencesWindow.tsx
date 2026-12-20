import React from 'react';
import { UserPreferences } from '@shared/types';
import { AimSoundName, playAimSound } from '../audio/aimSounds';
import { SoundIcon } from '../components/AimIcons';
import { Win98Window } from '../components/Win98Window';

interface PreferencesWindowProps {
  prefs: UserPreferences;
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  minimized: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onClose: () => void;
  onChangePrefs: (next: UserPreferences) => void;
}

const SOUND_TESTS: Array<{ name: AimSoundName; label: string }> = [
  { name: 'doorOpen', label: 'Door Open (Sign On)' },
  { name: 'doorSlam', label: 'Door Slam (Sign Off)' },
  { name: 'firstIm', label: 'First IM Chime' },
  { name: 'imReceive', label: 'Incoming IM' },
  { name: 'imSend', label: 'Outgoing IM' },
  { name: 'warn', label: 'Warn Buzzer' },
  { name: 'signOn', label: 'Welcome Chime' },
];

export function PreferencesWindow({
  prefs,
  x,
  y,
  zIndex,
  active,
  minimized,
  onFocus,
  onMove,
  onMinimize,
  onClose,
  onChangePrefs,
}: PreferencesWindowProps) {
  return (
    <Win98Window
      id="prefs"
      title="Preferences & Classic Sounds"
      icon={<SoundIcon muted={!prefs.soundsEnabled} size={13} />}
      x={x}
      y={y}
      width={370}
      zIndex={zIndex}
      active={active}
      minimized={minimized}
      onFocus={onFocus}
      onMove={onMove}
      onMinimize={onMinimize}
      onClose={onClose}
    >
      <div className="win-groove" style={{ padding: 8, marginBottom: 8 }}>
        <div style={{ fontWeight: 'bold', marginBottom: 6 }}>Classic AIM Sounds</div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
          <input
            type="checkbox"
            checked={prefs.soundsEnabled}
            onChange={(e) => onChangePrefs({ ...prefs, soundsEnabled: e.target.checked })}
          />
          <span>Enable AIM sound effects</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5, marginLeft: 16 }}>
          <input
            type="checkbox"
            disabled={!prefs.soundsEnabled}
            checked={prefs.playDoorSounds}
            onChange={(e) => onChangePrefs({ ...prefs, playDoorSounds: e.target.checked })}
          />
          <span>Buddy sign-on (door open) &amp; sign-off (door slam)</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, marginLeft: 16 }}>
          <input
            type="checkbox"
            disabled={!prefs.soundsEnabled}
            checked={prefs.playImSounds}
            onChange={(e) => onChangePrefs({ ...prefs, playImSounds: e.target.checked })}
          />
          <span>IM send &amp; receive sounds</span>
        </label>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span>Volume:</span>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={prefs.volume}
            disabled={!prefs.soundsEnabled}
            onChange={(e) => onChangePrefs({ ...prefs, volume: Number(e.target.value) })}
            style={{ flex: 1 }}
          />
          <span style={{ width: 32, textAlign: 'right' }}>{Math.round(prefs.volume * 100)}%</span>
        </div>

        <div style={{ fontWeight: 'bold', fontSize: 10, marginBottom: 4 }}>Preview Sounds:</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {SOUND_TESTS.map((s) => (
            <button
              key={s.name}
              type="button"
              className="win98-btn"
              style={{ fontSize: 10, padding: '1px 6px', minHeight: 20 }}
              onClick={() => playAimSound(s.name, { ...prefs, soundsEnabled: true, playDoorSounds: true, playImSounds: true })}
            >
              ▶ {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="win-groove" style={{ padding: 8, marginBottom: 8 }}>
        <div style={{ fontWeight: 'bold', marginBottom: 6 }}>IM &amp; Idle Settings</div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
          <input
            type="checkbox"
            checked={prefs.showTimestamps}
            onChange={(e) => onChangePrefs({ ...prefs, showTimestamps: e.target.checked })}
          />
          <span>Show timestamps on Instant Messages</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <input
            type="checkbox"
            checked={prefs.enableEmoticons}
            onChange={(e) => onChangePrefs({ ...prefs, enableEmoticons: e.target.checked })}
          />
          <span>Convert text emoticons :-) ;-) :D &lt;3 to classic smileys</span>
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Mark me Idle after</span>
          <input
            type="number"
            min={1}
            max={120}
            className="win98-input"
            style={{ width: 52 }}
            value={prefs.idleMinutes}
            onChange={(e) =>
              onChangePrefs({ ...prefs, idleMinutes: Math.max(1, Number(e.target.value) || 10) })
            }
          />
          <span>minutes of inactivity</span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="win98-btn primary" onClick={onClose}>
          OK
        </button>
      </div>
    </Win98Window>
  );
}
