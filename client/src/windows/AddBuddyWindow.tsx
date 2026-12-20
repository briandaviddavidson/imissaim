import React, { useEffect, useState } from 'react';
import { BuddyGroup, DirectoryUser, UserProfile } from '@shared/types';
import { BuddyIcon, ChatBubbleIcon, RunningManIcon } from '../components/AimIcons';
import { Win98Window } from '../components/Win98Window';

interface AddBuddyWindowProps {
  currentUser: UserProfile;
  token: string;
  buddyList: BuddyGroup[];
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  minimized: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onClose: () => void;
  onAddBuddy: (screenName: string, groupId: number) => Promise<{ error?: string }>;
  onOpenIm: (screenName: string) => void;
  onOpenInfo: (screenName: string) => void;
}

export function AddBuddyWindow({
  currentUser,
  token,
  buddyList,
  x,
  y,
  zIndex,
  active,
  minimized,
  onFocus,
  onMove,
  onMinimize,
  onClose,
  onAddBuddy,
  onOpenIm,
  onOpenInfo,
}: AddBuddyWindowProps) {
  const [tab, setTab] = useState<'directory' | 'manual'>('directory');
  const [screenName, setScreenName] = useState('');
  const [groupId, setGroupId] = useState<number>(buddyList[0]?.id ?? 0);
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  const [query, setQuery] = useState('');
  const [directory, setDirectory] = useState<DirectoryUser[]>([]);
  const [loadingDir, setLoadingDir] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const inviteLink = `${window.location.origin}/?add=${encodeURIComponent(currentUser.screenName)}`;

  const handleCopyInviteLink = () => {
    navigator.clipboard?.writeText(inviteLink).catch(() => {});
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2400);
  };

  const existingNormalized = new Set(
    buddyList.flatMap((g) => g.buddies.map((b) => b.normalizedName))
  );

  const fetchDirectory = async (q: string) => {
    setLoadingDir(true);
    try {
      const resp = await fetch(`/api/users/directory?q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await resp.json();
      if (resp.ok) {
        setDirectory(
          (data.users as DirectoryUser[]).filter(
            (u) => u.normalizedName !== currentUser.normalizedName
          )
        );
      }
    } finally {
      setLoadingDir(false);
    }
  };

  useEffect(() => {
    if (tab === 'directory') {
      fetchDirectory(query);
    }
  }, [tab]);

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const res = await onAddBuddy(screenName.trim(), groupId || buddyList[0]?.id || 0);
    if (res.error) {
      setStatusMsg({ text: res.error, isError: true });
    } else {
      setStatusMsg({ text: `Added ${screenName.trim()} to your Buddy List!` });
      setScreenName('');
    }
  };

  const handleQuickAdd = async (sn: string) => {
    setStatusMsg(null);
    const res = await onAddBuddy(sn, groupId || buddyList[0]?.id || 0);
    if (res.error) {
      setStatusMsg({ text: res.error, isError: true });
    } else {
      setStatusMsg({ text: `Added ${sn} to your Buddy List!` });
    }
  };

  return (
    <Win98Window
      id="addbuddy"
      title="Add a Buddy — imissaim.com"
      icon={<RunningManIcon size={13} />}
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
      <div className="win98-tabs" style={{ paddingLeft: 2 }}>
        <button
          type="button"
          className={`win98-tab ${tab === 'directory' ? 'active' : ''}`}
          onClick={() => setTab('directory')}
        >
          Find Friends on imissaim.com
        </button>
        <button
          type="button"
          className={`win98-tab ${tab === 'manual' ? 'active' : ''}`}
          onClick={() => setTab('manual')}
        >
          Add by Screen Name
        </button>
      </div>

      <div className="win98-tab-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <label style={{ fontWeight: 'bold' }}>Add to Group:</label>
          <select
            className="win98-select"
            value={groupId || buddyList[0]?.id || 0}
            onChange={(e) => setGroupId(Number(e.target.value))}
          >
            {buddyList.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        {tab === 'directory' ? (
          <div>
            <form
              style={{ display: 'flex', gap: 4, marginBottom: 6 }}
              onSubmit={(e) => {
                e.preventDefault();
                fetchDirectory(query);
              }}
            >
              <input
                type="text"
                className="win98-input"
                style={{ flex: 1 }}
                placeholder="Search Screen Names..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="win98-btn">
                Search
              </button>
              <button
                type="button"
                className="win98-btn"
                onClick={() => {
                  setQuery('');
                  fetchDirectory('');
                }}
              >
                Refresh
              </button>
            </form>

            <div className="win-inset" style={{ height: 210, overflowY: 'auto', padding: 3 }}>
              {loadingDir ? (
                <div style={{ padding: 16, textAlign: 'center', color: '#555' }}>
                  Searching imissaim.com directory...
                </div>
              ) : directory.length === 0 ? (
                <div style={{ padding: 18, textAlign: 'center', color: '#555', lineHeight: 1.5 }}>
                  No other Screen Names found yet!
                  <br />
                  Share <b>imissaim.com</b> with friends (or open a second browser window to test
                  real-time IMs!).
                </div>
              ) : (
                directory.map((u) => {
                  const alreadyBuddy = existingNormalized.has(u.normalizedName);
                  return (
                    <div
                      key={u.normalizedName}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        padding: '4px 5px',
                        borderBottom: '1px dotted #ccc',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <BuddyIcon icon={u.buddyIcon} size={26} />
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 'bold',
                              cursor: 'pointer',
                              color: '#000080',
                              textDecoration: 'underline',
                            }}
                            onClick={() => onOpenInfo(u.screenName)}
                            title="View Buddy Info"
                          >
                            {u.screenName}
                          </div>
                          <div style={{ fontSize: 10, color: u.status === 'online' ? '#007700' : '#666' }}>
                            {u.status === 'online'
                              ? '● Online'
                              : u.status === 'away'
                              ? '● Away'
                              : u.status === 'idle'
                              ? '● Idle'
                              : '○ Offline'}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="win98-btn"
                          style={{ minHeight: 20, padding: '1px 6px', fontSize: 10 }}
                          onClick={() => onOpenIm(u.screenName)}
                        >
                          <ChatBubbleIcon size={11} />
                          IM
                        </button>
                        <button
                          type="button"
                          className="win98-btn primary"
                          style={{ minHeight: 20, padding: '1px 7px', fontSize: 10 }}
                          disabled={alreadyBuddy}
                          onClick={() => handleQuickAdd(u.screenName)}
                        >
                          {alreadyBuddy ? 'Added' : '+ Add'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleManualAdd}>
            <div style={{ marginBottom: 8 }}>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: 3 }}>
                Friend&apos;s Screen Name:
              </label>
              <input
                type="text"
                className="win98-input"
                style={{ width: '100%' }}
                value={screenName}
                onChange={(e) => setScreenName(e.target.value)}
                placeholder="e.g. xX Sk8erBoi99 Xx"
                maxLength={16}
                autoFocus
              />
            </div>
            <button type="submit" className="win98-btn primary" disabled={!screenName.trim()}>
              Add to Buddy List
            </button>
          </form>
        )}

        {statusMsg && (
          <div
            style={{
              marginTop: 8,
              padding: '4px 6px',
              background: statusMsg.isError ? '#FFF0F0' : '#EEFFEE',
              border: `1px solid ${statusMsg.isError ? '#CC0000' : '#007700'}`,
              color: statusMsg.isError ? '#990000' : '#005500',
              fontSize: 11,
            }}
          >
            {statusMsg.text}
          </div>
        )}
      </div>

      <div
        className="win-groove"
        style={{ padding: 6, marginTop: 6, background: '#FFFFF0' }}
      >
        <div style={{ fontWeight: 'bold', fontSize: 10, marginBottom: 3 }}>
          1-Click Invite Link (auto-adds each other when your friend signs up!):
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <input
            type="text"
            readOnly
            className="win98-input"
            style={{ flex: 1, fontSize: 10 }}
            value={inviteLink}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className="win98-btn" onClick={handleCopyInviteLink}>
            {copiedInvite ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
        <button type="button" className="win98-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </Win98Window>
  );
}
