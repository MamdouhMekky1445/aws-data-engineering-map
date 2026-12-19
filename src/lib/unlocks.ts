import { readJSON, writeJSON } from './safeStorage';

const KEY = 'awsmap:seenUnlocks';

/** Ids of published services this browser hasn't seen yet. Pure, so it is easy to test. */
export function newUnlocks(publishedIds: string[], seen: string[]): string[] {
  const seenSet = new Set(seen);
  return publishedIds.filter((id) => !seenSet.has(id));
}

export function getSeenUnlocks(): string[] {
  return readJSON<string[]>(KEY, []);
}

export function markUnlocksSeen(ids: string[]): void {
  writeJSON(KEY, Array.from(new Set([...getSeenUnlocks(), ...ids])));
}
