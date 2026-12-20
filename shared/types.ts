export type PresenceStatus = 'online' | 'away' | 'idle' | 'offline';

export interface TextStyle {
  fontFamily: string;
  fontSize: number; // 1 = small (10px), 2 = normal (12px), 3 = medium (14px), 4 = large (18px), 5 = xlarge (22px)
  color: string;
  bgColor: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export const DEFAULT_TEXT_STYLE: TextStyle = {
  fontFamily: '"Times New Roman", Times, serif',
  fontSize: 3,
  color: '#000000',
  bgColor: 'transparent',
  bold: false,
  italic: false,
  underline: false,
};

export interface UserProfile {
  id: number;
  screenName: string;
  normalizedName: string;
  profileText: string;
  profileStyle: TextStyle;
  buddyIcon: string; // preset key like 'preset:running-man' or data/https URL
  warningLevel: number; // 0 to 100
  createdAt: number;
  status: PresenceStatus;
  awayTitle: string | null;
  awayMessage: string | null;
  idleSince: number | null;
  onlineSince: number | null;
}

export interface AwayMessagePreset {
  id: number;
  title: string;
  body: string;
  isDefault: boolean;
}

export interface BuddyEntry {
  id: number;
  groupId: number;
  screenName: string;
  normalizedName: string;
  status: PresenceStatus;
  buddyIcon: string;
  warningLevel: number;
  idleSince: number | null;
  onlineSince: number | null;
  awayTitle: string | null;
  awayMessage: string | null;
  justSignedOn?: boolean;
  justSignedOff?: boolean;
}

export interface BuddyGroup {
  id: number;
  name: string;
  sortOrder: number;
  buddies: BuddyEntry[];
}

export interface DirectMessage {
  id: string;
  from: string;
  fromNormalized: string;
  to: string;
  toNormalized: string;
  text: string;
  style: TextStyle;
  timestamp: number;
  isAutoResponse?: boolean;
}

export interface ChatRoomSummary {
  name: string;
  topic: string;
  memberCount: number;
  isDefault: boolean;
}

export interface ChatRoomMessage {
  id: string;
  room: string;
  from: string;
  fromNormalized: string;
  text: string;
  style: TextStyle;
  timestamp: number;
  isSystem?: boolean;
}

export interface ChatRoomState {
  name: string;
  topic: string;
  members: Array<{
    screenName: string;
    normalizedName: string;
    status: PresenceStatus;
    buddyIcon: string;
    warningLevel: number;
  }>;
  messages: ChatRoomMessage[];
}

export interface DirectoryUser {
  screenName: string;
  normalizedName: string;
  status: PresenceStatus;
  buddyIcon: string;
  warningLevel: number;
  createdAt: number;
}

export interface UserPreferences {
  soundsEnabled: boolean;
  volume: number; // 0 to 1
  showTimestamps: boolean;
  enableEmoticons: boolean;
  idleMinutes: number;
  playDoorSounds: boolean;
  playImSounds: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  soundsEnabled: true,
  volume: 0.7,
  showTimestamps: true,
  enableEmoticons: true,
  idleMinutes: 10,
  playDoorSounds: true,
  playImSounds: true,
};

export function normalizeScreenName(name: string): string {
  return name.replace(/\s+/g, '').toLowerCase();
}

export function validateScreenName(name: string): { valid: boolean; error?: string } {
  const trimmed = name.trim();
  if (trimmed.length < 3 || trimmed.length > 16) {
    return { valid: false, error: 'Screen Name must be 3 to 16 characters long.' };
  }
  if (!/^[A-Za-z]/.test(trimmed)) {
    return { valid: false, error: 'Screen Name must start with a letter.' };
  }
  if (!/^[A-Za-z0-9 ]+$/.test(trimmed)) {
    return { valid: false, error: 'Screen Name may only contain letters, numbers, and spaces.' };
  }
  const normalized = normalizeScreenName(trimmed);
  if (normalized.length < 3) {
    return { valid: false, error: 'Screen Name must have at least 3 letters/numbers.' };
  }
  return { valid: true };
}

export function expandAwayVariables(template: string, buddyScreenName: string, now = new Date()): string {
  const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  return template
    .replace(/%n/gi, buddyScreenName)
    .replace(/%t/gi, timeStr)
    .replace(/%d/gi, dateStr);
}
