import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  AwayMessagePreset,
  DEFAULT_TEXT_STYLE,
  DirectMessage,
  TextStyle,
  normalizeScreenName,
} from '../shared/types';
import { isProtected } from './protected';

export interface DbUser {
  id: number;
  screen_name: string;
  normalized_name: string;
  password_hash: string;
  profile_text: string;
  profile_style: string;
  buddy_icon: string;
  warning_level: number;
  last_warn_decay: number;
  created_at: number;
}

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });
const dbPath = process.env.DB_PATH || path.join(dataDir, 'imissaim.db');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    screen_name TEXT NOT NULL,
    normalized_name TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    profile_text TEXT NOT NULL DEFAULT '',
    profile_style TEXT NOT NULL DEFAULT '{}',
    buddy_icon TEXT NOT NULL DEFAULT 'preset:winged-chat',
    warning_level INTEGER NOT NULL DEFAULT 0,
    last_warn_decay INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS buddy_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE(user_id, name),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS buddies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    group_id INTEGER NOT NULL,
    buddy_normalized_name TEXT NOT NULL,
    buddy_display_name TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE(user_id, buddy_normalized_name),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (group_id) REFERENCES buddy_groups(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS blocked_users (
    user_id INTEGER NOT NULL,
    blocked_normalized_name TEXT NOT NULL,
    PRIMARY KEY (user_id, blocked_normalized_name),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS away_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    from_normalized TEXT NOT NULL,
    from_screen_name TEXT NOT NULL,
    to_normalized TEXT NOT NULL,
    to_screen_name TEXT NOT NULL,
    text TEXT NOT NULL,
    style_json TEXT NOT NULL,
    is_auto_response INTEGER NOT NULL DEFAULT 0,
    timestamp INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages(from_normalized, to_normalized, timestamp);
`);

export function parseStyle(json: string | null | undefined): TextStyle {
  if (!json) return { ...DEFAULT_TEXT_STYLE };
  try {
    return { ...DEFAULT_TEXT_STYLE, ...JSON.parse(json) };
  } catch {
    return { ...DEFAULT_TEXT_STYLE };
  }
}

export function getEffectiveWarningLevel(user: DbUser): number {
  if (user.warning_level <= 0 || isProtected(user.normalized_name)) return 0;
  // Classic AIM warning decays ~5% every 15 minutes
  const now = Date.now();
  const intervals = Math.floor((now - user.last_warn_decay) / (15 * 60 * 1000));
  if (intervals <= 0) return user.warning_level;
  const decayed = Math.max(0, user.warning_level - intervals * 5);
  db.prepare('UPDATE users SET warning_level = ?, last_warn_decay = ? WHERE id = ?').run(
    decayed,
    now,
    user.id
  );
  return decayed;
}

export function createUser(screenName: string, passwordHash: string): DbUser {
  const normalized = normalizeScreenName(screenName);
  const now = Date.now();
  const defaultProfile = `Hey! I'm ${screenName} on imissaim.com.\nSend me an IM! :-)`;
  const result = db
    .prepare(
      `INSERT INTO users (screen_name, normalized_name, password_hash, profile_text, profile_style, buddy_icon, warning_level, last_warn_decay, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`
    )
    .run(
      screenName.trim(),
      normalized,
      passwordHash,
      defaultProfile,
      JSON.stringify(DEFAULT_TEXT_STYLE),
      'preset:winged-chat',
      now,
      now
    );

  const userId = Number(result.lastInsertRowid);

  // Classic default Buddy List groups
  const insertGroup = db.prepare(
    'INSERT INTO buddy_groups (user_id, name, sort_order) VALUES (?, ?, ?)'
  );
  insertGroup.run(userId, 'Buddies', 0);
  insertGroup.run(userId, 'Family', 1);
  insertGroup.run(userId, 'Co-Workers', 2);

  // Classic Away Message presets
  const insertAway = db.prepare(
    'INSERT INTO away_messages (user_id, title, body, is_default) VALUES (?, ?, ?, ?)'
  );
  insertAway.run(
    userId,
    'Default Away Message',
    'I am away from my computer right now, %n. Leave a message!',
    1
  );
  insertAway.run(
    userId,
    'BRB',
    'brb grabbing a snack ~ leave me an IM, %n! (away since %t)',
    0
  );
  insertAway.run(
    userId,
    'Song Lyrics',
    '~*~ Say it ain\'t so, I will not go, turn the lights off, carry me home ~*~ leave a message %n!',
    0
  );
  insertAway.run(
    userId,
    'Out with Friends',
    'Out with friends! Leave an IM and I will get back to you later, %n.',
    0
  );
  insertAway.run(
    userId,
    'Sleeping',
    'zZzZzZz... asleep! Catch you tomorrow, %n.',
    0
  );

  return getUserById(userId)!;
}

export function getUserById(id: number): DbUser | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as DbUser | undefined;
  return row ?? null;
}

