// Heavily warned users must wait between messages: nothing below 50%,
// then 2 seconds at 50% rising evenly to 10 seconds at 100%.
function waitForLevel(level: number): number {
  return level < 50 ? 0 : 2000 + (level - 50) * 160;
}

const lastSent = new Map<string, number>(); // normalizedName -> timestamp

/** Returns an error to show the sender, or null after recording the send. */
export function throttleWarned(normalizedName: string, level: number): string | null {
  const now = Date.now();
  const remaining = (lastSent.get(normalizedName) ?? 0) + waitForLevel(level) - now;
  if (remaining > 0) {
    return `Your Warning Level is ${level}%. Wait ${Math.ceil(remaining / 1000)}s before sending again.`;
  }
  lastSent.set(normalizedName, now);
  return null;
}
