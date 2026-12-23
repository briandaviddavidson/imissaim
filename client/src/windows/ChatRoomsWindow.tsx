import React, { useEffect, useRef, useState } from 'react';
import {
  ChatRoomState,
  ChatRoomSummary,
  DEFAULT_TEXT_STYLE,
  TextStyle,
  UserPreferences,
  UserProfile,
} from '@shared/types';
import { AwayNoteIcon, RoomPeopleIcon } from '../components/AimIcons';
import { RichTextToolbar } from '../components/RichTextToolbar';
import { Win98Window } from '../components/Win98Window';
import { FONT_SIZE_MAP, renderRichText } from '../utils/richText';

interface ChatLobbyWindowProps {
  rooms: ChatRoomSummary[];
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  minimized: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onClose: () => void;
  onJoinRoom: (roomName: string, topic?: string) => void;
  onRefresh: () => void;
}

export function ChatLobbyWindow({
  rooms,
  x,
  y,
  zIndex,
  active,
  minimized,
  onFocus,
  onMove,
  onMinimize,
  onClose,
  onJoinRoom,
  onRefresh,
}: ChatLobbyWindowProps) {
  const [selectedRoom, setSelectedRoom] = useState<string>(rooms[0]?.name || 'IMissAIM');
  const [customRoom, setCustomRoom] = useState('');

  const handleCreateJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customRoom.replace(/^#+/, '').trim();
    if (!cleaned) return;
    onJoinRoom(cleaned);
    setCustomRoom('');
  };

  return (
    <Win98Window
      id="chatlobby"
      title="Chat Rooms — imissaim.com"
      icon={<RoomPeopleIcon size={13} />}
      x={x}
      y={y}
      width={400}
      zIndex={zIndex}
      active={active}
      minimized={minimized}
      onFocus={onFocus}
      onMove={onMove}
      onMinimize={onMinimize}
      onClose={onClose}
    >
      <div style={{ marginBottom: 6, fontWeight: 'bold' }}>
        Public Chat Rooms (double-click to enter):
      </div>

      <div className="win-inset" style={{ height: 175, overflowY: 'auto', padding: 2, marginBottom: 8 }}>
        {rooms.map((r) => (
          <div
            key={r.name}
            onClick={() => setSelectedRoom(r.name)}
            onDoubleClick={() => onJoinRoom(r.name)}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '4px 6px',
              cursor: 'pointer',
              background: selectedRoom === r.name ? '#000080' : 'transparent',
              color: selectedRoom === r.name ? '#FFFFFF' : '#000000',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 'bold' }}>#{r.name}</div>
              <div
                style={{
                  fontSize: 10,
                  opacity: 0.85,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 280,
                }}
              >
                {r.topic}
              </div>
            </div>
            <span style={{ fontSize: 10, fontWeight: 'bold', flexShrink: 0 }}>
              {r.memberCount} {r.memberCount === 1 ? 'person' : 'people'}
            </span>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleCreateJoin}
        style={{ display: 'flex', gap: 5, alignItems: 'center', marginBottom: 8 }}
      >
        <label style={{ fontWeight: 'bold', whiteSpace: 'nowrap' }}>Create / Join #:</label>
        <input
          type="text"
          className="win98-input"
          style={{ flex: 1 }}
          value={customRoom}
          onChange={(e) => setCustomRoom(e.target.value)}
          placeholder="RoomName (e.g. CoolKids)"
          maxLength={28}
        />
        <button type="submit" className="win98-btn" disabled={!customRoom.trim()}>
          Go
        </button>
      </form>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          paddingTop: 5,
          borderTop: '1px solid #808080',
        }}
      >
        <button type="button" className="win98-btn" onClick={onRefresh}>
          Refresh List
        </button>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="win98-btn" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="win98-btn primary"
            onClick={() => onJoinRoom(selectedRoom)}
          >
            Enter #{selectedRoom}
          </button>
        </div>
      </div>
    </Win98Window>
  );
}

interface ChatRoomWindowProps {
  id: string;
  room: ChatRoomState;
  currentUser: UserProfile;
  prefs: UserPreferences;
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  flashing: boolean;
  minimized: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onClose: () => void;
  onSendMessage: (roomName: string, text: string, style: TextStyle) => Promise<{ error?: string }>;
  onOpenIm: (screenName: string) => void;
  onOpenInfo: (screenName: string) => void;
  onInviteBuddy: (roomName: string) => void;
}

