import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  AwayMessagePreset,
  BuddyEntry,
  BuddyGroup,
  ChatRoomMessage,
  ChatRoomState,
  ChatRoomSummary,
  DEFAULT_PREFERENCES,
  DirectMessage,
  TextStyle,
  UserPreferences,
  UserProfile,
  normalizeScreenName,
} from '@shared/types';
import { playAimSound } from './audio/aimSounds';
import {
  AwayNoteIcon,
  ChatBubbleIcon,
  InfoIcon,
  RoomPeopleIcon,
  RunningManIcon,
  SoundIcon,
  WarnTriangleIcon,
} from './components/AimIcons';
import { AboutWindow } from './windows/AboutWindow';
import { AddBuddyWindow } from './windows/AddBuddyWindow';
import { AwayWindow } from './windows/AwayWindow';
import { BuddyListWindow } from './windows/BuddyListWindow';
import { ChatLobbyWindow, ChatRoomWindow } from './windows/ChatRoomsWindow';
import { DownloadWindow } from './windows/DownloadWindow';
import { ImWindow } from './windows/ImWindow';
import { PreferencesWindow } from './windows/PreferencesWindow';
import { ProfileWindow } from './windows/ProfileWindow';
import { SignOnWindow } from './windows/SignOnWindow';
import { TermsWindow } from './windows/TermsWindow';

declare global {
  interface Window {
    imissaimDesktop?: {
      isDesktop: boolean;
      setUnreadCount: (count: number) => void;
      notifyIncomingIm: (title: string, body: string) => void;
    };
  }
}

interface WindowMeta {
  x: number;
  y: number;
  zIndex: number;
  minimized: boolean;
  unread?: boolean;
}

interface ImTabInfo {
  normalizedName: string;
  screenName: string;
}

interface AlertDialogState {
  id: string;
  title: string;
  body: string;
  kind: 'warn' | 'invite' | 'info';
  roomToJoin?: string;
}

function loadPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem('imissaim_prefs');
    if (raw) return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { ...DEFAULT_PREFERENCES };
}

