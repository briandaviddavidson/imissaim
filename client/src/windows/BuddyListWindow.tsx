import React, { useMemo, useState } from 'react';
import { BuddyEntry, BuddyGroup, UserProfile } from '@shared/types';
import {
  AwayNoteIcon,
  ChatBubbleIcon,
  DoorIcon,
  InfoIcon,
  RoomPeopleIcon,
  RunningManIcon,
  WarnTriangleIcon,
} from '../components/AimIcons';
import { MenuDef, Win98Window } from '../components/Win98Window';

interface BuddyListWindowProps {
  user: UserProfile;
  buddyList: BuddyGroup[];
  onlineCount: number;
  connected: boolean;
  flashMap: Record<string, 'on' | 'off'>;
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  minimized: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onOpenIm: (screenName: string) => void;
  onOpenInfo: (screenName: string) => void;
  onEditProfile: () => void;
  onOpenAwayManager: () => void;
  onClearAway: () => void;
  onOpenAddBuddy: () => void;
  onOpenChatRooms: () => void;
  onOpenPreferences: () => void;
  onOpenAbout: () => void;
  onOpenTerms: () => void;
  onOpenDownload: () => void;
  onAddGroup: (name: string) => void;
  onRenameGroup: (groupId: number, name: string) => void;
  onDeleteGroup: (groupId: number) => void;
  onRemoveBuddy: (normalizedName: string) => void;
  onMoveBuddy: (normalizedName: string, groupId: number) => void;
  onSignOff: () => void;
}

function formatIdleMinutes(idleSince: number | null): string {
  if (!idleSince) return '';
  const mins = Math.max(1, Math.floor((Date.now() - idleSince) / 60000));
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return `${mins}m`;
}

