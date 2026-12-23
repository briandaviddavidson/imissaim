import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { Server as SocketIOServer, Socket } from 'socket.io';
import {
  BuddyEntry,
  BuddyGroup,
  ChatRoomMessage,
  ChatRoomState,
  ChatRoomSummary,
  DEFAULT_TEXT_STYLE,
  DirectMessage,
  DirectoryUser,
  PresenceStatus,
  TextStyle,
  UserProfile,
  expandAwayVariables,
  normalizeScreenName,
  validateScreenName,
} from '../shared/types';
import { generateSessionToken, hashPassword, verifyPassword } from './auth';
import * as db from './db';
import { isProtected } from './protected';
import { throttleWarned } from './throttle';

interface LiveUserState {
  userId: number;
  screenName: string;
  normalizedName: string;
  sockets: Set<string>;
  status: Exclude<PresenceStatus, 'offline'>;
  awayTitle: string | null;
  awayMessage: string | null;
  idleSince: number | null;
  onlineSince: number;
  autoRepliedTo: Set<string>;
}

interface LiveChatRoom {
  name: string;
  topic: string;
  isDefault: boolean;
  members: Set<string>; // normalizedName
  messages: ChatRoomMessage[];
}

const onlineUsers = new Map<string, LiveUserState>(); // normalizedName -> LiveUserState
const warnCooldowns = new Map<string, number>(); // `${warner}:${target}` -> timestamp
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

// The socket's copy of the user is from sign-on, so read the level fresh.
function currentWarningLevel(userId: number): number {
  const fresh = db.getUserById(userId);
  return fresh ? db.getEffectiveWarningLevel(fresh) : 0;
}

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now >= entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Periodically prune expired rate limit entries
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (now >= v.resetAt) rateBuckets.delete(k);
  }
}, 5 * 60 * 1000).unref();

const DEFAULT_ROOMS: Array<{ name: string; topic: string }> = [
  { name: 'IMissAIM', topic: 'Welcome to imissaim.com! Hang out like it is 1999.' },
  { name: '90sKids', topic: 'Dial-up modems, Tamagotchis, TRL, and burned CDs.' },
  { name: 'LateNight', topic: 'Up past midnight talking to strangers and friends.' },
  { name: 'Music', topic: 'Drop your best Away Message song lyrics here.' },
  { name: 'Gaming', topic: 'N64, PlayStation, StarCraft, Diablo II, and beyond.' },
];

const chatRooms = new Map<string, LiveChatRoom>();
for (const r of DEFAULT_ROOMS) {
  chatRooms.set(r.name.toLowerCase(), {
    name: r.name,
    topic: r.topic,
    isDefault: true,
    members: new Set(),
    messages: [],
  });
}

function toUserProfile(u: db.DbUser, viewerScreenName?: string): UserProfile {
  const live = onlineUsers.get(u.normalized_name);
  const status: PresenceStatus = live ? live.status : 'offline';
  const rawAway = live?.awayMessage ?? null;
  const expandedAway =
    rawAway && viewerScreenName ? expandAwayVariables(rawAway, viewerScreenName) : rawAway;

  return {
    id: u.id,
    screenName: u.screen_name,
    normalizedName: u.normalized_name,
    profileText: u.profile_text,
    profileStyle: db.parseStyle(u.profile_style),
    buddyIcon: u.buddy_icon || 'preset:winged-chat',
    warningLevel: db.getEffectiveWarningLevel(u),
    createdAt: u.created_at,
    status,
    awayTitle: live?.awayTitle ?? null,
    awayMessage: expandedAway,
    idleSince: live?.idleSince ?? null,
    onlineSince: live?.onlineSince ?? null,
  };
}

function buildBuddyList(userId: number, viewerScreenName: string): BuddyGroup[] {
  const groups = db.getUserGroups(userId);
  const buddies = db.getUserBuddies(userId);
  const byGroup = new Map<number, BuddyEntry[]>();
  for (const g of groups) {
    byGroup.set(g.id, []);
  }

  for (const b of buddies) {
    const targetUser = db.getUserByNormalizedName(b.buddy_normalized_name);
    const live = onlineUsers.get(b.buddy_normalized_name);
    const entry: BuddyEntry = {
      id: b.id,
      groupId: b.group_id,
      screenName: targetUser ? targetUser.screen_name : b.buddy_display_name,
      normalizedName: b.buddy_normalized_name,
      status: live ? live.status : 'offline',
      buddyIcon: targetUser?.buddy_icon || 'preset:winged-chat',
      warningLevel: targetUser ? db.getEffectiveWarningLevel(targetUser) : 0,
      idleSince: live?.idleSince ?? null,
      onlineSince: live?.onlineSince ?? null,
      awayTitle: live?.awayTitle ?? null,
      awayMessage: live?.awayMessage
        ? expandAwayVariables(live.awayMessage, viewerScreenName)
        : null,
    };
    const arr = byGroup.get(b.group_id);
    if (arr) {
      arr.push(entry);
    } else if (groups[0]) {
      byGroup.get(groups[0].id)!.push(entry);
    }
  }

  return groups.map((g) => ({
    id: g.id,
    name: g.name,
    sortOrder: g.sort_order,
    buddies: byGroup.get(g.id) || [],
  }));
}

