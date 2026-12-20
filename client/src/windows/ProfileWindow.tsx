import React, { useEffect, useState } from 'react';
import { DEFAULT_TEXT_STYLE, TextStyle, UserPreferences, UserProfile } from '@shared/types';
import {
  AwayNoteIcon,
  BUDDY_ICON_PRESETS,
  BuddyIcon,
  ChatBubbleIcon,
  InfoIcon,
  WarnTriangleIcon,
} from '../components/AimIcons';
import { RichTextToolbar } from '../components/RichTextToolbar';
import { Win98Window } from '../components/Win98Window';
import { renderRichText } from '../utils/richText';

interface ProfileWindowProps {
  id: string;
  mode: 'view' | 'edit';
  targetScreenName: string;
  currentUser: UserProfile;
  token: string;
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
  onSaveProfile?: (profileText: string, profileStyle: TextStyle, buddyIcon: string) => Promise<void>;
  onOpenIm: (screenName: string) => void;
  onAddBuddy: (screenName: string) => void;
  onWarnUser: (screenName: string, anonymous: boolean) => Promise<{ error?: string; newLevel?: number }>;
}

function formatDuration(since: number | null): string {
  if (!since) return 'N/A';
  const totalMins = Math.max(0, Math.floor((Date.now() - since) / 60000));
  if (totalMins < 1) return 'Just now';
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const rem = totalMins % 60;
  return `${hrs} hr ${rem} min`;
}

