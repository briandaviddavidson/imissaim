import React, { useEffect, useRef, useState } from 'react';
import {
  BuddyEntry,
  DEFAULT_TEXT_STYLE,
  DirectMessage,
  TextStyle,
  UserPreferences,
  UserProfile,
} from '@shared/types';
import {
  AwayNoteIcon,
  BuddyIcon,
  ChatBubbleIcon,
  InfoIcon,
  WarnTriangleIcon,
} from '../components/AimIcons';
import { RichTextToolbar } from '../components/RichTextToolbar';
import { MenuDef, Win98Window } from '../components/Win98Window';
import { FONT_SIZE_MAP, renderRichText } from '../utils/richText';

interface ImWindowProps {
  id: string;
  currentUser: UserProfile;
  buddyScreenName: string;
  buddyNormalized: string;
  buddyEntry?: BuddyEntry;
  messages: DirectMessage[];
  isTyping: boolean;
  isBlocked: boolean;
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
  onSendMessage: (
    toScreenName: string,
    text: string,
    style: TextStyle
  ) => Promise<{ error?: string; recipientOffline?: boolean }>;
  onTypingChange: (toScreenName: string, isTyping: boolean) => void;
  onOpenInfo: (screenName: string) => void;
  onWarnUser: (screenName: string, anonymous: boolean) => Promise<{ error?: string; newLevel?: number }>;
  onToggleBlock: (normalizedName: string, block: boolean) => void;
  onAddToBuddyList: (screenName: string) => void;
  onClearLocalTranscript: () => void;
  onInviteToRoom: (screenName: string) => void;
}