function getRoomSummaries(): ChatRoomSummary[] {
  return Array.from(chatRooms.values())
    .sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return b.members.size - a.members.size || a.name.localeCompare(b.name);
    })
    .map((r) => ({
      name: r.name,
      topic: r.topic,
      memberCount: r.members.size,
      isDefault: r.isDefault,
    }));
}

function buildRoomState(room: LiveChatRoom): ChatRoomState {
  const members = Array.from(room.members)
    .map((norm) => {
      const u = db.getUserByNormalizedName(norm);
      const live = onlineUsers.get(norm);
      if (!u) return null;
      return {
        screenName: u.screen_name,
        normalizedName: u.normalized_name,
        status: (live ? live.status : 'offline') as PresenceStatus,
        buddyIcon: u.buddy_icon || 'preset:winged-chat',
        warningLevel: db.getEffectiveWarningLevel(u),
      };
    })
    .filter((m): m is NonNullable<typeof m> => m !== null)
    .sort((a, b) => a.screenName.localeCompare(b.screenName));

  return {
    name: room.name,
    topic: room.topic,
    members,
    messages: room.messages.slice(-80),
  };
}

function sanitizeStyle(style: Partial<TextStyle> | undefined): TextStyle {
  return {
    fontFamily:
      typeof style?.fontFamily === 'string' && style.fontFamily.length <= 80
        ? style.fontFamily
        : DEFAULT_TEXT_STYLE.fontFamily,
    fontSize:
      typeof style?.fontSize === 'number' && style.fontSize >= 1 && style.fontSize <= 5
        ? Math.round(style.fontSize)
        : DEFAULT_TEXT_STYLE.fontSize,
    color:
      typeof style?.color === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(style.color)
        ? style.color
        : DEFAULT_TEXT_STYLE.color,
    bgColor:
      typeof style?.bgColor === 'string' &&
      (style.bgColor === 'transparent' || /^#[0-9a-fA-F]{3,6}$/.test(style.bgColor))
        ? style.bgColor
        : DEFAULT_TEXT_STYLE.bgColor,
    bold: Boolean(style?.bold),
    italic: Boolean(style?.italic),
    underline: Boolean(style?.underline),
  };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '512kb' }));

function getTokenFromReq(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const token = getTokenFromReq(req);
  if (!token) {
    res.status(401).json({ error: 'Not signed in.' });
    return;
  }
  const user = db.getUserBySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Session expired. Please sign on again.' });
    return;
  }
  (req as express.Request & { user: db.DbUser; token: string }).user = user;
  (req as express.Request & { user: db.DbUser; token: string }).token = token;
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'imissaim.com',
    onlineCount: onlineUsers.size,
  });
});

app.get('/api/invites/:screenName', (req, res) => {
  const sn = String(req.params.screenName || '').trim();
  if (!sn) {
    res.json({ exists: false });
    return;
  }
  const target = db.getUserByScreenName(sn);
  if (!target) {
    res.json({ exists: false });
    return;
  }
  const live = onlineUsers.get(target.normalized_name);
  res.json({
    exists: true,
    screenName: target.screen_name,
    normalizedName: target.normalized_name,
    buddyIcon: target.buddy_icon || 'preset:winged-chat',
    status: (live ? live.status : 'offline') as PresenceStatus,
  });
});