export function ProfileWindow({
  id,
  mode,
  targetScreenName,
  currentUser,
  token,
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
  onSaveProfile,
  onOpenIm,
  onAddBuddy,
  onWarnUser,
}: ProfileWindowProps) {
  const [profile, setProfile] = useState<UserProfile | null>(
    mode === 'edit' ? currentUser : null
  );
  const [loading, setLoading] = useState(mode === 'view');
  const [error, setError] = useState<string | null>(null);

  // Edit state
  const [editText, setEditText] = useState(currentUser.profileText);
  const [editStyle, setEditStyle] = useState<TextStyle>(
    currentUser.profileStyle || DEFAULT_TEXT_STYLE
  );
  const [editIcon, setEditIcon] = useState(currentUser.buddyIcon || 'preset:running-man');
  const [customUrl, setCustomUrl] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'edit') {
      setProfile(currentUser);
      setEditText(currentUser.profileText);
      setEditStyle(currentUser.profileStyle || DEFAULT_TEXT_STYLE);
      setEditIcon(currentUser.buddyIcon || 'preset:running-man');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/users/${encodeURIComponent(targetScreenName)}/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Could not load Buddy Info.');
        if (!cancelled) {
          setProfile(data.profile);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load profile.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mode, targetScreenName, token, currentUser]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 48, 48);
          setEditIcon(canvas.toDataURL('image/png'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!onSaveProfile) return;
    await onSaveProfile(editText, editStyle, editIcon);
    setSavedMsg('Profile & Buddy Icon saved!');
    setTimeout(() => setSavedMsg(null), 2500);
  };

  return (
    <Win98Window
      id={id}
      title={mode === 'edit' ? `Edit Profile — ${currentUser.screenName}` : `Buddy Info — ${targetScreenName}`}
      icon={<InfoIcon size={13} />}
      x={x}
      y={y}
      width={mode === 'edit' ? 460 : 390}
      zIndex={zIndex}
      active={active}
      minimized={minimized}
      onFocus={onFocus}
      onMove={onMove}
      onMinimize={onMinimize}
      onClose={onClose}
    >
      {mode === 'view' ? (
        loading ? (
          <div style={{ padding: 24, textAlign: 'center' }}>Loading Buddy Info...</div>
        ) : error || !profile ? (
          <div style={{ padding: 16 }}>
            <div style={{ color: '#990000', marginBottom: 10 }}>{error || 'User not found.'}</div>
            <button type="button" className="win98-btn" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Top Header */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <BuddyIcon icon={profile.buddyIcon} size={56} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 'bold', color: '#000080' }}>
                  {profile.screenName}
                </div>
                <div style={{ fontSize: 11, marginTop: 2 }}>
                  Status:{' '}
                  <b
                    style={{
                      color:
                        profile.status === 'online'
                          ? '#007700'
                          : profile.status === 'away'
                          ? '#996600'
                          : '#666666',
                    }}
                  >
                    {profile.status.toUpperCase()}
                  </b>
                  {profile.status === 'online' && profile.onlineSince && (
                    <span style={{ color: '#555' }}> (Online: {formatDuration(profile.onlineSince)})</span>
                  )}
                  {profile.status === 'idle' && profile.idleSince && (
                    <span style={{ color: '#555' }}> (Idle: {formatDuration(profile.idleSince)})</span>
                  )}
                </div>
                <div style={{ fontSize: 10, color: '#444', marginTop: 2 }}>
                  Member since: {new Date(profile.createdAt).toLocaleDateString()}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <span style={{ fontSize: 10 }}>Warning Level: <b>{profile.warningLevel}%</b></span>
                  <div className="aim-warn-bar" style={{ flex: 1 }}>
                    <div className="aim-warn-fill" style={{ width: `${profile.warningLevel}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Active Away Message */}
            {profile.status === 'away' && profile.awayMessage && (
              <div
                style={{
                  background: '#FFF5BA',
                  border: '1px solid #B59500',
                  padding: '5px 7px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 'bold', marginBottom: 2 }}>
                  <AwayNoteIcon size={12} />
                  <span>Away Message ({profile.awayTitle || 'Away'}):</span>
                </div>
                <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {profile.awayMessage}
                </div>
              </div>
            )}

            {/* Profile Box */}
            <div>
              <div style={{ fontWeight: 'bold', marginBottom: 2 }}>Member Profile:</div>
              <div
                className="win-inset"
                style={{
                  minHeight: 110,
                  maxHeight: 200,
                  overflowY: 'auto',
                  padding: 8,
                  userSelect: 'text',
                }}
              >
                {profile.profileText ? (
                  renderRichText(profile.profileText, profile.profileStyle, prefs.enableEmoticons)
                ) : (
                  <span style={{ color: '#777', fontStyle: 'italic' }}>
                    {profile.screenName} has not created a profile yet.
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: 5,
                borderTop: '1px solid #808080',
              }}
            >
              <div style={{ display: 'flex', gap: 5 }}>
                {profile.normalizedName !== currentUser.normalizedName && (
                  <>
                    <button
                      type="button"
                      className="win98-btn primary"
                      onClick={() => onOpenIm(profile.screenName)}
                    >
                      <ChatBubbleIcon size={12} />
                      Send IM
                    </button>
                    <button
                      type="button"
                      className="win98-btn"
                      onClick={() => onAddBuddy(profile.screenName)}
                    >
                      + Add Buddy
                    </button>
                    <button
                      type="button"
                      className="win98-btn"
                      onClick={async () => {
                        const res = await onWarnUser(profile.screenName, false);
                        if (!res.error && typeof res.newLevel === 'number') {
                          setProfile((p) => (p ? { ...p, warningLevel: res.newLevel! } : p));
                        }
                      }}
                    >
                      <WarnTriangleIcon size={12} />
                      Warn
                    </button>
                  </>
                )}
              </div>
              <button type="button" className="win98-btn" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        )
      ) : (
        /* Edit My Profile & Buddy Icon */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {/* Buddy Icon Picker */}
          <div className="win-groove" style={{ padding: 6 }}>
            <div style={{ fontWeight: 'bold', marginBottom: 5 }}>Buddy Icon (48×48):</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <div style={{ textAlign: 'center' }}>
                <BuddyIcon icon={editIcon} size={56} />
                <div style={{ fontSize: 9, color: '#444', marginTop: 2 }}>Selected</div>
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(6, 1fr)',
                    gap: 4,
                    marginBottom: 6,
                  }}
                >
                  {BUDDY_ICON_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setEditIcon(preset.key)}
                      title={preset.label}
                      style={{
                        padding: 2,
                        background: editIcon === preset.key ? '#000080' : '#c0c0c0',
                        border: '1px solid #808080',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'center',
                      }}
                    >
                      <BuddyIcon icon={preset.key} size={32} />
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <input
                    type="text"
                    className="win98-input"
                    style={{ flex: 1, fontSize: 10 }}
                    placeholder="Or paste image URL (https://...)"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                  />
                  <button
                    type="button"
                    className="win98-btn"
                    style={{ minHeight: 20, padding: '1px 6px', fontSize: 10 }}
                    onClick={() => {
                      if (customUrl.trim().startsWith('http')) {
                        setEditIcon(customUrl.trim());
                      }
                    }}
                  >
                    Use URL
                  </button>
                  <label
                    className="win98-btn"
                    style={{ minHeight: 20, padding: '1px 6px', fontSize: 10 }}
                  >
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Rich Text Editor */}
          <div>
            <div style={{ fontWeight: 'bold', marginBottom: 3 }}>
              My Profile (lyrics, quotes, links, shoutouts):
            </div>
            <RichTextToolbar
              style={editStyle}
              onChange={setEditStyle}
              onInsertText={(snippet) => setEditText((prev) => prev + snippet)}
            />
            <textarea
              className="win98-textarea"
              style={{ width: '100%', height: 85, resize: 'none', marginTop: 2 }}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              maxLength={2000}
              placeholder="Write your classic AIM profile..."
            />
          </div>

          {/* Live Preview */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 'bold', color: '#444', marginBottom: 2 }}>
              Live Preview:
            </div>
            <div
              className="win-inset"
              style={{ height: 64, overflowY: 'auto', padding: 6 }}
            >
              {renderRichText(editText, editStyle, prefs.enableEmoticons)}
            </div>
          </div>

          {savedMsg && (
            <div style={{ color: '#006600', fontWeight: 'bold', fontSize: 11 }}>{savedMsg}</div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 6,
              paddingTop: 4,
              borderTop: '1px solid #808080',
            }}
          >
            <button type="button" className="win98-btn" onClick={onClose}>
              Close
            </button>
            <button type="button" className="win98-btn primary" onClick={handleSave}>
              Save Profile
            </button>
          </div>
        </div>
      )}
    </Win98Window>
  );
}
