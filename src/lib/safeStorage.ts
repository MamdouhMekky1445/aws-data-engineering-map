// localStorage can throw (Safari private mode, storage full, blocked cookies).
// These helpers never throw: the site simply forgets instead of crashing.

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore: remembering is a nice-to-have */
  }
}