export function getUserByNormalizedName(normalized: string): DbUser | null {
  const row = db
    .prepare('SELECT * FROM users WHERE normalized_name = ?')
    .get(normalized) as DbUser | undefined;
  return row ?? null;
}

export function getUserByScreenName(screenName: string): DbUser | null {
  return getUserByNormalizedName(normalizeScreenName(screenName));
}

export function createSession(token: string, userId: number): void {
  db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    Date.now()
  );
}

export function getUserBySessionToken(token: string): DbUser | null {
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token) as DbUser | undefined;
  return row ?? null;
}

export function deleteSession(token: string): void {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function getUserGroups(userId: number): Array<{ id: number; name: string; sort_order: number }> {
  return db
    .prepare('SELECT id, name, sort_order FROM buddy_groups WHERE user_id = ? ORDER BY sort_order ASC, id ASC')
    .all(userId) as Array<{ id: number; name: string; sort_order: number }>;
}

export function getUserBuddies(userId: number): Array<{
  id: number;
  group_id: number;
  buddy_normalized_name: string;
  buddy_display_name: string;
}> {
  return db
    .prepare(
      'SELECT id, group_id, buddy_normalized_name, buddy_display_name FROM buddies WHERE user_id = ? ORDER BY buddy_display_name COLLATE NOCASE ASC'
    )
    .all(userId) as Array<{
    id: number;
    group_id: number;
    buddy_normalized_name: string;
    buddy_display_name: string;
  }>;
}

export function addGroup(userId: number, name: string): { id: number; name: string; sort_order: number } {
  const trimmed = name.trim().slice(0, 32);
  if (!trimmed) throw new Error('Group name cannot be empty.');
  const maxRow = db
    .prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM buddy_groups WHERE user_id = ?')
    .get(userId) as { m: number };
  const sortOrder = (maxRow?.m ?? -1) + 1;
  const res = db
    .prepare('INSERT INTO buddy_groups (user_id, name, sort_order) VALUES (?, ?, ?)')
    .run(userId, trimmed, sortOrder);
  return { id: Number(res.lastInsertRowid), name: trimmed, sort_order: sortOrder };
}

export function renameGroup(userId: number, groupId: number, newName: string): void {
  const trimmed = newName.trim().slice(0, 32);
  if (!trimmed) throw new Error('Group name cannot be empty.');
  db.prepare('UPDATE buddy_groups SET name = ? WHERE id = ? AND user_id = ?').run(
    trimmed,
    groupId,
    userId
  );
}

export function deleteGroup(userId: number, groupId: number): void {
  const groups = getUserGroups(userId);
  if (groups.length <= 1) {
    throw new Error('You must keep at least one Buddy List group.');
  }
  const fallback = groups.find((g) => g.id !== groupId);
  if (fallback) {
    db.prepare('UPDATE buddies SET group_id = ? WHERE user_id = ? AND group_id = ?').run(
      fallback.id,
      userId,
      groupId
    );
  }
  db.prepare('DELETE FROM buddy_groups WHERE id = ? AND user_id = ?').run(groupId, userId);
}

export function addBuddy(
  userId: number,
  groupId: number,
  buddyScreenName: string
): { buddyNormalized: string; buddyDisplay: string } {
  const normalized = normalizeScreenName(buddyScreenName);
  const existingUser = getUserByNormalizedName(normalized);
  const displayName = existingUser ? existingUser.screen_name : buddyScreenName.trim();

  // Verify group belongs to user
  const grp = db
    .prepare('SELECT id FROM buddy_groups WHERE id = ? AND user_id = ?')
    .get(groupId, userId) as { id: number } | undefined;
  let targetGroupId = grp?.id;
  if (!targetGroupId) {
    const groups = getUserGroups(userId);
    targetGroupId = groups[0]?.id ?? addGroup(userId, 'Buddies').id;
  }

  db.prepare(
    `INSERT INTO buddies (user_id, group_id, buddy_normalized_name, buddy_display_name, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, buddy_normalized_name) DO UPDATE SET group_id = excluded.group_id, buddy_display_name = excluded.buddy_display_name`
  ).run(userId, targetGroupId, normalized, displayName, Date.now());

  return { buddyNormalized: normalized, buddyDisplay: displayName };
}

export function removeBuddy(userId: number, buddyNormalized: string): void {
  db.prepare('DELETE FROM buddies WHERE user_id = ? AND buddy_normalized_name = ?').run(
    userId,
    buddyNormalized
  );
}

export function moveBuddyToGroup(userId: number, buddyNormalized: string, groupId: number): void {
  const grp = db
    .prepare('SELECT id FROM buddy_groups WHERE id = ? AND user_id = ?')
    .get(groupId, userId) as { id: number } | undefined;
  if (!grp) return;
  db.prepare(
    'UPDATE buddies SET group_id = ? WHERE user_id = ? AND buddy_normalized_name = ?'
  ).run(groupId, userId, buddyNormalized);
}

export function getUsersWatchingBuddy(buddyNormalized: string): number[] {
  const rows = db
    .prepare('SELECT DISTINCT user_id FROM buddies WHERE buddy_normalized_name = ?')
    .all(buddyNormalized) as Array<{ user_id: number }>;
  return rows.map((r) => r.user_id);
}

export function getBlockedList(userId: number): string[] {
  const rows = db
    .prepare('SELECT blocked_normalized_name FROM blocked_users WHERE user_id = ?')
    .all(userId) as Array<{ blocked_normalized_name: string }>;
  return rows.map((r) => r.blocked_normalized_name);
}

export function isBlocked(userId: number, senderNormalized: string): boolean {
  const row = db
    .prepare(
      'SELECT 1 FROM blocked_users WHERE user_id = ? AND blocked_normalized_name = ?'
    )
    .get(userId, senderNormalized);
  return Boolean(row);
}

export function setBlocked(userId: number, targetNormalized: string, blocked: boolean): void {
  if (blocked) {
    db.prepare(
      'INSERT OR IGNORE INTO blocked_users (user_id, blocked_normalized_name) VALUES (?, ?)'
    ).run(userId, targetNormalized);
  } else {
    db.prepare(
      'DELETE FROM blocked_users WHERE user_id = ? AND blocked_normalized_name = ?'
    ).run(userId, targetNormalized);
  }
}

export function getAwayMessages(userId: number): AwayMessagePreset[] {
  const rows = db
    .prepare('SELECT id, title, body, is_default FROM away_messages WHERE user_id = ? ORDER BY is_default DESC, id ASC')
    .all(userId) as Array<{ id: number; title: string; body: string; is_default: number }>;
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    isDefault: Boolean(r.is_default),
  }));
}