app.post('/api/auth/register', (req, res) => {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
    .split(',')[0]
    .trim();
  if (!checkRateLimit(`reg:${ip}`, 10, 60 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many new Screen Names created recently. Try again later.' });
    return;
  }
  const { screenName, password, invitedBy } = req.body ?? {};
  if (typeof screenName !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Screen Name and Password are required.' });
    return;
  }
  const validation = validateScreenName(screenName);
  if (!validation.valid) {
    res.status(400).json({ error: validation.error });
    return;
  }
  if (password.length < 4 || password.length > 64) {
    res.status(400).json({ error: 'Password must be between 4 and 64 characters.' });
    return;
  }

  const normalized = normalizeScreenName(screenName);
  if (db.getUserByNormalizedName(normalized)) {
    res.status(409).json({
      error: `That Screen Name ("${screenName.trim()}") is already taken! Try adding numbers or spaces.`,
    });
    return;
  }

  try {
    const user = db.createUser(screenName.trim(), hashPassword(password));

    // Mutual auto-add when signing up via an invite link (?add=InviterScreenName)
    let invitedByScreenName: string | null = null;
    if (typeof invitedBy === 'string' && invitedBy.trim()) {
      const inviter = db.getUserByScreenName(invitedBy.trim());
      if (inviter && inviter.normalized_name !== user.normalized_name) {
        const newUserGroups = db.getUserGroups(user.id);
        const inviterGroups = db.getUserGroups(inviter.id);
        db.addBuddy(user.id, newUserGroups[0]?.id ?? 0, inviter.screen_name);
        db.addBuddy(inviter.id, inviterGroups[0]?.id ?? 0, user.screen_name);
        invitedByScreenName = inviter.screen_name;

        if (onlineUsers.has(inviter.normalized_name)) {
          const inviterList = buildBuddyList(inviter.id, inviter.screen_name);
          emitToUser(inviter.normalized_name, 'buddyList:update', { buddyList: inviterList });
        }
      }
    }

    const token = generateSessionToken();
    db.createSession(token, user.id);
    res.status(201).json({
      token,
      user: toUserProfile(user, user.screen_name),
      awayMessages: db.getAwayMessages(user.id),
      blocked: db.getBlockedList(user.id),
      invitedByScreenName,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Could not create Screen Name. Please try again.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
    .split(',')[0]
    .trim();
  if (!checkRateLimit(`login:${ip}`, 25, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many sign-on attempts. Please wait a few minutes.' });
    return;
  }
  const { screenName, password } = req.body ?? {};
  if (typeof screenName !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Screen Name and Password are required.' });
    return;
  }
  const user = db.getUserByScreenName(screenName);
  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({
      error: 'Incorrect Screen Name or Password. Please try again.',
    });
    return;
  }

  const token = generateSessionToken();
  db.createSession(token, user.id);
  res.json({
    token,
    user: toUserProfile(user, user.screen_name),
    awayMessages: db.getAwayMessages(user.id),
    blocked: db.getBlockedList(user.id),
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const { user } = req as express.Request & { user: db.DbUser };
  res.json({
    user: toUserProfile(user, user.screen_name),
    awayMessages: db.getAwayMessages(user.id),
    blocked: db.getBlockedList(user.id),
  });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  const { token } = req as express.Request & { token: string };
  db.deleteSession(token);
  res.json({ ok: true });
});

app.get('/api/users/directory', requireAuth, (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const rows = db.searchUsers(q, 50);
  const results: DirectoryUser[] = rows
    .map((u) => {
      const live = onlineUsers.get(u.normalized_name);
      return {
        screenName: u.screen_name,
        normalizedName: u.normalized_name,
        status: (live ? live.status : 'offline') as PresenceStatus,
        buddyIcon: u.buddy_icon || 'preset:winged-chat',
        warningLevel: db.getEffectiveWarningLevel(u),
        createdAt: u.created_at,
      };
    })
    .sort((a, b) => {
      const rank = (s: PresenceStatus) =>
        s === 'online' ? 0 : s === 'away' ? 1 : s === 'idle' ? 2 : 3;
      return rank(a.status) - rank(b.status) || a.screenName.localeCompare(b.screenName);
    });
  res.json({ users: results });
});

app.get('/api/users/:screenName/profile', requireAuth, (req, res) => {
  const { user: viewer } = req as express.Request & { user: db.DbUser };
  const sn = String(req.params.screenName);
  const target = db.getUserByScreenName(sn);
  if (!target) {
    res.status(404).json({ error: `Screen Name "${sn}" was not found.` });
    return;
  }
  res.json({ profile: toUserProfile(target, viewer.screen_name) });
});

app.get('/api/messages/:screenName', requireAuth, (req, res) => {
  const { user } = req as express.Request & { user: db.DbUser };
  const targetNorm = normalizeScreenName(String(req.params.screenName));
  const history = db.getConversationHistory(user.normalized_name, targetNorm, 60);
  res.json({ messages: history });
});

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Serve built frontend in production (with dynamic Open Graph tags for ?add=ScreenName invites!)
const distDir = path.join(process.cwd(), 'dist');
const distIndexPath = path.join(distDir, 'index.html');
if (fs.existsSync(distIndexPath)) {
  const baseIndexHtml = fs.readFileSync(distIndexPath, 'utf8');
  app.use(express.static(distDir, { index: false }));
  app.get('/{*splat}', (req, res) => {
    const addParam = typeof req.query.add === 'string' ? req.query.add.trim() : '';
    if (addParam) {
      const inviter = db.getUserByScreenName(addParam);
      const display = escapeHtmlAttr(inviter ? inviter.screen_name : addParam.slice(0, 16));
      const customTitle = `${display} invited you to I Miss AIM (imissaim.com)`;
      const customDesc = `Pick a silly Screen Name and IM ${display} in classic AIM style — with Away Messages, Buddy Lists, Warn levels, and classic sounds!`;
      const customized = baseIndexHtml
        .replace(/<title>.*?<\/title>/, `<title>${customTitle}</title>`)
        .replace(
          /(<meta\s+property="og:title"\s+content=")[^"]*(")/,
          `$1${customTitle}$2`
        )
        .replace(
          /(<meta\s+property="og:description"\s+content=")[^"]*(")/,
          `$1${customDesc}$2`
        )
        .replace(
          /(<meta\s+name="twitter:title"\s+content=")[^"]*(")/,
          `$1${customTitle}$2`
        )
        .replace(
          /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/,
          `$1${customDesc}$2`
        );
      res.type('html').send(customized);
      return;
    }
    res.type('html').send(baseIndexHtml);
  });
}

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
  },
});

function emitToUser(normalizedName: string, event: string, payload: unknown): void {
  const live = onlineUsers.get(normalizedName);
  if (!live) return;
  for (const sockId of live.sockets) {
    io.to(sockId).emit(event, payload);
  }
}

function notifyWatchers(
  targetNormalized: string,
  eventType: 'sign_on' | 'sign_off' | 'update'
): void {
  const watcherIds = db.getUsersWatchingBuddy(targetNormalized);
  const targetUser = db.getUserByNormalizedName(targetNormalized);
  if (!targetUser) return;

  for (const watcherId of watcherIds) {
    const watcher = db.getUserById(watcherId);
    if (!watcher) continue;
    const watcherLive = onlineUsers.get(watcher.normalized_name);
    if (!watcherLive) continue;
    const buddyList = buildBuddyList(watcher.id, watcher.screen_name);
    emitToUser(watcher.normalized_name, 'buddy:presence', {
      targetNormalized,
      targetScreenName: targetUser.screen_name,
      eventType,
      buddyList,
    });
  }

  // Also update any chat rooms the user is in
  for (const room of chatRooms.values()) {
    if (room.members.has(targetNormalized)) {
      const state = buildRoomState(room);
      for (const memberNorm of room.members) {
        emitToUser(memberNorm, 'room:state', state);
      }
    }
  }
}

function broadcastRoomList(): void {
  io.emit('rooms:list', { rooms: getRoomSummaries() });
}

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (typeof token !== 'string' || !token) {
    return next(new Error('Authentication required'));
  }
  const user = db.getUserBySessionToken(token);
  if (!user) {
    return next(new Error('Invalid session'));
  }
  (socket as Socket & { user: db.DbUser }).user = user;
  next();
});

io.on('connection', (rawSocket) => {
  const socket = rawSocket as Socket & { user: db.DbUser };
  const user = socket.user;
  const norm = user.normalized_name;

  let live = onlineUsers.get(norm);
  const wasOffline = !live;
  if (!live) {
    live = {
      userId: user.id,
      screenName: user.screen_name,
      normalizedName: norm,
      sockets: new Set([socket.id]),
      status: 'online',
      awayTitle: null,
      awayMessage: null,
      idleSince: null,
      onlineSince: Date.now(),
      autoRepliedTo: new Set(),
    };
    onlineUsers.set(norm, live);
  } else {
    live.sockets.add(socket.id);
  }

  // Send initial state to connecting client
  const freshUser = db.getUserById(user.id) ?? user;
  socket.emit('session:init', {
    user: toUserProfile(freshUser, freshUser.screen_name),
    buddyList: buildBuddyList(user.id, freshUser.screen_name),
    awayMessages: db.getAwayMessages(user.id),
    blocked: db.getBlockedList(user.id),
    rooms: getRoomSummaries(),
    onlineCount: onlineUsers.size,
  });

  if (wasOffline) {
    notifyWatchers(norm, 'sign_on');
    io.emit('stats:online', { onlineCount: onlineUsers.size });
  }

  // Buddy List & Group management
  socket.on('buddy:add', (payload: { screenName?: string; groupId?: number }, cb) => {
    try {
      const targetName = String(payload?.screenName ?? '').trim();
      const validation = validateScreenName(targetName);
      if (!validation.valid) {
        cb?.({ error: validation.error });
        return;
      }
      const targetNorm = normalizeScreenName(targetName);
      if (targetNorm === norm) {
        cb?.({ error: 'You cannot add yourself to your Buddy List.' });
        return;
      }
      const existing = db.getUserByNormalizedName(targetNorm);
      if (!existing) {
        cb?.({
          error: `Screen Name "${targetName}" is not registered on imissaim.com yet. Invite them to sign up!`,
        });
        return;
      }
      db.addBuddy(user.id, Number(payload?.groupId || 0), existing.screen_name);
      const buddyList = buildBuddyList(user.id, user.screen_name);
      emitToUser(norm, 'buddyList:update', { buddyList });
      cb?.({ ok: true, buddyList });
    } catch (err) {
      cb?.({ error: err instanceof Error ? err.message : 'Failed to add buddy.' });
    }
  });

  socket.on('buddy:remove', (payload: { normalizedName?: string }, cb) => {
    const targetNorm = String(payload?.normalizedName ?? '');
    if (!targetNorm) return;
    db.removeBuddy(user.id, targetNorm);
    const buddyList = buildBuddyList(user.id, user.screen_name);
    emitToUser(norm, 'buddyList:update', { buddyList });
    cb?.({ ok: true, buddyList });
  });

  socket.on('buddy:move', (payload: { normalizedName?: string; groupId?: number }, cb) => {
    if (!payload?.normalizedName || !payload?.groupId) return;
    db.moveBuddyToGroup(user.id, payload.normalizedName, Number(payload.groupId));
    const buddyList = buildBuddyList(user.id, user.screen_name);
    emitToUser(norm, 'buddyList:update', { buddyList });
    cb?.({ ok: true, buddyList });
  });

  socket.on('group:add', (payload: { name?: string }, cb) => {
    try {
      db.addGroup(user.id, String(payload?.name ?? ''));
      const buddyList = buildBuddyList(user.id, user.screen_name);
      emitToUser(norm, 'buddyList:update', { buddyList });
      cb?.({ ok: true, buddyList });
    } catch (err) {
      cb?.({ error: err instanceof Error ? err.message : 'Could not add group.' });
    }
  });

  socket.on('group:rename', (payload: { groupId?: number; name?: string }, cb) => {
    try {
      db.renameGroup(user.id, Number(payload?.groupId), String(payload?.name ?? ''));
      const buddyList = buildBuddyList(user.id, user.screen_name);
      emitToUser(norm, 'buddyList:update', { buddyList });
      cb?.({ ok: true, buddyList });
    } catch (err) {
      cb?.({ error: err instanceof Error ? err.message : 'Could not rename group.' });
    }
  });

  socket.on('group:delete', (payload: { groupId?: number }, cb) => {
    try {
      db.deleteGroup(user.id, Number(payload?.groupId));
      const buddyList = buildBuddyList(user.id, user.screen_name);
      emitToUser(norm, 'buddyList:update', { buddyList });
      cb?.({ ok: true, buddyList });
    } catch (err) {
      cb?.({ error: err instanceof Error ? err.message : 'Could not delete group.' });
    }
  });

  // Direct Instant Messaging
  socket.on(
    'im:send',
    (payload: { to?: string; text?: string; style?: Partial<TextStyle> }, cb) => {
      if (!checkRateLimit(`im:${norm}`, 30, 60 * 1000)) {
        cb?.({ error: 'Slow down! You are sending IMs too quickly.' });
        return;
      }
      const rawTo = String(payload?.to ?? '').trim();
      const rawText = String(payload?.text ?? '').trim();
      if (!rawTo || !rawText) {
        cb?.({ error: 'Message cannot be empty.' });
        return;
      }
      if (rawText.length > 2500) {
        cb?.({ error: 'Message is too long (max 2500 characters).' });
        return;
      }

      const targetUser = db.getUserByScreenName(rawTo);
      if (!targetUser) {
        cb?.({ error: `Screen Name "${rawTo}" does not exist.` });
        return;
      }
      if (targetUser.normalized_name === norm) {
        cb?.({ error: 'You cannot send an IM to yourself.' });
        return;
      }

      // Check block lists
      if (db.isBlocked(user.id, targetUser.normalized_name)) {
        cb?.({ error: `You have blocked ${targetUser.screen_name}. Unblock them to send an IM.` });
        return;
      }
      if (db.isBlocked(targetUser.id, norm)) {
        cb?.({ error: `Unable to send message to ${targetUser.screen_name}.` });
        return;
      }

      const throttled = throttleWarned(norm, currentWarningLevel(user.id));
      if (throttled) {
        cb?.({ error: throttled });
        return;
      }

      // Sender activity clears idle state
      const senderLive = onlineUsers.get(norm);
      if (senderLive && senderLive.status === 'idle') {
        senderLive.status = 'online';
        senderLive.idleSince = null;
        notifyWatchers(norm, 'update');
        const updatedSelf = db.getUserById(user.id);
        if (updatedSelf) {
          emitToUser(norm, 'self:update', { user: toUserProfile(updatedSelf, updatedSelf.screen_name) });
        }
      }

      const message: DirectMessage = {
        id: crypto.randomUUID(),
        from: user.screen_name,
        fromNormalized: norm,
        to: targetUser.screen_name,
        toNormalized: targetUser.normalized_name,
        text: rawText,
        style: sanitizeStyle(payload?.style),
        timestamp: Date.now(),
      };

      db.saveDirectMessage(message);

      // Deliver to all sender sockets and all recipient sockets
      emitToUser(norm, 'im:receive', { message });
      const targetLive = onlineUsers.get(targetUser.normalized_name);
      if (targetLive) {
        emitToUser(targetUser.normalized_name, 'im:receive', { message });

        // Classic AIM Away auto-response!
        if (
          targetLive.status === 'away' &&
          targetLive.awayMessage &&
          !targetLive.autoRepliedTo.has(norm)
        ) {
          targetLive.autoRepliedTo.add(norm);
          const expanded = expandAwayVariables(targetLive.awayMessage, user.screen_name);
          const autoMsg: DirectMessage = {
            id: crypto.randomUUID(),
            from: targetUser.screen_name,
            fromNormalized: targetUser.normalized_name,
            to: user.screen_name,
            toNormalized: norm,
            text: expanded,
            style: { ...DEFAULT_TEXT_STYLE, italic: true, color: '#444444' },
            timestamp: Date.now() + 1,
            isAutoResponse: true,
          };
          db.saveDirectMessage(autoMsg);
          emitToUser(norm, 'im:receive', { message: autoMsg });
          emitToUser(targetUser.normalized_name, 'im:receive', { message: autoMsg });
        }
      }

      cb?.({
        ok: true,
        message,
        recipientOffline: !targetLive,
      });
    }
  );

  socket.on('im:typing', (payload: { to?: string; isTyping?: boolean }) => {
    const targetNorm = normalizeScreenName(String(payload?.to ?? ''));
    if (!targetNorm || targetNorm === norm) return;
    const targetUser = db.getUserByNormalizedName(targetNorm);
    if (!targetUser || db.isBlocked(targetUser.id, norm)) return;
    emitToUser(targetNorm, 'im:typing', {
      from: user.screen_name,
      fromNormalized: norm,
      isTyping: Boolean(payload?.isTyping),
    });
  });

  // Presence: Away & Idle
  socket.on('presence:setAway', (payload: { title?: string; message?: string }, cb) => {
    const current = onlineUsers.get(norm);
    if (!current) return;
    current.status = 'away';
    current.awayTitle = String(payload?.title ?? 'Away Message').slice(0, 60);
    current.awayMessage = String(payload?.message ?? 'I am away from my computer right now.').slice(
      0,
      1000
    );
    current.idleSince = null;
    current.autoRepliedTo.clear();

    const updated = db.getUserById(user.id)!;
    emitToUser(norm, 'self:update', { user: toUserProfile(updated, updated.screen_name) });
    notifyWatchers(norm, 'update');
    cb?.({ ok: true });
  });

  socket.on('presence:clearAway', (_payload, cb) => {
    const current = onlineUsers.get(norm);
    if (!current) return;
    current.status = 'online';
    current.awayTitle = null;
    current.awayMessage = null;
    current.idleSince = null;
    current.autoRepliedTo.clear();

    const updated = db.getUserById(user.id)!;
    emitToUser(norm, 'self:update', { user: toUserProfile(updated, updated.screen_name) });
    notifyWatchers(norm, 'update');
    cb?.({ ok: true });
  });

  socket.on('presence:setIdle', (payload: { isIdle?: boolean; idleSince?: number }) => {
    const current = onlineUsers.get(norm);
    if (!current) return;
    // Do not override Away with Idle
    if (current.status === 'away') return;
    if (payload?.isIdle) {
      current.status = 'idle';
      current.idleSince = typeof payload.idleSince === 'number' ? payload.idleSince : Date.now();
    } else if (current.status === 'idle') {
      current.status = 'online';
      current.idleSince = null;
    }
    const updated = db.getUserById(user.id)!;
    emitToUser(norm, 'self:update', { user: toUserProfile(updated, updated.screen_name) });
    notifyWatchers(norm, 'update');
  });

  // Away Message Presets CRUD
  socket.on('away:save', (payload: { id?: number; title?: string; body?: string }, cb) => {
    const awayMessages = db.saveAwayMessage(
      user.id,
      String(payload?.title ?? 'Away Message'),
      String(payload?.body ?? ''),
      payload?.id
    );
    emitToUser(norm, 'away:list', { awayMessages });
    cb?.({ ok: true, awayMessages });
  });

  socket.on('away:delete', (payload: { id?: number }, cb) => {
    if (!payload?.id) return;
    const awayMessages = db.deleteAwayMessage(user.id, Number(payload.id));
    emitToUser(norm, 'away:list', { awayMessages });
    cb?.({ ok: true, awayMessages });
  });

  // Profile & Buddy Icon
  socket.on(
    'profile:update',
    (
      payload: { profileText?: string; profileStyle?: Partial<TextStyle>; buddyIcon?: string },
      cb
    ) => {
      const updated = db.updateProfile(
        user.id,
        String(payload?.profileText ?? ''),
        sanitizeStyle(payload?.profileStyle),
        String(payload?.buddyIcon ?? 'preset:winged-chat')
      );
      emitToUser(norm, 'self:update', { user: toUserProfile(updated, updated.screen_name) });
      notifyWatchers(norm, 'update');
      cb?.({ ok: true, user: toUserProfile(updated, updated.screen_name) });
    }
  );

  // Classic Warn Button
  socket.on('user:warn', (payload: { target?: string; anonymous?: boolean }, cb) => {
    const targetUser = db.getUserByScreenName(String(payload?.target ?? ''));
    if (!targetUser) {
      cb?.({ error: 'User not found.' });
      return;
    }
    if (targetUser.normalized_name === norm) {
      cb?.({ error: 'You cannot warn yourself.' });
      return;
    }

    if (isProtected(targetUser.normalized_name)) {
      cb?.({ error: `${targetUser.screen_name} cannot be warned.` });
      return;
    }

    const cooldownKey = `${norm}:${targetUser.normalized_name}`;
    const lastWarn = warnCooldowns.get(cooldownKey) ?? 0;
    const elapsed = Date.now() - lastWarn;
    if (elapsed < 30_000) {
      const secs = Math.ceil((30_000 - elapsed) / 1000);
      cb?.({ error: `Wait ${secs}s before warning ${targetUser.screen_name} again.` });
      return;
    }
    warnCooldowns.set(cooldownKey, Date.now());

    const anonymous = Boolean(payload?.anonymous);
    const amount = anonymous ? 5 : 10;
    const newLevel = db.incrementWarningLevel(targetUser.id, amount);

    emitToUser(targetUser.normalized_name, 'user:warned', {
      from: anonymous ? null : user.screen_name,
      anonymous,
      amount,
      newLevel,
    });

    const refreshedTarget = db.getUserById(targetUser.id)!;
    emitToUser(targetUser.normalized_name, 'self:update', {
      user: toUserProfile(refreshedTarget, refreshedTarget.screen_name),
    });
    notifyWatchers(targetUser.normalized_name, 'update');

    cb?.({ ok: true, newLevel });
  });

  // Block / Unblock
  socket.on('user:block', (payload: { target?: string; blocked?: boolean }, cb) => {
    const targetNorm = normalizeScreenName(String(payload?.target ?? ''));
    if (!targetNorm || targetNorm === norm) return;
    db.setBlocked(user.id, targetNorm, Boolean(payload?.blocked));
    const blocked = db.getBlockedList(user.id);
    emitToUser(norm, 'blocked:update', { blocked });
    cb?.({ ok: true, blocked });
  });

  // Chat Rooms
  socket.on('rooms:get', (_payload, cb) => {
    cb?.({ rooms: getRoomSummaries() });
  });

  socket.on('room:join', (payload: { room?: string; topic?: string }, cb) => {
    const rawName = String(payload?.room ?? '')
      .replace(/^#+/, '')
      .trim()
      .slice(0, 28);
    if (!rawName || !/^[A-Za-z0-9 _-]+$/.test(rawName)) {
      cb?.({ error: 'Room name may only contain letters, numbers, spaces, - and _.' });
      return;
    }
    const key = rawName.toLowerCase();
    let room = chatRooms.get(key);
    if (!room) {
      room = {
        name: rawName,
        topic: String(payload?.topic ?? `Chat room #${rawName}`).slice(0, 120),
        isDefault: false,
        members: new Set(),
        messages: [],
      };
      chatRooms.set(key, room);
    }

    const alreadyIn = room.members.has(norm);
    room.members.add(norm);

    if (!alreadyIn) {
      const sysMsg: ChatRoomMessage = {
        id: crypto.randomUUID(),
        room: room.name,
        from: 'System',
        fromNormalized: 'system',
        text: `${user.screen_name} has entered the room.`,
        style: DEFAULT_TEXT_STYLE,
        timestamp: Date.now(),
        isSystem: true,
      };
      room.messages.push(sysMsg);
      if (room.messages.length > 150) room.messages.shift();
    }

    const state = buildRoomState(room);
    for (const memberNorm of room.members) {
      emitToUser(memberNorm, 'room:state', state);
    }
    broadcastRoomList();
    cb?.({ ok: true, room: state });
  });

  socket.on('room:leave', (payload: { room?: string }) => {
    const key = String(payload?.room ?? '')
      .replace(/^#+/, '')
      .trim()
      .toLowerCase();
    const room = chatRooms.get(key);
    if (!room || !room.members.has(norm)) return;
    room.members.delete(norm);

    const sysMsg: ChatRoomMessage = {
      id: crypto.randomUUID(),
      room: room.name,
      from: 'System',
      fromNormalized: 'system',
      text: `${user.screen_name} has left the room.`,
      style: DEFAULT_TEXT_STYLE,
      timestamp: Date.now(),
      isSystem: true,
    };
    room.messages.push(sysMsg);
    if (room.messages.length > 150) room.messages.shift();

    if (!room.isDefault && room.members.size === 0) {
      chatRooms.delete(key);
    } else {
      const state = buildRoomState(room);
      for (const memberNorm of room.members) {
        emitToUser(memberNorm, 'room:state', state);
      }
    }
    broadcastRoomList();
  });

  socket.on(
    'room:message',
    (payload: { room?: string; text?: string; style?: Partial<TextStyle> }, cb) => {
      if (!checkRateLimit(`room:${norm}`, 25, 60 * 1000)) {
        cb?.({ error: 'Slow down! Too many chat room messages.' });
        return;
      }
      const key = String(payload?.room ?? '')
        .replace(/^#+/, '')
        .trim()
        .toLowerCase();
      const text = String(payload?.text ?? '').trim();
      if (!text) return;
      const room = chatRooms.get(key);
      if (!room || !room.members.has(norm)) {
        cb?.({ error: 'You are not in this chat room.' });
        return;
      }

      const throttled = throttleWarned(norm, currentWarningLevel(user.id));
      if (throttled) {
        cb?.({ error: throttled });
        return;
      }

      const msg: ChatRoomMessage = {
        id: crypto.randomUUID(),
        room: room.name,
        from: user.screen_name,
        fromNormalized: norm,
        text: text.slice(0, 2000),
        style: sanitizeStyle(payload?.style),
        timestamp: Date.now(),
      };
      room.messages.push(msg);
      if (room.messages.length > 150) room.messages.shift();

      for (const memberNorm of room.members) {
        emitToUser(memberNorm, 'room:message', { message: msg });
      }
      cb?.({ ok: true });
    }
  );

  socket.on('room:invite', (payload: { to?: string; room?: string; message?: string }, cb) => {
    const targetUser = db.getUserByScreenName(String(payload?.to ?? ''));
    const roomName = String(payload?.room ?? '').replace(/^#+/, '').trim();
    if (!targetUser || !roomName) {
      cb?.({ error: 'Invalid invite.' });
      return;
    }
    if (db.isBlocked(targetUser.id, norm)) {
      cb?.({ error: `Unable to invite ${targetUser.screen_name}.` });
      return;
    }
    const targetLive = onlineUsers.get(targetUser.normalized_name);
    if (!targetLive) {
      cb?.({ error: `${targetUser.screen_name} is currently offline.` });
      return;
    }
    emitToUser(targetUser.normalized_name, 'room:invited', {
      from: user.screen_name,
      room: roomName,
      message: String(payload?.message ?? `Join me in #${roomName}!`).slice(0, 200),
    });
    cb?.({ ok: true });
  });

  // Disconnect cleanup
  socket.on('disconnect', () => {
    const current = onlineUsers.get(norm);
    if (!current) return;
    current.sockets.delete(socket.id);
    if (current.sockets.size === 0) {
      onlineUsers.delete(norm);

      // Remove from all chat rooms
      for (const [key, room] of chatRooms.entries()) {
        if (room.members.has(norm)) {
          room.members.delete(norm);
          const sysMsg: ChatRoomMessage = {
            id: crypto.randomUUID(),
            room: room.name,
            from: 'System',
            fromNormalized: 'system',
            text: `${user.screen_name} has signed off.`,
            style: DEFAULT_TEXT_STYLE,
            timestamp: Date.now(),
            isSystem: true,
          };
          room.messages.push(sysMsg);
          if (!room.isDefault && room.members.size === 0) {
            chatRooms.delete(key);
          } else {
            const state = buildRoomState(room);
            for (const memberNorm of room.members) {
              emitToUser(memberNorm, 'room:state', state);
            }
          }
        }
      }

      notifyWatchers(norm, 'sign_off');
      broadcastRoomList();
      io.emit('stats:online', { onlineCount: onlineUsers.size });
    }
  });
});

const PORT = Number(process.env.PORT || 3001);
server.listen(PORT, () => {
  console.log(`I Miss AIM (imissaim.com) server listening on http://localhost:${PORT}`);
});