export function ImWindow({
  id,
  currentUser,
  buddyScreenName,
  buddyNormalized,
  buddyEntry,
  messages,
  isTyping,
  isBlocked,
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
  onTypingChange,
  onOpenInfo,
  onWarnUser,
  onToggleBlock,
  onAddToBuddyList,
  onClearLocalTranscript,
  onInviteToRoom,
}: ImWindowProps) {
  const [draft, setDraft] = useState('');
  const [style, setStyle] = useState<TextStyle>(() => {
    try {
      const saved = localStorage.getItem('imissaim_text_style');
      if (saved) return { ...DEFAULT_TEXT_STYLE, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return { ...DEFAULT_TEXT_STYLE };
  });
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [showWarnDialog, setShowWarnDialog] = useState(false);
  const [warnAnon, setWarnAnon] = useState(false);

  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const isTypingSentRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem('imissaim_text_style', JSON.stringify(style));
    } catch {
      // ignore
    }
  }, [style]);

  useEffect(() => {
    const el = transcriptRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, isTyping]);

  useEffect(() => {
    if (active && !minimized) {
      inputRef.current?.focus();
    }
  }, [active, minimized]);

  const stopTyping = () => {
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (isTypingSentRef.current) {
      isTypingSentRef.current = false;
      onTypingChange(buddyScreenName, false);
    }
  };

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (val.trim().length > 0) {
      if (!isTypingSentRef.current) {
        isTypingSentRef.current = true;
        onTypingChange(buddyScreenName, true);
      }
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => {
        isTypingSentRef.current = false;
        onTypingChange(buddyScreenName, false);
      }, 2500);
    } else {
      stopTyping();
    }
  };

  const handleSend = async () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setStatusNotice(null);
    stopTyping();
    const res = await onSendMessage(buddyScreenName, trimmed, style);
    if (res.error) {
      setStatusNotice(res.error);
      return;
    }
    setDraft('');
    if (res.recipientOffline) {
      setStatusNotice(
        `${buddyScreenName} is currently offline. Your IM was saved to their message history.`
      );
    }
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleConfirmWarn = async () => {
    setShowWarnDialog(false);
    const res = await onWarnUser(buddyScreenName, warnAnon);
    if (res.error) {
      setStatusNotice(res.error);
    } else {
      setStatusNotice(
        `You warned ${buddyScreenName}${warnAnon ? ' anonymously' : ''}. Their warning level is now ${res.newLevel}%.`
      );
    }
  };

  const warnLevel = buddyEntry?.warningLevel ?? 0;
  const titleText =
    warnLevel > 0
      ? `${buddyScreenName} - Instant Message (Warning: ${warnLevel}%)`
      : `${buddyScreenName} - Instant Message`;

  const menus: MenuDef[] = [
    {
      label: 'File',
      items: [
        { label: 'Clear Window Text', onClick: onClearLocalTranscript },
        { separator: true },
        { label: 'Close', shortcut: 'Esc', onClick: onClose },
      ],
    },
    {
      label: 'People',
      items: [
        { label: `Get ${buddyScreenName}'s Info`, onClick: () => onOpenInfo(buddyScreenName) },
        {
          label: 'Add to Buddy List',
          disabled: Boolean(buddyEntry),
          onClick: () => onAddToBuddyList(buddyScreenName),
        },
        { separator: true },
        { label: 'Invite to Chat Room...', onClick: () => onInviteToRoom(buddyScreenName) },
        { label: 'Warn...', onClick: () => setShowWarnDialog(true) },
        {
          label: isBlocked ? 'Unblock User' : 'Block User',
          onClick: () => onToggleBlock(buddyNormalized, !isBlocked),
        },
      ],
    },
  ];

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });

  return (
    <Win98Window
      id={id}
      title={titleText}
      icon={<ChatBubbleIcon size={13} />}
      x={x}
      y={y}
      width={460}
      height={390}
      minWidth={360}
      minHeight={300}
      zIndex={zIndex}
      active={active}
      flashing={flashing}
      minimized={minimized}
      menus={menus}
      onFocus={onFocus}
      onMove={onMove}
      onMinimize={onMinimize}
      onClose={onClose}
    >
      {/* Buddy Away / Offline / Warning Status Strip */}
      {(buddyEntry?.status === 'away' || buddyEntry?.status === 'offline' || isBlocked || warnLevel > 0) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            padding: '3px 6px',
            marginBottom: 3,
            background: isBlocked
              ? '#FFD8D8'
              : buddyEntry?.status === 'away'
              ? '#FFF5BA'
              : '#E8E8E8',
            border: '1px solid #808080',
            fontSize: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
            {isBlocked ? (
              <span style={{ color: '#990000', fontWeight: 'bold' }}>
                You have blocked {buddyScreenName}.
              </span>
            ) : buddyEntry?.status === 'away' ? (
              <>
                <AwayNoteIcon size={12} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <b>{buddyScreenName} is Away:</b> {buddyEntry.awayMessage || 'Away from computer'}
                </span>
              </>
            ) : buddyEntry?.status === 'offline' ? (
              <span style={{ color: '#555' }}>
                {buddyScreenName} is currently offline.
              </span>
            ) : (
              <span>
                <b>{buddyScreenName}</b>
              </span>
            )}
          </div>
          {warnLevel > 0 && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
              <WarnTriangleIcon size={12} />
              <b>{warnLevel}%</b>
            </span>
          )}
        </div>
      )}

      {/* Chat Transcript */}
      <div
        ref={transcriptRef}
        className="win-inset im-transcript"
        style={{ flex: 1, minHeight: 110, marginBottom: 4 }}
      >
        {messages.length === 0 ? (
          <div style={{ color: '#777', fontStyle: 'italic', fontSize: 11 }}>
            Send an Instant Message to {buddyScreenName}...
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.fromNormalized === currentUser.normalizedName;
            return (
              <div key={msg.id} className="im-line">
                {msg.isAutoResponse ? (
                  <div>
                    <span className="im-auto-banner">
                      Auto response from {msg.from}
                      {prefs.showTimestamps ? ` (${formatTime(msg.timestamp)})` : ''}:{' '}
                    </span>
                    {renderRichText(msg.text, msg.style, prefs.enableEmoticons)}
                  </div>
                ) : (
                  <div>
                    <span className={isSelf ? 'im-sender-self' : 'im-sender-buddy'}>
                      {msg.from}
                    </span>
                    {prefs.showTimestamps && (
                      <span className="im-timestamp">({formatTime(msg.timestamp)})</span>
                    )}
                    <span className={isSelf ? 'im-sender-self' : 'im-sender-buddy'}>: </span>
                    {renderRichText(msg.text, msg.style, prefs.enableEmoticons)}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Typing / Notice Line */}
      <div
        style={{
          minHeight: 15,
          fontSize: 10,
          color: statusNotice ? '#990000' : '#444444',
          padding: '0 2px 2px 2px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {statusNotice ? statusNotice : isTyping ? `${buddyScreenName} is typing...` : '\u00A0'}
      </div>

      {/* Rich Text Formatting Toolbar */}
      <RichTextToolbar
        style={style}
        onChange={setStyle}
        onInsertText={(snippet) => {
          setDraft((prev) => prev + snippet);
          inputRef.current?.focus();
        }}
      />

      {/* Compose Area + Classic Buddy Icon */}
      <div style={{ display: 'flex', gap: 5, marginTop: 3, height: 74 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
          }}
        >
          <BuddyIcon icon={buddyEntry?.buddyIcon} size={50} />
          <span style={{ fontSize: 9, color: '#444', maxWidth: 54, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {buddyScreenName}
          </span>
        </div>

        <textarea
          ref={inputRef}
          className="win98-textarea"
          value={draft}
          onChange={(e) => handleDraftChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Message ${buddyScreenName}... (Enter to send)`}
          style={{
            flex: 1,
            resize: 'none',
            fontFamily: style.fontFamily,
            fontSize: FONT_SIZE_MAP[style.fontSize] || '14px',
            color: style.color,
            backgroundColor: style.bgColor === 'transparent' ? '#FFFFFF' : style.bgColor,
            fontWeight: style.bold ? 'bold' : 'normal',
            fontStyle: style.italic ? 'italic' : 'normal',
            textDecoration: style.underline ? 'underline' : 'none',
          }}
        />
      </div>

      {/* Classic AIM Bottom Action Buttons */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 5,
          paddingTop: 4,
          borderTop: '1px solid #808080',
        }}
      >
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="win98-btn"
            onClick={() => setShowWarnDialog(true)}
            title="Warn this user (increases their Warning Level!)"
          >
            <WarnTriangleIcon size={12} />
            Warn
          </button>
          <button
            type="button"
            className="win98-btn"
            onClick={() => onToggleBlock(buddyNormalized, !isBlocked)}
            title={isBlocked ? 'Unblock user' : 'Block user'}
          >
            {isBlocked ? 'Unblock' : 'Block'}
          </button>
          <button
            type="button"
            className="win98-btn"
            onClick={() => onOpenInfo(buddyScreenName)}
            title="View Buddy Info & Profile"
          >
            <InfoIcon size={12} />
            Info
          </button>
        </div>

        <button
          type="button"
          className="win98-btn primary"
          onClick={handleSend}
          disabled={!draft.trim()}
          style={{ minWidth: 74 }}
        >
          Send
        </button>
      </div>

      {/* Inline Classic Warn Confirmation Overlay */}
      {showWarnDialog && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 40,
          }}
        >
          <div className="win-outset" style={{ width: 280, padding: 3 }}>
            <div className="win98-titlebar" style={{ cursor: 'default', marginBottom: 6 }}>
              <div className="win98-titlebar-left">
                <WarnTriangleIcon size={12} />
                <span>Warn {buddyScreenName}</span>
              </div>
            </div>
            <div style={{ padding: '4px 8px 8px 8px' }}>
              <p style={{ margin: '0 0 8px 0', lineHeight: 1.4 }}>
                Are you sure you want to warn <b>{buddyScreenName}</b>? Warning increases their
                warning level (+10%, or +5% if anonymous).
              </p>
              <label style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 10 }}>
                <input
                  type="checkbox"
                  checked={warnAnon}
                  onChange={(e) => setWarnAnon(e.target.checked)}
                />
                <span>Warn anonymously (+5%)</span>
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                <button
                  type="button"
                  className="win98-btn"
                  onClick={() => setShowWarnDialog(false)}
                >
                  Cancel
                </button>
                <button type="button" className="win98-btn primary" onClick={handleConfirmWarn}>
                  Warn User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Win98Window>
  );
}