export function saveAwayMessage(
  userId: number,
  title: string,
  body: string,
  id?: number
): AwayMessagePreset[] {
  const cleanTitle = title.trim().slice(0, 48) || 'Away Message';
  const cleanBody = body.slice(0, 1000);
  if (id) {
    db.prepare('UPDATE away_messages SET title = ?, body = ? WHERE id = ? AND user_id = ?').run(
      cleanTitle,
      cleanBody,
      id,
      userId
    );
  } else {
    db.prepare(
      'INSERT INTO away_messages (user_id, title, body, is_default) VALUES (?, ?, ?, 0)'
    ).run(userId, cleanTitle, cleanBody);
  }
  return getAwayMessages(userId);
}

export function deleteAwayMessage(userId: number, id: number): AwayMessagePreset[] {
  db.prepare('DELETE FROM away_messages WHERE id = ? AND user_id = ?').run(id, userId);
  return getAwayMessages(userId);
}

export function updateProfile(
  userId: number,
  profileText: string,
  profileStyle: TextStyle,
  buddyIcon: string
): DbUser {
  const safeText = profileText.slice(0, 2000);
  const safeIcon = buddyIcon.slice(0, 50000); // allows preset key or small data URL
  db.prepare(
    'UPDATE users SET profile_text = ?, profile_style = ?, buddy_icon = ? WHERE id = ?'
  ).run(safeText, JSON.stringify(profileStyle), safeIcon, userId);
  return getUserById(userId)!;
}