export function BuddyListWindow({
  user,
  buddyList,
  onlineCount,
  connected,
  flashMap,
  x,
  y,
  zIndex,
  active,
  minimized,
  onFocus,
  onMove,
  onMinimize,
  onOpenIm,
  onOpenInfo,
  onEditProfile,
  onOpenAwayManager,
  onClearAway,
  onOpenAddBuddy,
  onOpenChatRooms,
  onOpenPreferences,
  onOpenAbout,
  onOpenTerms,
  onOpenDownload,
  onAddGroup,
  onRenameGroup,
  onDeleteGroup,
  onRemoveBuddy,
  onMoveBuddy,
  onSignOff,
}: BuddyListWindowProps) {
  const [tab, setTab] = useState<'online' | 'setup'>('online');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [selectedBuddy, setSelectedBuddy] = useState<BuddyEntry | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const toggleGroup = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allOfflineBuddies = useMemo(() => {
    const list: BuddyEntry[] = [];
    for (const g of buddyList) {
      for (const b of g.buddies) {
        if (b.status === 'offline') list.push(b);
      }
    }
    return list.sort((a, b) => a.screenName.localeCompare(b.screenName));
  }, [buddyList]);

  const totalBuddies = useMemo(
    () => buddyList.reduce((acc, g) => acc + g.buddies.length, 0),
    [buddyList]
  );

  const handleCopyInvite = () => {
    const inviteUrl = `${window.location.origin}/?add=${encodeURIComponent(user.screenName)}`;
    navigator.clipboard?.writeText(inviteUrl).catch(() => {});
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2600);
  };

  const handlePromptNewGroup = () => {
    const name = window.prompt('Enter name for new Buddy List group:', 'School Friends');
    if (name && name.trim()) onAddGroup(name.trim());
  };

  const handlePromptRenameGroup = () => {
    const grp = buddyList.find((g) => g.id === selectedGroupId);
    if (!grp) return;
    const next = window.prompt(`Rename group "${grp.name}" to:`, grp.name);
    if (next && next.trim()) onRenameGroup(grp.id, next.trim());
  };

  const handlePromptDirectIm = () => {
    const sn = window.prompt('Enter Screen Name to Instant Message:');
    if (sn && sn.trim()) onOpenIm(sn.trim());
  };

  const handlePromptDirectInfo = () => {
    const sn = window.prompt(
      'Enter Screen Name to view Buddy Info:',
      selectedBuddy?.screenName || ''
    );
    if (sn && sn.trim()) onOpenInfo(sn.trim());
  };

  const menus: MenuDef[] = [
    {
      label: 'My Account',
      items: [
        { label: 'Edit Profile & Buddy Icon...', onClick: onEditProfile },
        { label: 'Away Message...', onClick: onOpenAwayManager },
        ...(user.status === 'away' ? [{ label: "I'm Back (Clear Away)", onClick: onClearAway }] : []),
        { separator: true },
        { label: 'Preferences & Sounds...', onClick: onOpenPreferences },
        { separator: true },
        { label: 'Sign Off', onClick: onSignOff },
      ],
    },
    {
      label: 'People',
      items: [
        { label: 'Send Instant Message...', shortcut: 'Ctrl+I', onClick: handlePromptDirectIm },
        { label: 'Add a Buddy / Find Friends...', onClick: onOpenAddBuddy },
        { label: 'Get Buddy Info...', onClick: handlePromptDirectInfo },
        { separator: true },
        { label: 'Join Chat Rooms...', onClick: onOpenChatRooms },
        { label: 'Add New Group...', onClick: handlePromptNewGroup },
      ],
    },
    {
      label: 'Help',
      items: [
        { label: 'Copy My Screen Name Invite', onClick: handleCopyInvite },
        { label: 'Download Desktop App...', onClick: onOpenDownload },
        { separator: true },
        { label: 'Terms, Privacy & Guidelines', onClick: onOpenTerms },
        { label: 'About I Miss AIM (imissaim.com)', onClick: onOpenAbout },
      ],
    },
  ];

  return (
    <Win98Window
      id="buddylist"
      title={`${user.screenName}'s Buddy List`}
      icon={<RunningManIcon size={14} />}
      x={x}
      y={y}
      width={246}
      height={495}
      minWidth={220}
      minHeight={380}
      zIndex={zIndex}
      active={active}
      minimized={minimized}
      menus={menus}
      onFocus={onFocus}
      onMove={onMove}
      onMinimize={onMinimize}
      onClose={onMinimize}
    >
      {/* Classic AIM Header Banner */}
      <div className="aim-banner">
        <div className="aim-banner-brand">
          <RunningManIcon size={24} />
          <div>
            <div className="aim-banner-title">I Miss AIM</div>
            <div className="aim-banner-sub">imissaim.com</div>
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 10, color: '#FFD200' }}>
          <div>{onlineCount} online</div>
          <div style={{ color: '#CFE0FF', fontSize: 9 }}>
            {connected ? '● Connected' : '○ Reconnecting'}
          </div>
        </div>
      </div>

      {/* Away Banner when currently Away */}
      {user.status === 'away' && (
        <div
          style={{
            background: '#FFF3A1',
            border: '1px solid #B59500',
            padding: '4px 6px',
            marginBottom: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
            <AwayNoteIcon size={14} />
            <span
              style={{
                fontWeight: 'bold',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={user.awayMessage || ''}
            >
              Away: {user.awayTitle || 'Away'}
            </span>
          </div>
          <button
            type="button"
            className="win98-btn"
            style={{ minHeight: 18, padding: '1px 6px', fontSize: 10 }}
            onClick={onClearAway}
          >
            I&apos;m Back
          </button>
        </div>
      )}

      {copiedNotice && (
        <div
          style={{
            background: '#DDFFDD',
            border: '1px solid #007700',
            color: '#005500',
            padding: '3px 6px',
            marginBottom: 4,
            fontSize: 10,
          }}
        >
          Invite link copied! Friends who open it will auto-add <b>{user.screenName}</b>.
        </div>
      )}

      {/* Tabs: Online | List Setup */}
      <div className="win98-tabs" style={{ paddingLeft: 2 }}>
        <button
          type="button"
          className={`win98-tab ${tab === 'online' ? 'active' : ''}`}
          onClick={() => setTab('online')}
        >
          Online
        </button>
        <button
          type="button"
          className={`win98-tab ${tab === 'setup' ? 'active' : ''}`}
          onClick={() => setTab('setup')}
        >
          List Setup
        </button>
      </div>

      {/* Tab Content */}
      <div
        className="win98-tab-panel"
        style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: 4 }}
      >
        {tab === 'online' ? (
          <div className="win-inset buddy-tree">
            {totalBuddies === 0 ? (
              <div style={{ padding: '18px 10px', textAlign: 'center', color: '#555' }}>
                <div style={{ fontWeight: 'bold', color: '#000', marginBottom: 6 }}>
                  Your Buddy List is empty!
                </div>
                <div style={{ marginBottom: 10, lineHeight: 1.4 }}>
                  Add friends by Screen Name, browse who&apos;s online, or send your 1-click invite
                  link!
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'center' }}>
                  <button type="button" className="win98-btn primary" onClick={onOpenAddBuddy}>
                    + Add Buddy / Find Friends
                  </button>
                  <button type="button" className="win98-btn" onClick={onOpenChatRooms}>
                    Join #IMissAIM Chat Room
                  </button>
                  <button type="button" className="win98-btn" onClick={handleCopyInvite}>
                    Copy My Invite Link
                  </button>
                </div>
              </div>
            ) : (
              <>
                {buddyList.map((group) => {
                  const onlineInGroup = group.buddies.filter((b) => b.status !== 'offline');
                  const key = `g-${group.id}`;
                  const isClosed = Boolean(collapsed[key]);
                  return (
                    <div key={group.id}>
                      <div className="buddy-group-header" onClick={() => toggleGroup(key)}>
                        <span style={{ fontFamily: 'monospace', fontSize: 10 }}>
                          {isClosed ? '▸' : '▾'}
                        </span>
                        <span>
                          {group.name} ({onlineInGroup.length}/{group.buddies.length})
                        </span>
                      </div>
                      {!isClosed &&
                        onlineInGroup.map((buddy) => {
                          const flash = flashMap[buddy.normalizedName];
                          const isSelected =
                            selectedBuddy?.normalizedName === buddy.normalizedName;
                          return (
                            <div
                              key={buddy.normalizedName}
                              className={`buddy-row ${buddy.status} ${isSelected ? 'selected' : ''} ${
                                flash === 'on' ? 'just-signed-on' : ''
                              }`}
                              onClick={() => setSelectedBuddy(buddy)}
                              onDoubleClick={() => onOpenIm(buddy.screenName)}
                              title={
                                buddy.status === 'away' && buddy.awayMessage
                                  ? `Away: ${buddy.awayMessage}`
                                  : `Double-click to IM ${buddy.screenName}`
                              }
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  minWidth: 0,
                                }}
                              >
                                {flash === 'on' ? (
                                  <DoorIcon open size={12} />
                                ) : buddy.status === 'away' ? (
                                  <AwayNoteIcon size={12} />
                                ) : null}
                                <span
                                  style={{
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {buddy.screenName}
                                </span>
                              </div>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  flexShrink: 0,
                                  fontSize: 10,
                                }}
                              >
                                {buddy.status === 'idle' && (
                                  <span>({formatIdleMinutes(buddy.idleSince)})</span>
                                )}
                                {buddy.warningLevel > 0 && (
                                  <span
                                    title={`Warning Level: ${buddy.warningLevel}%`}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}
                                  >
                                    <WarnTriangleIcon size={11} />
                                    {buddy.warningLevel}%
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  );
                })}

                {/* Offline Section */}
                <div>
                  <div className="buddy-group-header" onClick={() => toggleGroup('offline')}>
                    <span style={{ fontFamily: 'monospace', fontSize: 10 }}>
                      {collapsed['offline'] ? '▸' : '▾'}
                    </span>
                    <span style={{ color: '#555' }}>
                      Offline ({allOfflineBuddies.length}/{totalBuddies})
                    </span>
                  </div>
                  {!collapsed['offline'] &&
                    allOfflineBuddies.map((buddy) => {
                      const flash = flashMap[buddy.normalizedName];
                      const isSelected = selectedBuddy?.normalizedName === buddy.normalizedName;
                      return (
                        <div
                          key={buddy.normalizedName}
                          className={`buddy-row offline ${isSelected ? 'selected' : ''} ${
                            flash === 'off' ? 'just-signed-off' : ''
                          }`}
                          onClick={() => setSelectedBuddy(buddy)}
                          onDoubleClick={() => onOpenIm(buddy.screenName)}
                          title="Offline — double-click to view history or leave an IM"
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {flash === 'off' && <DoorIcon open={false} size={12} />}
                            <span>{buddy.screenName}</span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </>
            )}
          </div>
        ) : (
          /* List Setup Tab */
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, gap: 4 }}>
            <div className="win-inset buddy-tree">
              {buddyList.map((group) => {
                const isGroupSelected = selectedGroupId === group.id;
                return (
                  <div key={group.id}>
                    <div
                      className="buddy-group-header"
                      style={{
                        background: isGroupSelected ? '#000080' : undefined,
                        color: isGroupSelected ? '#FFFFFF' : undefined,
                      }}
                      onClick={() => {
                        setSelectedGroupId(group.id);
                        setSelectedBuddy(null);
                      }}
                    >
                      <span>📁 {group.name}</span>
                      <span style={{ fontWeight: 'normal', opacity: 0.8 }}>
                        ({group.buddies.length})
                      </span>
                    </div>
                    {group.buddies.map((b) => {
                      const isSel = selectedBuddy?.normalizedName === b.normalizedName;
                      return (
                        <div
                          key={b.normalizedName}
                          className={`buddy-row ${isSel ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedBuddy(b);
                            setSelectedGroupId(group.id);
                          }}
                        >
                          <span>{b.screenName}</span>
                          <select
                            className="win98-select"
                            style={{ fontSize: 9, padding: '0 2px', height: 16 }}
                            value={group.id}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => onMoveBuddy(b.normalizedName, Number(e.target.value))}
                            title="Move buddy to another group"
                          >
                            {buddyList.map((gOpt) => (
                              <option key={gOpt.id} value={gOpt.id}>
                                {gOpt.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
              <button type="button" className="win98-btn" onClick={onOpenAddBuddy}>
                + Add Buddy
              </button>
              <button type="button" className="win98-btn" onClick={handlePromptNewGroup}>
                + Add Group
              </button>
              <button
                type="button"
                className="win98-btn"
                disabled={!selectedGroupId}
                onClick={handlePromptRenameGroup}
              >
                Rename Group
              </button>
              <button
                type="button"
                className="win98-btn"
                disabled={!selectedBuddy && !selectedGroupId}
                onClick={() => {
                  if (selectedBuddy) {
                    onRemoveBuddy(selectedBuddy.normalizedName);
                    setSelectedBuddy(null);
                  } else if (selectedGroupId) {
                    onDeleteGroup(selectedGroupId);
                    setSelectedGroupId(null);
                  }
                }}
              >
                Delete Selected
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Classic AIM Action Buttons */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 3,
          marginTop: 5,
        }}
      >
        <button
          type="button"
          className="win98-btn"
          style={{ flexDirection: 'column', padding: '3px 2px', gap: 1, fontSize: 10 }}
          onClick={() => {
            if (selectedBuddy) onOpenIm(selectedBuddy.screenName);
            else handlePromptDirectIm();
          }}
          title="Send Instant Message"
        >
          <ChatBubbleIcon size={14} />
          <span>IM</span>
        </button>
        <button
          type="button"
          className="win98-btn"
          style={{ flexDirection: 'column', padding: '3px 2px', gap: 1, fontSize: 10 }}
          onClick={() => {
            if (selectedBuddy) onOpenInfo(selectedBuddy.screenName);
            else onEditProfile();
          }}
          title={selectedBuddy ? `Get Info for ${selectedBuddy.screenName}` : 'My Profile'}
        >
          <InfoIcon size={14} />
          <span>Info</span>
        </button>
        <button
          type="button"
          className="win98-btn"
          style={{ flexDirection: 'column', padding: '3px 2px', gap: 1, fontSize: 10 }}
          onClick={onOpenChatRooms}
          title="Join Classic Chat Rooms"
        >
          <RoomPeopleIcon size={14} />
          <span>Chat</span>
        </button>
        <button
          type="button"
          className="win98-btn"
          style={{ flexDirection: 'column', padding: '3px 2px', gap: 1, fontSize: 10 }}
          onClick={onOpenAwayManager}
          title="Set Away Message"
        >
          <AwayNoteIcon size={14} />
          <span>Away</span>
        </button>
      </div>

      {/* Status Bar */}
      <div className="win98-statusbar" style={{ marginTop: 4 }}>
        <div className="win98-status-panel" title="Your current status">
          {user.status === 'away'
            ? 'Away'
            : user.status === 'idle'
            ? 'Idle'
            : 'Online'}
        </div>
        <div className="win98-status-panel" style={{ flex: '0 0 74px', textAlign: 'center' }}>
          Warn: {user.warningLevel}%
        </div>
      </div>
    </Win98Window>
  );
}