export function ChatRoomWindow({
  id,
  room,
  currentUser,
  prefs,
  x,
  y,
  zIndex,
  active,
  flashing,
  minimized,
  onFocus,
  onMove,
  onMinimize,
  onClose,
  onSendMessage,
  onOpenIm,
  onOpenInfo,
  onInviteBuddy,
}: ChatRoomWindowProps) {
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [style, setStyle] = useState<TextStyle>({ ...DEFAULT_TEXT_STYLE });
  const transcriptRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = transcriptRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [room.messages.length]);

  const handleSend = async () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setSendError(null);
    const res = await onSendMessage(room.name, trimmed, style);
    if (res.error) {
      setSendError(res.error);
      return;
    }
    // Keep anything typed while waiting for the server.
    setDraft((prev) => (prev.trim() === trimmed ? '' : prev));
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return (
    <Win98Window
      id={id}
      title={`Chat Room: #${room.name} (${room.members.length} here)`}
      icon={<RoomPeopleIcon size={13} />}
      x={x}
      y={y}
      width={540}
      height={400}
      minWidth={420}
      minHeight={320}
      zIndex={zIndex}
      active={active}
      flashing={flashing}
      minimized={minimized}
      onFocus={onFocus}
      onMove={onMove}
      onMinimize={onMinimize}
      onClose={onClose}
    >
      <div
        style={{
          padding: '2px 6px',
          marginBottom: 4,
          background: '#E8EEF8',
          border: '1px solid #808080',
          fontSize: 10,
        }}
      >
        <b>Topic:</b> {room.topic}
      </div>

      {/* Main Split: Transcript + Member List */}
      <div style={{ display: 'flex', gap: 5, flex: 1, minHeight: 0, marginBottom: 4 }}>
        <div
          ref={transcriptRef}
          className="win-inset im-transcript"
          style={{ flex: 1 }}
        >
          {room.messages.map((m) =>
            m.isSystem ? (
              <div key={m.id} className="im-system-line">
                *** {m.text}
              </div>
            ) : (
              <div key={m.id} className="im-line">
                <span
                  className={
                    m.fromNormalized === currentUser.normalizedName
                      ? 'im-sender-self'
                      : 'im-sender-buddy'
                  }
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    if (m.fromNormalized !== currentUser.normalizedName) onOpenIm(m.from);
                  }}
                >
                  {m.from}
                </span>
                {prefs.showTimestamps && (
                  <span className="im-timestamp">({formatTime(m.timestamp)})</span>
                )}
                <span
                  className={
                    m.fromNormalized === currentUser.normalizedName
                      ? 'im-sender-self'
                      : 'im-sender-buddy'
                  }
                >
                  :{' '}
                </span>
                {renderRichText(m.text, m.style, prefs.enableEmoticons)}
              </div>
            )
          )}
        </div>

        {/* Right People List */}
        <div style={{ width: 145, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontWeight: 'bold', fontSize: 10 }}>
            {room.members.length} People Here
          </div>
          <div className="win-inset" style={{ flex: 1, overflowY: 'auto', padding: 2 }}>
            {room.members.map((m) => (
              <div
                key={m.normalizedName}
                onClick={() => setSelectedMember(m.screenName)}
                onDoubleClick={() => {
                  if (m.normalizedName !== currentUser.normalizedName) onOpenIm(m.screenName);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: '2px 4px',
                  cursor: 'pointer',
                  background: selectedMember === m.screenName ? '#000080' : 'transparent',
                  color: selectedMember === m.screenName ? '#FFFFFF' : '#000000',
                  fontSize: 11,
                }}
                title="Double-click to IM"
              >
                {m.status === 'away' && <AwayNoteIcon size={11} />}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {m.screenName}
                </span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 3 }}>
            <button
              type="button"
              className="win98-btn"
              style={{ flex: 1, padding: '1px 4px', fontSize: 10 }}
              disabled={!selectedMember || selectedMember === currentUser.screenName}
              onClick={() => selectedMember && onOpenIm(selectedMember)}
            >
              IM
            </button>
            <button
              type="button"
              className="win98-btn"
              style={{ flex: 1, padding: '1px 4px', fontSize: 10 }}
              disabled={!selectedMember}
              onClick={() => selectedMember && onOpenInfo(selectedMember)}
            >
              Info
            </button>
          </div>
        </div>
      </div>

      <RichTextToolbar
        style={style}
        onChange={setStyle}
        onInsertText={(s) => setDraft((prev) => prev + s)}
      />

      {sendError && (
        <div role="alert" style={{ fontSize: 11, color: '#a00000', marginTop: 3 }}>
          {sendError}
        </div>
      )}

      <div style={{ display: 'flex', gap: 5, marginTop: 3 }}>
        <input
          type="text"
          className="win98-input"
          style={{
            flex: 1,
            fontFamily: style.fontFamily,
            fontSize: FONT_SIZE_MAP[style.fontSize] || '13px',
            color: style.color,
            fontWeight: style.bold ? 'bold' : 'normal',
            fontStyle: style.italic ? 'italic' : 'normal',
            textDecoration: style.underline ? 'underline' : 'none',
          }}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder={`Chat in #${room.name}...`}
        />
        <button type="button" className="win98-btn" onClick={() => onInviteBuddy(room.name)}>
          Invite
        </button>
        <button
          type="button"
          className="win98-btn primary"
          onClick={handleSend}
          disabled={!draft.trim()}
        >
          Send
        </button>
      </div>
    </Win98Window>
  );
}