export function incrementWarningLevel(targetUserId: number, amount: number): number {
  const target = getUserById(targetUserId);
  if (!target) return 0;
  const current = getEffectiveWarningLevel(target);
  const next = Math.min(100, current + amount);
  db.prepare('UPDATE users SET warning_level = ?, last_warn_decay = ? WHERE id = ?').run(
    next,
    Date.now(),
    targetUserId
  );
  return next;
}

export function saveDirectMessage(msg: DirectMessage): void {
  db.prepare(
    `INSERT INTO messages (id, from_normalized, from_screen_name, to_normalized, to_screen_name, text, style_json, is_auto_response, timestamp)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    msg.id,
    msg.fromNormalized,
    msg.from,
    msg.toNormalized,
    msg.to,
    msg.text,
    JSON.stringify(msg.style),
    msg.isAutoResponse ? 1 : 0,
    msg.timestamp
  );
}

export function getConversationHistory(
  userANormalized: string,
  userBNormalized: string,
  limit = 60
): DirectMessage[] {
  const rows = db
    .prepare(
      `SELECT * FROM messages
       WHERE (from_normalized = ? AND to_normalized = ?)
          OR (from_normalized = ? AND to_normalized = ?)
       ORDER BY timestamp DESC
       LIMIT ?`
    )
    .all(userANormalized, userBNormalized, userBNormalized, userANormalized, limit) as Array<{
    id: string;
    from_normalized: string;
    from_screen_name: string;
    to_normalized: string;
    to_screen_name: string;
    text: string;
    style_json: string;
    is_auto_response: number;
    timestamp: number;
  }>;

  return rows.reverse().map((r) => ({
    id: r.id,
    from: r.from_screen_name,
    fromNormalized: r.from_normalized,
    to: r.to_screen_name,
    toNormalized: r.to_normalized,
    text: r.text,
    style: parseStyle(r.style_json),
    timestamp: r.timestamp,
    isAutoResponse: Boolean(r.is_auto_response),
  }));
}

export function searchUsers(query: string, limit = 40): DbUser[] {
  const q = query.trim();
  if (!q) {
    return db
      .prepare('SELECT * FROM users ORDER BY created_at DESC LIMIT ?')
      .all(limit) as unknown as DbUser[];
  }
  const like = `%${q.toLowerCase()}%`;
  const normLike = `%${normalizeScreenName(q)}%`;
  return db
    .prepare(
      `SELECT * FROM users
       WHERE lower(screen_name) LIKE ? OR normalized_name LIKE ?
       ORDER BY screen_name COLLATE NOCASE ASC
       LIMIT ?`
    )
    .all(like, normLike, limit) as unknown as DbUser[];
}
