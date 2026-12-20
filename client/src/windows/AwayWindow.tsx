import React, { useEffect, useState } from 'react';
import { AwayMessagePreset, UserProfile, expandAwayVariables } from '@shared/types';
import { AwayNoteIcon } from '../components/AimIcons';
import { Win98Window } from '../components/Win98Window';
import { downloadAwayMessageCard } from '../utils/shareCard';

interface AwayWindowProps {
  user: UserProfile;
  presets: AwayMessagePreset[];
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  minimized: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onClose: () => void;
  onSetAway: (title: string, message: string) => void;
  onClearAway: () => void;
  onSavePreset: (title: string, body: string, id?: number) => void;
  onDeletePreset: (id: number) => void;
}

export function AwayWindow({
  user,
  presets,
  x,
  y,
  zIndex,
  active,
  minimized,
  onFocus,
  onMove,
  onMinimize,
  onClose,
  onSetAway,
  onClearAway,
  onSavePreset,
  onDeletePreset,
}: AwayWindowProps) {
  const [selectedId, setSelectedId] = useState<number | null>(presets[0]?.id ?? null);
  const [title, setTitle] = useState(presets[0]?.title ?? 'Away Message');
  const [body, setBody] = useState(
    presets[0]?.body ?? 'I am away from my computer right now, %n. Leave a message!'
  );

  useEffect(() => {
    if (selectedId === null && presets.length > 0) {
      setSelectedId(presets[0].id);
      setTitle(presets[0].title);
      setBody(presets[0].body);
    }
  }, [presets, selectedId]);

  const handleSelectPreset = (p: AwayMessagePreset) => {
    setSelectedId(p.id);
    setTitle(p.title);
    setBody(p.body);
  };

  const handleNewPreset = () => {
    setSelectedId(null);
    setTitle('New Away Message');
    setBody('brb %n! Left at %t on %d.');
  };

  const handleSave = () => {
    onSavePreset(title, body, selectedId ?? undefined);
  };

  const handleGoAway = () => {
    onSetAway(title.trim() || 'Away Message', body.trim() || 'I am away from my computer.');
  };

  return (
    <Win98Window
      id="away"
      title={user.status === 'away' ? 'Away Message (Active)' : 'Away Message Manager'}
      icon={<AwayNoteIcon size={13} />}
      x={x}
      y={y}
      width={440}
      zIndex={zIndex}
      active={active}
      minimized={minimized}
      onFocus={onFocus}
      onMove={onMove}
      onMinimize={onMinimize}
      onClose={onClose}
    >
      {user.status === 'away' && (
        <div
          style={{
            background: '#FFF5BA',
            border: '2px inset #B59500',
            padding: 8,
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 'bold', marginBottom: 2 }}>
              You are currently Away: {user.awayTitle}
            </div>
            <div style={{ fontSize: 11, color: '#333', wordBreak: 'break-word' }}>
              &ldquo;{user.awayMessage}&rdquo;
            </div>
          </div>
          <button
            type="button"
            className="win98-btn primary"
            style={{ flexShrink: 0 }}
            onClick={onClearAway}
          >
            I&apos;m Back
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        {/* Saved Presets List */}
        <div style={{ width: 148, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontWeight: 'bold' }}>Saved Messages:</div>
          <div className="win-inset" style={{ height: 155, overflowY: 'auto', padding: 2 }}>
            {presets.map((p) => (
              <div
                key={p.id}
                onClick={() => handleSelectPreset(p)}
                style={{
                  padding: '3px 5px',
                  cursor: 'pointer',
                  background: selectedId === p.id ? '#000080' : 'transparent',
                  color: selectedId === p.id ? '#FFFFFF' : '#000000',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {p.title}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" className="win98-btn" style={{ flex: 1 }} onClick={handleNewPreset}>
              New
            </button>
            <button
              type="button"
              className="win98-btn"
              style={{ flex: 1 }}
              disabled={!selectedId || presets.length <= 1}
              onClick={() => {
                if (selectedId) {
                  onDeletePreset(selectedId);
                  setSelectedId(null);
                }
              }}
            >
              Delete
            </button>
          </div>
        </div>

        {/* Editor & Preview */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: 2 }}>
              Label / Title:
            </label>
            <input
              type="text"
              className="win98-input"
              style={{ width: '100%' }}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={48}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: 2 }}>
              Away Message:
            </label>
            <textarea
              className="win98-textarea"
              style={{ width: '100%', height: 82, resize: 'none' }}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={1000}
            />
            <div style={{ fontSize: 10, color: '#444', marginTop: 2 }}>
              Variables: <b>%n</b> (buddy&apos;s name), <b>%t</b> (time), <b>%d</b> (date)
            </div>
          </div>

          <div
            className="win-inset"
            style={{ padding: '4px 6px', background: '#FFFFF0', fontSize: 10 }}
          >
            <div style={{ fontWeight: 'bold', color: '#555', marginBottom: 2 }}>
              Preview (as seen by Sk8erBoi99):
            </div>
            <div style={{ color: '#000', wordBreak: 'break-word' }}>
              {expandAwayVariables(body, 'Sk8erBoi99')}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 6,
          marginTop: 8,
          paddingTop: 6,
          borderTop: '1px solid #808080',
        }}
      >
        <div style={{ display: 'flex', gap: 5 }}>
          <button type="button" className="win98-btn" onClick={handleSave}>
            Save Message
          </button>
          <button
            type="button"
            className="win98-btn"
            onClick={() =>
              downloadAwayMessageCard({
                screenName: user.screenName,
                awayTitle: title.trim() || 'Away Message',
                awayBody: body,
              })
            }
            title="Download a retro 1080×1080 PNG card of your Away Message to share on Instagram/TikTok/X!"
          >
            Share Card (PNG)
          </button>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="win98-btn" onClick={onClose}>
            Close
          </button>
          <button type="button" className="win98-btn primary" onClick={handleGoAway}>
            <AwayNoteIcon size={12} />
            Set Away Message
          </button>
        </div>
      </div>
    </Win98Window>
  );
}