function loadSavedScreenNames(): string[] {
  try {
    const raw = localStorage.getItem('imissaim_screen_names');
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

function rememberScreenName(sn: string): string[] {
  const prev = loadSavedScreenNames().filter(
    (s) => normalizeScreenName(s) !== normalizeScreenName(sn)
  );
  const next = [sn, ...prev].slice(0, 8);
  try {
    localStorage.setItem('imissaim_screen_names', JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('imissaim_token'));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [savedNames, setSavedNames] = useState<string[]>(loadSavedScreenNames);
  const [pendingInvite, setPendingInvite] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const addParam = params.get('add')?.trim();
    return addParam || null;
  });
  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);

  const [buddyList, setBuddyList] = useState<BuddyGroup[]>([]);
  const [awayPresets, setAwayPresets] = useState<AwayMessagePreset[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [rooms, setRooms] = useState<ChatRoomSummary[]>([]);
  const [joinedRooms, setJoinedRooms] = useState<Record<string, ChatRoomState>>({});

  const [conversations, setConversations] = useState<Record<string, DirectMessage[]>>({});
  const [openIms, setOpenIms] = useState<ImTabInfo[]>([]);
  const [typingMap, setTypingMap] = useState<Record<string, boolean>>({});
  const [flashMap, setFlashMap] = useState<Record<string, 'on' | 'off'>>({});

  const [openProfileViews, setOpenProfileViews] = useState<string[]>([]);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showAwayWindow, setShowAwayWindow] = useState(false);
  const [showAddBuddy, setShowAddBuddy] = useState(false);
  const [showChatLobby, setShowChatLobby] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showDownload, setShowDownload] = useState(false);
  const [startMenuOpen, setStartMenuOpen] = useState(false);

  const [alertDialogs, setAlertDialogs] = useState<AlertDialogState[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(loadPrefs);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  );

  // Window manager state
  const zCounterRef = useRef(20);
  const cascadeRef = useRef(0);
  const [activeWinId, setActiveWinId] = useState<string>('signon');
  const [winMeta, setWinMeta] = useState<Record<string, WindowMeta>>(() => ({
    signon: {
      x: Math.max(40, Math.floor((window.innerWidth - 272) / 2)),
      y: Math.max(40, Math.floor((window.innerHeight - 400) / 2)),
      zIndex: 10,
      minimized: false,
    },
    buddylist: {
      x: Math.max(20, window.innerWidth - 272),
      y: 22,
      zIndex: 11,
      minimized: false,
    },
  }));

  const socketRef = useRef<Socket | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const activeWinRef = useRef(activeWinId);
  activeWinRef.current = activeWinId;
  const winMetaRef = useRef(winMeta);
  winMetaRef.current = winMeta;
  const openImsRef = useRef(openIms);
  openImsRef.current = openIms;
  const userRef = useRef(user);
  userRef.current = user;
  const tokenRef = useRef(token);
  tokenRef.current = token;

  // Live taskbar clock
  useEffect(() => {
    const t = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    }, 15_000);
    return () => window.clearInterval(t);
  }, []);

  // Persist preferences
  const updatePrefs = useCallback((next: UserPreferences) => {
    setPrefs(next);
    try {
      localStorage.setItem('imissaim_prefs', JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const ensureWindowMeta = useCallback((id: string, defaultX?: number, defaultY?: number) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setActiveWinId(id);
    setWinMeta((prev) => {
      const existing = prev[id];
      if (existing) {
        return {
          ...prev,
          [id]: { ...existing, zIndex: nextZ, minimized: false, unread: false },
        };
      }
      cascadeRef.current = (cascadeRef.current + 1) % 7;
      const offset = cascadeRef.current * 26;
      return {
        ...prev,
        [id]: {
          x: defaultX ?? 110 + offset,
          y: defaultY ?? 36 + offset,
          zIndex: nextZ,
          minimized: false,
          unread: false,
        },
      };
    });
  }, []);

  const focusWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setActiveWinId(id);
    setWinMeta((prev) => {
      const existing = prev[id];
      if (!existing) return prev;
      return {
        ...prev,
        [id]: { ...existing, zIndex: nextZ, minimized: false, unread: false },
      };
    });
  }, []);

  const moveWindow = useCallback((id: string, x: number, y: number) => {
    setWinMeta((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || { zIndex: 10, minimized: false }), x, y },
    }));
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWinMeta((prev) => {
      const existing = prev[id];
      if (!existing) return prev;
      return { ...prev, [id]: { ...existing, minimized: true } };
    });
  }, []);

  // Update document title and Electron Dock/Taskbar badge when unread IMs exist
  useEffect(() => {
    const unreadCount = Object.values(winMeta).filter((m) => m.unread).length;
    window.imissaimDesktop?.setUnreadCount(unreadCount);
    if (unreadCount > 0) {
      document.title = `(${unreadCount}) New IM! — I Miss AIM`;
    } else if (user) {
      document.title = `${user.screenName} — I Miss AIM (imissaim.com)`;
    } else {
      document.title = 'I Miss AIM — imissaim.com';
    }
  }, [winMeta, user]);

  // Lookup buddy entry map
  const buddyByNorm = useMemo(() => {
    const map: Record<string, BuddyEntry> = {};
    for (const g of buddyList) {
      for (const b of g.buddies) {
        map[b.normalizedName] = b;
      }
    }
    return map;
  }, [buddyList]);

  // Fetch conversation history when opening an IM window
  const loadHistory = useCallback(async (screenName: string, normalized: string) => {
    const tk = tokenRef.current;
    if (!tk) return;
    try {
      const resp = await fetch(`/api/messages/${encodeURIComponent(screenName)}`, {
        headers: { Authorization: `Bearer ${tk}` },
      });
      if (!resp.ok) return;
      const data = await resp.json();
      const history = (data.messages || []) as DirectMessage[];
      setConversations((prev) => {
        const existing = prev[normalized] || [];
        const byId = new Map<string, DirectMessage>();
        for (const m of history) byId.set(m.id, m);
        for (const m of existing) byId.set(m.id, m);
        const merged = Array.from(byId.values()).sort((a, b) => a.timestamp - b.timestamp);
        return { ...prev, [normalized]: merged };
      });
    } catch {
      // ignore
    }
  }, []);

  const openImWindow = useCallback(
    (screenName: string, focus = true) => {
      const norm = normalizeScreenName(screenName);
      if (userRef.current && norm === userRef.current.normalizedName) return;
      const already = openImsRef.current.some((t) => t.normalizedName === norm);
      if (!already) {
        setOpenIms((prev) => [...prev, { normalizedName: norm, screenName }]);
        loadHistory(screenName, norm);
      }
      const winId = `im:${norm}`;
      if (focus) {
        ensureWindowMeta(winId);
      } else {
        setWinMeta((prev) => {
          if (prev[winId]) {
            return { ...prev, [winId]: { ...prev[winId], unread: true } };
          }
          cascadeRef.current = (cascadeRef.current + 1) % 7;
          const offset = cascadeRef.current * 26;
          zCounterRef.current += 1;
          return {
            ...prev,
            [winId]: {
              x: 110 + offset,
              y: 36 + offset,
              zIndex: zCounterRef.current,
              minimized: false,
              unread: true,
            },
          };
        });
      }
    },
    [ensureWindowMeta, loadHistory]
  );

  // Restore saved token on page load
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        if (!r.ok) {
          localStorage.removeItem('imissaim_token');
          if (!cancelled) setToken(null);
          return;
        }
        const data = await r.json();
        if (!cancelled) {
          setUser(data.user);
          setAwayPresets(data.awayMessages || []);
          setBlocked(data.blocked || []);
        }
      })
      .catch(() => {
        // Keep token; socket retry may recover
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Connect Socket.IO once token is present
  useEffect(() => {
    if (!token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      return;
    }

    const socket = io('/', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', (err) => {
      if (err.message === 'Invalid session' || err.message === 'Authentication required') {
        localStorage.removeItem('imissaim_token');
        setToken(null);
        setUser(null);
      }
    });

    socket.on(
      'session:init',
      (data: {
        user: UserProfile;
        buddyList: BuddyGroup[];
        awayMessages: AwayMessagePreset[];
        blocked: string[];
        rooms: ChatRoomSummary[];
        onlineCount: number;
      }) => {
        setUser(data.user);
        setBuddyList(data.buddyList);
        setAwayPresets(data.awayMessages);
        setBlocked(data.blocked);
        setRooms(data.rooms);
        setOnlineCount(data.onlineCount);
        ensureWindowMeta('buddylist', Math.max(20, window.innerWidth - 272), 22);
      }
    );

    socket.on('self:update', (data: { user: UserProfile }) => {
      setUser(data.user);
    });

    socket.on('buddyList:update', (data: { buddyList: BuddyGroup[] }) => {
      setBuddyList(data.buddyList);
    });

    socket.on(
      'buddy:presence',
      (data: {
        targetNormalized: string;
        targetScreenName: string;
        eventType: 'sign_on' | 'sign_off' | 'update';
        buddyList: BuddyGroup[];
      }) => {
        setBuddyList(data.buddyList);
        if (data.eventType === 'sign_on') {
          playAimSound('doorOpen', prefsRef.current);
          setFlashMap((prev) => ({ ...prev, [data.targetNormalized]: 'on' }));
          window.setTimeout(() => {
            setFlashMap((prev) => {
              const copy = { ...prev };
              delete copy[data.targetNormalized];
              return copy;
            });
          }, 2600);
        } else if (data.eventType === 'sign_off') {
          playAimSound('doorSlam', prefsRef.current);
          setFlashMap((prev) => ({ ...prev, [data.targetNormalized]: 'off' }));
          window.setTimeout(() => {
            setFlashMap((prev) => {
              const copy = { ...prev };
              delete copy[data.targetNormalized];
              return copy;
            });
          }, 2600);
        }
      }
    );

    socket.on('stats:online', (data: { onlineCount: number }) => {
      setOnlineCount(data.onlineCount);
    });

    socket.on('away:list', (data: { awayMessages: AwayMessagePreset[] }) => {
      setAwayPresets(data.awayMessages);
    });

    socket.on('blocked:update', (data: { blocked: string[] }) => {
      setBlocked(data.blocked);
    });

    socket.on('im:receive', (data: { message: DirectMessage }) => {
      const msg = data.message;
      const selfNorm = userRef.current?.normalizedName;
      const isFromSelf = msg.fromNormalized === selfNorm;
      const peerNorm = isFromSelf ? msg.toNormalized : msg.fromNormalized;
      const peerName = isFromSelf ? msg.to : msg.from;

      setConversations((prev) => {
        const list = prev[peerNorm] || [];
        if (list.some((m) => m.id === msg.id)) return prev;
        return { ...prev, [peerNorm]: [...list, msg] };
      });

      if (!isFromSelf) {
        const alreadyOpen = openImsRef.current.some((t) => t.normalizedName === peerNorm);
        const winId = `im:${peerNorm}`;
        const isCurrentlyFocused =
          activeWinRef.current === winId && !winMetaRef.current[winId]?.minimized;

        if (!alreadyOpen) {
          playAimSound('firstIm', prefsRef.current);
          openImWindow(peerName, false);
          window.imissaimDesktop?.notifyIncomingIm(`IM from ${peerName}`, msg.text.slice(0, 120));
        } else {
          playAimSound('imReceive', prefsRef.current);
          if (!isCurrentlyFocused) {
            setWinMeta((prev) =>
              prev[winId] ? { ...prev, [winId]: { ...prev[winId], unread: true } } : prev
            );
            window.imissaimDesktop?.notifyIncomingIm(`IM from ${peerName}`, msg.text.slice(0, 120));
          }
        }
      }
    });

    socket.on(
      'im:typing',
      (data: { from: string; fromNormalized: string; isTyping: boolean }) => {
        setTypingMap((prev) => ({ ...prev, [data.fromNormalized]: data.isTyping }));
      }
    );

    socket.on(
      'user:warned',
      (data: { from: string | null; anonymous: boolean; amount: number; newLevel: number }) => {
        playAimSound('warn', prefsRef.current);
        setAlertDialogs((prev) => [
          ...prev,
          {
            id: `warn-${Date.now()}`,
            title: 'User Warning!',
            kind: 'warn',
            body: data.anonymous
              ? `You have been warned anonymously! (+${data.amount}%)\nYour Warning Level is now ${data.newLevel}%.`
              : `You have been warned by ${data.from}! (+${data.amount}%)\nYour Warning Level is now ${data.newLevel}%.`,
          },
        ]);
      }
    );

    socket.on('rooms:list', (data: { rooms: ChatRoomSummary[] }) => {
      setRooms(data.rooms);
    });

    socket.on('room:state', (roomState: ChatRoomState) => {
      const key = roomState.name.toLowerCase();
      setJoinedRooms((prev) => ({ ...prev, [key]: roomState }));
    });

    socket.on('room:message', (data: { message: ChatRoomMessage }) => {
      const m = data.message;
      const key = m.room.toLowerCase();
      setJoinedRooms((prev) => {
        const existing = prev[key];
        if (!existing) return prev;
        if (existing.messages.some((x) => x.id === m.id)) return prev;
        return {
          ...prev,
          [key]: { ...existing, messages: [...existing.messages, m].slice(-120) },
        };
      });

      const winId = `room:${key}`;
      if (
        m.fromNormalized !== userRef.current?.normalizedName &&
        (activeWinRef.current !== winId || winMetaRef.current[winId]?.minimized)
      ) {
        setWinMeta((prev) =>
          prev[winId] ? { ...prev, [winId]: { ...prev[winId], unread: true } } : prev
        );
      }
    });

    socket.on('room:invited', (data: { from: string; room: string; message: string }) => {
      playAimSound('firstIm', prefsRef.current);
      setAlertDialogs((prev) => [
        ...prev,
        {
          id: `inv-${Date.now()}`,
          title: 'Buddy Chat Invitation',
          kind: 'invite',
          roomToJoin: data.room,
          body: `${data.from} has invited you to join Chat Room #${data.room}:\n"${data.message}"`,
        },
      ]);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, ensureWindowMeta, openImWindow]);

  // Automatic Idle detection
  useEffect(() => {
    if (!user || !connected) return;
    let lastActivity = Date.now();
    let markedIdle = false;

    const markActive = () => {
      lastActivity = Date.now();
      if (markedIdle) {
        markedIdle = false;
        socketRef.current?.emit('presence:setIdle', { isIdle: false });
      }
    };

    window.addEventListener('mousemove', markActive);
    window.addEventListener('keydown', markActive);
    window.addEventListener('mousedown', markActive);

    const interval = window.setInterval(() => {
      const idleMs = Math.max(1, prefsRef.current.idleMinutes) * 60_000;
      if (!markedIdle && Date.now() - lastActivity >= idleMs) {
        markedIdle = true;
        socketRef.current?.emit('presence:setIdle', { isIdle: true, idleSince: lastActivity });
      }
    }, 15_000);

    return () => {
      window.removeEventListener('mousemove', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('mousedown', markActive);
      window.clearInterval(interval);
    };
  }, [user?.normalizedName, connected]);

  // Consume ?add=ScreenName invite once signed in and connected
  useEffect(() => {
    if (!user || !connected || !pendingInvite) return;
    const inviter = pendingInvite;
    setPendingInvite(null);
    if (window.location.search.includes('add=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    if (normalizeScreenName(inviter) === user.normalizedName) return;

    socketRef.current?.emit('buddy:add', { screenName: inviter }, () => {
      openImWindow(inviter, true);
    });
  }, [user, connected, pendingInvite, openImWindow]);

  // Actions
  const handleAuthSuccess = ({
    token: newToken,
    screenName,
    remember,
    invitedByScreenName,
  }: {
    token: string;
    screenName: string;
    remember: boolean;
    invitedByScreenName?: string | null;
  }) => {
    playAimSound('signOn', prefsRef.current);
    setSavedNames(rememberScreenName(screenName));
    if (invitedByScreenName) {
      setPendingInvite(invitedByScreenName);
    }
    if (remember) {
      localStorage.setItem('imissaim_token', newToken);
    } else {
      localStorage.removeItem('imissaim_token');
    }
    setToken(newToken);
  };

  const handleSignOff = async () => {
    if (token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    localStorage.removeItem('imissaim_token');
    socketRef.current?.disconnect();
    setToken(null);
    setUser(null);
    setBuddyList([]);
    setOpenIms([]);
    setJoinedRooms({});
    setOpenProfileViews([]);
    setShowEditProfile(false);
    setShowAwayWindow(false);
    setShowAddBuddy(false);
    setShowChatLobby(false);
    setStartMenuOpen(false);
    setActiveWinId('signon');
  };

  const handleSendIm = (
    toScreenName: string,
    text: string,
    style: TextStyle
  ): Promise<{ error?: string; recipientOffline?: boolean }> => {
    return new Promise((resolve) => {
      if (!socketRef.current) {
        resolve({ error: 'Not connected to imissaim.com.' });
        return;
      }
      socketRef.current.emit(
        'im:send',
        { to: toScreenName, text, style },
        (resp: { error?: string; recipientOffline?: boolean }) => {
          if (!resp?.error) {
            playAimSound('imSend', prefsRef.current);
          }
          resolve(resp || {});
        }
      );
    });
  };

  const handleSendRoomMessage = (
    roomName: string,
    text: string,
    style: TextStyle
  ): Promise<{ error?: string }> => {
    return new Promise((resolve) => {
      if (!socketRef.current) {
        resolve({ error: 'Not connected to imissaim.com.' });
        return;
      }
      socketRef.current.emit(
        'room:message',
        { room: roomName, text, style },
        (resp: { error?: string }) => {
          if (!resp?.error) {
            playAimSound('imSend', prefsRef.current);
          }
          resolve(resp || {});
        }
      );
    });
  };

  const handleTypingChange = (toScreenName: string, isTyping: boolean) => {
    socketRef.current?.emit('im:typing', { to: toScreenName, isTyping });
  };

  const handleAddBuddy = (screenName: string, groupId?: number): Promise<{ error?: string }> => {
    return new Promise((resolve) => {
      socketRef.current?.emit(
        'buddy:add',
        { screenName, groupId: groupId ?? buddyList[0]?.id ?? 0 },
        (resp: { error?: string }) => resolve(resp || {})
      );
    });
  };

  const handleWarnUser = (
    target: string,
    anonymous: boolean
  ): Promise<{ error?: string; newLevel?: number }> => {
    return new Promise((resolve) => {
      socketRef.current?.emit(
        'user:warn',
        { target, anonymous },
        (resp: { error?: string; newLevel?: number }) => resolve(resp || {})
      );
    });
  };

  const handleOpenProfile = (screenName: string) => {
    const norm = normalizeScreenName(screenName);
    if (user && norm === user.normalizedName) {
      setShowEditProfile(true);
      ensureWindowMeta('editprofile', 240, 50);
      return;
    }
    setOpenProfileViews((prev) =>
      prev.some((s) => normalizeScreenName(s) === norm) ? prev : [...prev, screenName]
    );
    ensureWindowMeta(`profile:${norm}`);
  };

  const handleJoinRoom = (roomName: string, topic?: string) => {
    socketRef.current?.emit(
      'room:join',
      { room: roomName, topic },
      (resp: { ok?: boolean; room?: ChatRoomState; error?: string }) => {
        if (resp?.room) {
          const key = resp.room.name.toLowerCase();
          setJoinedRooms((prev) => ({ ...prev, [key]: resp.room! }));
          ensureWindowMeta(`room:${key}`);
        } else if (resp?.error) {
          setAlertDialogs((prev) => [
            ...prev,
            { id: `err-${Date.now()}`, title: 'Chat Room Error', kind: 'info', body: resp.error! },
          ]);
        }
      }
    );
  };

  const handleLeaveRoom = (roomName: string) => {
    const key = roomName.toLowerCase();
    socketRef.current?.emit('room:leave', { room: roomName });
    setJoinedRooms((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleInviteBuddyToRoom = (roomName: string, prefillBuddy?: string) => {
    const buddy =
      prefillBuddy || window.prompt(`Enter Screen Name to invite to #${roomName}:`, '');
    if (!buddy || !buddy.trim()) return;
    socketRef.current?.emit(
      'room:invite',
      { to: buddy.trim(), room: roomName, message: `Come hang out in #${roomName}!` },
      (resp: { error?: string }) => {
        if (resp?.error) {
          setAlertDialogs((prev) => [
            ...prev,
            { id: `inv-err-${Date.now()}`, title: 'Invite Failed', kind: 'info', body: resp.error! },
          ]);
        }
      }
    );
  };

  // Build taskbar window buttons list
  const taskbarWindows: Array<{ id: string; title: string; icon: React.ReactNode }> = [];
  if (user) {
    taskbarWindows.push({
      id: 'buddylist',
      title: `${user.screenName}'s Buddy List`,
      icon: <RunningManIcon size={13} />,
    });
    for (const im of openIms) {
      taskbarWindows.push({
        id: `im:${im.normalizedName}`,
        title: `${im.screenName} - IM`,
        icon: <ChatBubbleIcon size={12} />,
      });
    }
    if (showAwayWindow) {
      taskbarWindows.push({
        id: 'away',
        title: 'Away Message',
        icon: <AwayNoteIcon size={12} />,
      });
    }
    if (showEditProfile) {
      taskbarWindows.push({
        id: 'editprofile',
        title: 'Edit Profile',
        icon: <InfoIcon size={12} />,
      });
    }
    for (const sn of openProfileViews) {
      taskbarWindows.push({
        id: `profile:${normalizeScreenName(sn)}`,
        title: `Info: ${sn}`,
        icon: <InfoIcon size={12} />,
      });
    }
    if (showAddBuddy) {
      taskbarWindows.push({
        id: 'addbuddy',
        title: 'Add a Buddy',
        icon: <RunningManIcon size={12} />,
      });
    }
    if (showChatLobby) {
      taskbarWindows.push({
        id: 'chatlobby',
        title: 'Chat Rooms',
        icon: <RoomPeopleIcon size={12} />,
      });
    }
    for (const r of Object.values(joinedRooms)) {
      taskbarWindows.push({
        id: `room:${r.name.toLowerCase()}`,
        title: `#${r.name}`,
        icon: <RoomPeopleIcon size={12} />,
      });
    }
    if (showPrefs) {
      taskbarWindows.push({
        id: 'prefs',
        title: 'Preferences',
        icon: <SoundIcon muted={!prefs.soundsEnabled} size={12} />,
      });
    }
  } else {
    taskbarWindows.push({
      id: 'signon',
      title: 'Sign On — I Miss AIM',
      icon: <RunningManIcon size={13} />,
    });
  }

  return (
    <div
      className="aim-desktop"
      onMouseDown={(e) => {
        if (startMenuOpen && !(e.target as HTMLElement).closest('.win98-start-menu, .win98-start-btn')) {
          setStartMenuOpen(false);
        }
      }}
    >
      {/* Classic Desktop Icons */}
      <div className="desktop-icons">
        <button
          type="button"
          className="desktop-icon"
          onDoubleClick={() => {
            if (user) focusWindow('buddylist');
            else focusWindow('signon');
          }}
          onClick={() => {
            if (user) focusWindow('buddylist');
            else focusWindow('signon');
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              background: '#003399',
              border: '2px solid #FFD200',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <RunningManIcon size={28} />
          </div>
          <span>I Miss AIM</span>
        </button>

        {user && (
          <>
            <button
              type="button"
              className="desktop-icon"
              onClick={() => {
                setShowAddBuddy(true);
                ensureWindowMeta('addbuddy', 120, 70);
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  background: '#C0C0C0',
                  border: '2px outset #FFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ChatBubbleIcon size={22} />
              </div>
              <span>Find Buddies</span>
            </button>

            <button
              type="button"
              className="desktop-icon"
              onClick={() => {
                setShowChatLobby(true);
                ensureWindowMeta('chatlobby', 150, 90);
                socketRef.current?.emit('rooms:get', {}, (r: { rooms?: ChatRoomSummary[] }) => {
                  if (r?.rooms) setRooms(r.rooms);
                });
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  background: '#C0C0C0',
                  border: '2px outset #FFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <RoomPeopleIcon size={24} />
              </div>
              <span>Chat Rooms</span>
            </button>

            <button
              type="button"
              className="desktop-icon"
              onClick={() => {
                setShowPrefs(true);
                ensureWindowMeta('prefs', 180, 110);
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  background: '#C0C0C0',
                  border: '2px outset #FFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <SoundIcon muted={!prefs.soundsEnabled} size={22} />
              </div>
              <span>Sounds</span>
            </button>
          </>
        )}

        {!window.imissaimDesktop?.isDesktop && (
          <button
            type="button"
            className="desktop-icon"
            onClick={() => {
              setShowDownload(true);
              ensureWindowMeta('download', 210, 95);
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                background: '#003399',
                border: '2px outset #FFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFD200',
                fontWeight: 'bold',
                fontSize: 18,
              }}
            >
              ⬇
            </div>
            <span>Desktop App</span>
          </button>
        )}

        <button
          type="button"
          className="desktop-icon"
          onClick={() => {
            setShowAbout(true);
            ensureWindowMeta('about', 220, 130);
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              background: '#C0C0C0',
              border: '2px outset #FFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <InfoIcon size={22} />
          </div>
          <span>imissaim.com</span>
        </button>
      </div>

      {/* Sign-On Window when logged out */}
      {!user && (
        <SignOnWindow
          x={winMeta.signon?.x ?? 120}
          y={winMeta.signon?.y ?? 60}
          zIndex={winMeta.signon?.zIndex ?? 10}
          active={activeWinId === 'signon'}
          savedScreenNames={savedNames}
          inviteScreenName={pendingInvite}
          onMove={(x, y) => moveWindow('signon', x, y)}
          onFocus={() => focusWindow('signon')}
          onOpenTerms={() => {
            setShowTerms(true);
            ensureWindowMeta('terms', 200, 75);
          }}
          onOpenDownload={() => {
            setShowDownload(true);
            ensureWindowMeta('download', 210, 95);
          }}
          onAuthSuccess={handleAuthSuccess}
        />
      )}

      {/* Signed-in Windows */}
      {user && (
        <>
          <BuddyListWindow
            user={user}
            buddyList={buddyList}
            onlineCount={onlineCount}
            connected={connected}
            flashMap={flashMap}
            x={winMeta.buddylist?.x ?? Math.max(20, window.innerWidth - 272)}
            y={winMeta.buddylist?.y ?? 22}
            zIndex={winMeta.buddylist?.zIndex ?? 11}
            active={activeWinId === 'buddylist'}
            minimized={Boolean(winMeta.buddylist?.minimized)}
            onFocus={() => focusWindow('buddylist')}
            onMove={(x, y) => moveWindow('buddylist', x, y)}
            onMinimize={() => minimizeWindow('buddylist')}
            onOpenIm={(sn) => openImWindow(sn, true)}
            onOpenInfo={handleOpenProfile}
            onEditProfile={() => {
              setShowEditProfile(true);
              ensureWindowMeta('editprofile', 240, 45);
            }}
            onOpenAwayManager={() => {
              setShowAwayWindow(true);
              ensureWindowMeta('away', 200, 80);
            }}
            onClearAway={() => socketRef.current?.emit('presence:clearAway')}
            onOpenAddBuddy={() => {
              setShowAddBuddy(true);
              ensureWindowMeta('addbuddy', 150, 75);
            }}
            onOpenChatRooms={() => {
              setShowChatLobby(true);
              ensureWindowMeta('chatlobby', 170, 95);
              socketRef.current?.emit('rooms:get', {}, (r: { rooms?: ChatRoomSummary[] }) => {
                if (r?.rooms) setRooms(r.rooms);
              });
            }}
            onOpenPreferences={() => {
              setShowPrefs(true);
              ensureWindowMeta('prefs', 210, 100);
            }}
            onOpenAbout={() => {
              setShowAbout(true);
              ensureWindowMeta('about', 240, 120);
            }}
            onOpenTerms={() => {
              setShowTerms(true);
              ensureWindowMeta('terms', 200, 75);
            }}
            onOpenDownload={() => {
              setShowDownload(true);
              ensureWindowMeta('download', 210, 95);
            }}
            onAddGroup={(name) => socketRef.current?.emit('group:add', { name })}
            onRenameGroup={(groupId, name) =>
              socketRef.current?.emit('group:rename', { groupId, name })
            }
            onDeleteGroup={(groupId) => socketRef.current?.emit('group:delete', { groupId })}
            onRemoveBuddy={(normalizedName) =>
              socketRef.current?.emit('buddy:remove', { normalizedName })
            }
            onMoveBuddy={(normalizedName, groupId) =>
              socketRef.current?.emit('buddy:move', { normalizedName, groupId })
            }
            onSignOff={handleSignOff}
          />

          {/* Open IM Windows */}
          {openIms.map((im) => {
            const winId = `im:${im.normalizedName}`;
            const meta = winMeta[winId] || { x: 140, y: 60, zIndex: 15, minimized: false };
            const buddyEntry = buddyByNorm[im.normalizedName];
            return (
              <ImWindow
                key={winId}
                id={winId}
                currentUser={user}
                buddyScreenName={buddyEntry?.screenName || im.screenName}
                buddyNormalized={im.normalizedName}
                buddyEntry={buddyEntry}
                messages={conversations[im.normalizedName] || []}
                isTyping={Boolean(typingMap[im.normalizedName])}
                isBlocked={blocked.includes(im.normalizedName)}
                prefs={prefs}
                x={meta.x}
                y={meta.y}
                zIndex={meta.zIndex}
                active={activeWinId === winId}
                flashing={Boolean(meta.unread)}
                minimized={meta.minimized}
                onFocus={() => focusWindow(winId)}
                onMove={(x, y) => moveWindow(winId, x, y)}
                onMinimize={() => minimizeWindow(winId)}
                onClose={() =>
                  setOpenIms((prev) => prev.filter((t) => t.normalizedName !== im.normalizedName))
                }
                onSendMessage={handleSendIm}
                onTypingChange={handleTypingChange}
                onOpenInfo={handleOpenProfile}
                onWarnUser={handleWarnUser}
                onToggleBlock={(target, isBlockedNext) =>
                  socketRef.current?.emit('user:block', { target, blocked: isBlockedNext })
                }
                onAddToBuddyList={(sn) => {
                  handleAddBuddy(sn);
                }}
                onClearLocalTranscript={() =>
                  setConversations((prev) => ({ ...prev, [im.normalizedName]: [] }))
                }
                onInviteToRoom={(sn) => {
                  const room = window.prompt(
                    `Which Chat Room do you want to invite ${sn} to?`,
                    'IMissAIM'
                  );
                  if (room && room.trim()) {
                    const clean = room.replace(/^#+/, '').trim();
                    handleJoinRoom(clean);
                    handleInviteBuddyToRoom(clean, sn);
                  }
                }}
              />
            );
          })}

          {/* Away Message Window */}
          {showAwayWindow && (
            <AwayWindow
              user={user}
              presets={awayPresets}
              x={winMeta.away?.x ?? 200}
              y={winMeta.away?.y ?? 80}
              zIndex={winMeta.away?.zIndex ?? 20}
              active={activeWinId === 'away'}
              minimized={Boolean(winMeta.away?.minimized)}
              onFocus={() => focusWindow('away')}
              onMove={(x, y) => moveWindow('away', x, y)}
              onMinimize={() => minimizeWindow('away')}
              onClose={() => setShowAwayWindow(false)}
              onSetAway={(title, message) =>
                socketRef.current?.emit('presence:setAway', { title, message })
              }
              onClearAway={() => socketRef.current?.emit('presence:clearAway')}
              onSavePreset={(title, body, id) =>
                socketRef.current?.emit('away:save', { id, title, body })
              }
              onDeletePreset={(id) => socketRef.current?.emit('away:delete', { id })}
            />
          )}

          {/* Edit My Profile Window */}
          {showEditProfile && token && (
            <ProfileWindow
              id="editprofile"
              mode="edit"
              targetScreenName={user.screenName}
              currentUser={user}
              token={token}
              prefs={prefs}
              x={winMeta.editprofile?.x ?? 220}
              y={winMeta.editprofile?.y ?? 45}
              zIndex={winMeta.editprofile?.zIndex ?? 22}
              active={activeWinId === 'editprofile'}
              minimized={Boolean(winMeta.editprofile?.minimized)}
              onFocus={() => focusWindow('editprofile')}
              onMove={(x, y) => moveWindow('editprofile', x, y)}
              onMinimize={() => minimizeWindow('editprofile')}
              onClose={() => setShowEditProfile(false)}
              onSaveProfile={(profileText, profileStyle, buddyIcon) =>
                new Promise((resolve) => {
                  socketRef.current?.emit(
                    'profile:update',
                    { profileText, profileStyle, buddyIcon },
                    () => resolve()
                  );
                })
              }
              onOpenIm={(sn) => openImWindow(sn, true)}
              onAddBuddy={(sn) => {
                handleAddBuddy(sn);
              }}
              onWarnUser={handleWarnUser}
            />
          )}

          {/* Buddy Info View Windows */}
          {token &&
            openProfileViews.map((sn) => {
              const norm = normalizeScreenName(sn);
              const winId = `profile:${norm}`;
              const meta = winMeta[winId] || { x: 240, y: 90, zIndex: 24, minimized: false };
              return (
                <ProfileWindow
                  key={winId}
                  id={winId}
                  mode="view"
                  targetScreenName={sn}
                  currentUser={user}
                  token={token}
                  prefs={prefs}
                  x={meta.x}
                  y={meta.y}
                  zIndex={meta.zIndex}
                  active={activeWinId === winId}
                  minimized={meta.minimized}
                  onFocus={() => focusWindow(winId)}
                  onMove={(x, y) => moveWindow(winId, x, y)}
                  onMinimize={() => minimizeWindow(winId)}
                  onClose={() =>
                    setOpenProfileViews((prev) =>
                      prev.filter((item) => normalizeScreenName(item) !== norm)
                    )
                  }
                  onOpenIm={(target) => openImWindow(target, true)}
                  onAddBuddy={(target) => {
                    handleAddBuddy(target);
                  }}
                  onWarnUser={handleWarnUser}
                />
              );
            })}

          {/* Add Buddy / Directory Window */}
          {showAddBuddy && token && (
            <AddBuddyWindow
              currentUser={user}
              token={token}
              buddyList={buddyList}
              x={winMeta.addbuddy?.x ?? 150}
              y={winMeta.addbuddy?.y ?? 75}
              zIndex={winMeta.addbuddy?.zIndex ?? 25}
              active={activeWinId === 'addbuddy'}
              minimized={Boolean(winMeta.addbuddy?.minimized)}
              onFocus={() => focusWindow('addbuddy')}
              onMove={(x, y) => moveWindow('addbuddy', x, y)}
              onMinimize={() => minimizeWindow('addbuddy')}
              onClose={() => setShowAddBuddy(false)}
              onAddBuddy={handleAddBuddy}
              onOpenIm={(sn) => openImWindow(sn, true)}
              onOpenInfo={handleOpenProfile}
            />
          )}

          {/* Chat Rooms Lobby */}
          {showChatLobby && (
            <ChatLobbyWindow
              rooms={rooms}
              x={winMeta.chatlobby?.x ?? 170}
              y={winMeta.chatlobby?.y ?? 95}
              zIndex={winMeta.chatlobby?.zIndex ?? 26}
              active={activeWinId === 'chatlobby'}
              minimized={Boolean(winMeta.chatlobby?.minimized)}
              onFocus={() => focusWindow('chatlobby')}
              onMove={(x, y) => moveWindow('chatlobby', x, y)}
              onMinimize={() => minimizeWindow('chatlobby')}
              onClose={() => setShowChatLobby(false)}
              onJoinRoom={handleJoinRoom}
              onRefresh={() =>
                socketRef.current?.emit('rooms:get', {}, (r: { rooms?: ChatRoomSummary[] }) => {
                  if (r?.rooms) setRooms(r.rooms);
                })
              }
            />
          )}

          {/* Active Chat Room Windows */}
          {Object.values(joinedRooms).map((room) => {
            const winId = `room:${room.name.toLowerCase()}`;
            const meta = winMeta[winId] || { x: 180, y: 65, zIndex: 27, minimized: false };
            return (
              <ChatRoomWindow
                key={winId}
                id={winId}
                room={room}
                currentUser={user}
                prefs={prefs}
                x={meta.x}
                y={meta.y}
                zIndex={meta.zIndex}
                active={activeWinId === winId}
                flashing={Boolean(meta.unread)}
                minimized={meta.minimized}
                onFocus={() => focusWindow(winId)}
                onMove={(x, y) => moveWindow(winId, x, y)}
                onMinimize={() => minimizeWindow(winId)}
                onClose={() => handleLeaveRoom(room.name)}
                onSendMessage={handleSendRoomMessage}
                onOpenIm={(sn) => openImWindow(sn, true)}
                onOpenInfo={handleOpenProfile}
                onInviteBuddy={(roomName) => handleInviteBuddyToRoom(roomName)}
              />
            );
          })}

          {/* Preferences Window */}
          {showPrefs && (
            <PreferencesWindow
              prefs={prefs}
              x={winMeta.prefs?.x ?? 210}
              y={winMeta.prefs?.y ?? 100}
              zIndex={winMeta.prefs?.zIndex ?? 28}
              active={activeWinId === 'prefs'}
              minimized={Boolean(winMeta.prefs?.minimized)}
              onFocus={() => focusWindow('prefs')}
              onMove={(x, y) => moveWindow('prefs', x, y)}
              onMinimize={() => minimizeWindow('prefs')}
              onClose={() => setShowPrefs(false)}
              onChangePrefs={updatePrefs}
            />
          )}
        </>
      )}

      {/* About Window (available logged in or out) */}
      {showAbout && (
        <AboutWindow
          screenName={user?.screenName}
          x={winMeta.about?.x ?? 240}
          y={winMeta.about?.y ?? 120}
          zIndex={winMeta.about?.zIndex ?? 40}
          active={activeWinId === 'about'}
          onFocus={() => focusWindow('about')}
          onMove={(x, y) => moveWindow('about', x, y)}
          onOpenTerms={() => {
            setShowTerms(true);
            ensureWindowMeta('terms', 200, 75);
          }}
          onClose={() => setShowAbout(false)}
        />
      )}

      {/* Terms & Privacy Window */}
      {showTerms && (
        <TermsWindow
          x={winMeta.terms?.x ?? 200}
          y={winMeta.terms?.y ?? 75}
          zIndex={winMeta.terms?.zIndex ?? 45}
          active={activeWinId === 'terms'}
          onFocus={() => focusWindow('terms')}
          onMove={(x, y) => moveWindow('terms', x, y)}
          onClose={() => setShowTerms(false)}
        />
      )}

      {/* Download Desktop App Window */}
      {showDownload && (
        <DownloadWindow
          x={winMeta.download?.x ?? 210}
          y={winMeta.download?.y ?? 95}
          zIndex={winMeta.download?.zIndex ?? 46}
          active={activeWinId === 'download'}
          onFocus={() => focusWindow('download')}
          onMove={(x, y) => moveWindow('download', x, y)}
          onClose={() => setShowDownload(false)}
        />
      )}

      {/* Classic Alert / Warn / Chat Invite Modals */}
      {alertDialogs.map((dlg, idx) => (
        <div
          key={dlg.id}
          className="win98-window active"
          style={{
            left: Math.max(40, Math.floor((window.innerWidth - 320) / 2) + idx * 18),
            top: Math.max(60, Math.floor((window.innerHeight - 160) / 2) + idx * 18),
            width: 320,
            zIndex: 9000 + idx,
          }}
        >
          <div className="win98-titlebar" style={{ cursor: 'default' }}>
            <div className="win98-titlebar-left">
              {dlg.kind === 'warn' ? (
                <WarnTriangleIcon size={13} />
              ) : dlg.kind === 'invite' ? (
                <RoomPeopleIcon size={13} />
              ) : (
                <InfoIcon size={13} />
              )}
              <span>{dlg.title}</span>
            </div>
            <button
              type="button"
              className="win98-ctrl-btn"
              onClick={() => setAlertDialogs((prev) => prev.filter((a) => a.id !== dlg.id))}
            >
              ×
            </button>
          </div>
          <div style={{ padding: 12 }}>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.45, marginBottom: 12 }}>
              {dlg.body}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              {dlg.kind === 'invite' && dlg.roomToJoin ? (
                <>
                  <button
                    type="button"
                    className="win98-btn"
                    onClick={() => setAlertDialogs((prev) => prev.filter((a) => a.id !== dlg.id))}
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    className="win98-btn primary"
                    onClick={() => {
                      const room = dlg.roomToJoin!;
                      setAlertDialogs((prev) => prev.filter((a) => a.id !== dlg.id));
                      handleJoinRoom(room);
                    }}
                  >
                    Join #{dlg.roomToJoin}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="win98-btn primary"
                  onClick={() => setAlertDialogs((prev) => prev.filter((a) => a.id !== dlg.id))}
                >
                  OK
                </button>
              )}
            </div>
          </div>
        </div>
      ))}

      {/* Classic Start Menu */}
      {startMenuOpen && (
        <div className="win98-start-menu">
          <div className="win98-start-sidebar">imissaim.com 98</div>
          <div className="win98-start-items">
            {user ? (
              <>
                <button
                  type="button"
                  className="win98-start-item"
                  onClick={() => {
                    setStartMenuOpen(false);
                    focusWindow('buddylist');
                  }}
                >
                  <RunningManIcon size={16} />
                  <span>Buddy List</span>
                </button>
                <button
                  type="button"
                  className="win98-start-item"
                  onClick={() => {
                    setStartMenuOpen(false);
                    setShowAddBuddy(true);
                    ensureWindowMeta('addbuddy', 150, 75);
                  }}
                >
                  <ChatBubbleIcon size={16} />
                  <span>Find Friends / Add Buddy</span>
                </button>
                <button
                  type="button"
                  className="win98-start-item"
                  onClick={() => {
                    setStartMenuOpen(false);
                    setShowChatLobby(true);
                    ensureWindowMeta('chatlobby', 170, 95);
                  }}
                >
                  <RoomPeopleIcon size={16} />
                  <span>Chat Rooms</span>
                </button>
                <button
                  type="button"
                  className="win98-start-item"
                  onClick={() => {
                    setStartMenuOpen(false);
                    setShowAwayWindow(true);
                    ensureWindowMeta('away', 200, 80);
                  }}
                >
                  <AwayNoteIcon size={16} />
                  <span>Away Message</span>
                </button>
                <button
                  type="button"
                  className="win98-start-item"
                  onClick={() => {
                    setStartMenuOpen(false);
                    setShowEditProfile(true);
                    ensureWindowMeta('editprofile', 220, 45);
                  }}
                >
                  <InfoIcon size={16} />
                  <span>Edit Profile &amp; Buddy Icon</span>
                </button>
                <button
                  type="button"
                  className="win98-start-item"
                  onClick={() => {
                    setStartMenuOpen(false);
                    setShowPrefs(true);
                    ensureWindowMeta('prefs', 210, 100);
                  }}
                >
                  <SoundIcon muted={!prefs.soundsEnabled} size={16} />
                  <span>Preferences &amp; Sounds</span>
                </button>
                <div className="win98-menu-sep" />
                <button
                  type="button"
                  className="win98-start-item"
                  onClick={() => {
                    setStartMenuOpen(false);
                    handleSignOff();
                  }}
                >
                  <span>Sign Off ({user.screenName})</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="win98-start-item"
                onClick={() => {
                  setStartMenuOpen(false);
                  focusWindow('signon');
                }}
              >
                <RunningManIcon size={16} />
                <span>Sign On to I Miss AIM</span>
              </button>
            )}
            <div className="win98-menu-sep" />
            {!window.imissaimDesktop?.isDesktop && (
              <button
                type="button"
                className="win98-start-item"
                onClick={() => {
                  setStartMenuOpen(false);
                  setShowDownload(true);
                  ensureWindowMeta('download', 210, 95);
                }}
              >
                <RunningManIcon size={16} />
                <span>Download Desktop App</span>
              </button>
            )}
            <button
              type="button"
              className="win98-start-item"
              onClick={() => {
                setStartMenuOpen(false);
                setShowTerms(true);
                ensureWindowMeta('terms', 200, 75);
              }}
            >
              <InfoIcon size={16} />
              <span>Terms &amp; Privacy</span>
            </button>
            <button
              type="button"
              className="win98-start-item"
              onClick={() => {
                setStartMenuOpen(false);
                setShowAbout(true);
                ensureWindowMeta('about', 240, 120);
              }}
            >
              <InfoIcon size={16} />
              <span>About imissaim.com</span>
            </button>
          </div>
        </div>
      )}

      {/* Windows 98 Taskbar */}
      <div className="win98-taskbar">
        <button
          type="button"
          className={`win98-btn win98-start-btn ${startMenuOpen ? 'pressed' : ''}`}
          onClick={() => setStartMenuOpen((o) => !o)}
        >
          <RunningManIcon size={14} />
          <span>Start</span>
        </button>

        <div className="win98-taskbar-divider" />

        <div className="win98-taskbar-windows">
          {taskbarWindows.map((w) => {
            const meta = winMeta[w.id];
            const isActive = activeWinId === w.id && !meta?.minimized;
            const isUnread = Boolean(meta?.unread);
            return (
              <button
                key={w.id}
                type="button"
                className={`win98-btn win98-task-btn ${isActive ? 'active' : ''} ${
                  isUnread ? 'unread' : ''
                }`}
                onClick={() => {
                  if (isActive) minimizeWindow(w.id);
                  else focusWindow(w.id);
                }}
              >
                {w.icon}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{w.title}</span>
              </button>
            );
          })}
        </div>

        <div className="win98-tray">
          <button
            type="button"
            title={prefs.soundsEnabled ? 'Mute AIM sounds' : 'Unmute AIM sounds'}
            onClick={() => updatePrefs({ ...prefs, soundsEnabled: !prefs.soundsEnabled })}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <SoundIcon muted={!prefs.soundsEnabled} size={14} />
          </button>
          <span>{clock}</span>
        </div>
      </div>
    </div>
  );
}
