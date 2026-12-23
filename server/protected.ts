import { normalizeScreenName } from '../shared/types';

// Comma-separated Screen Names that can never be warned (set in docker-compose.yml).
const names = new Set(
  (process.env.PROTECTED_SCREEN_NAMES ?? '').split(',').map(normalizeScreenName).filter(Boolean)
);

export const isProtected = (normalizedName: string): boolean => names.has(normalizedName);
