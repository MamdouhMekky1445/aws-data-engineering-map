// Talks to the GitHub REST API: read a file, then commit a new version of it.
// The token is sent to api.github.com only (API is a constant, never built from input).

import { readJSON, writeJSON } from '../../lib/safeStorage';

export const REPO = { owner: 'MamdouhMekky1445', name: 'aws-data-engineering-map', branch: 'main' };
const API = 'https://api.github.com';
const TOKEN_KEY = 'awsmap:githubToken';

export const repoUrl = `https://github.com/${REPO.owner}/${REPO.name}`;
export const actionsUrl = `${repoUrl}/actions`;

// ---- The token lives only in this browser (the "hotel key card"). ----
export const loadToken = (): string | null => readJSON<string | null>(TOKEN_KEY, null);
export const saveToken = (token: string) => writeJSON(TOKEN_KEY, token.trim());
export function forgetToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage blocked: nothing was saved anyway */
  }
}

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function gh<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    let detail = '';
    try {
      detail = ((await res.json()) as { message?: string }).message ?? '';
    } catch {
      /* no JSON body */
    }
    throw new GitHubError(explain(res.status, detail), res.status);
  }
  return (await res.json()) as T;
}

function explain(status: number, detail: string): string {
  if (status === 401) return 'GitHub did not accept the token. It may be wrong or expired.';
  if (status === 403)
    return 'The token is not allowed to do this. Check it has Contents: Read and write on this repository.';
  if (status === 404)
    return 'Repository or file not found. Check the token has access to this repository.';
  if (status === 409 || status === 422) return 'The file changed on GitHub while you were editing.';
  return `GitHub error ${status}${detail ? `: ${detail}` : ''}`;
}

// ---- UTF-8 safe Base64 (so Arabic and Spanish text arrive intact). ----
export function toBase64(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text));
}
export function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function fromBase64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** The exact text the admin writes, also enforced for hand edits by a test. */
export const formatJson = (data: unknown) => JSON.stringify(data, null, 2) + '\n';

export interface RepoCheck {
  fullName: string;
  canWrite: boolean;
}

/** "Test & save": is the token valid, and can it see and write this repository? */
export async function checkRepo(token: string): Promise<RepoCheck> {
  const r = await gh<{ full_name: string; permissions?: { push?: boolean } }>(
    token,
    `/repos/${REPO.owner}/${REPO.name}`,
  );
  return { fullName: r.full_name, canWrite: !!r.permissions?.push };
}

export interface FileVersion<T> {
  data: T;
  /** The version stamp GitHub needs to accept the next save. */
  sha: string;
}

export async function readJsonFile<T>(token: string, path: string): Promise<FileVersion<T>> {
  const r = await gh<{ content: string; sha: string }>(
    token,
    `/repos/${REPO.owner}/${REPO.name}/contents/${path}?ref=${REPO.branch}`,
  );
  return { data: JSON.parse(fromBase64(r.content)) as T, sha: r.sha };
}

export interface CommitResult {
  sha: string;
  commitUrl: string;
}

async function putFile(
  token: string,
  path: string,
  contentBase64: string,
  message: string,
  sha?: string,
): Promise<CommitResult> {
  const r = await gh<{ content: { sha: string }; commit: { html_url: string } }>(
    token,
    `/repos/${REPO.owner}/${REPO.name}/contents/${path}`,
    {
      method: 'PUT',
      body: JSON.stringify({ message, content: contentBase64, branch: REPO.branch, sha }),
    },
  );
  return { sha: r.content.sha, commitUrl: r.commit.html_url };
}

const isConflict = (e: unknown) =>
  e instanceof GitHubError && (e.status === 409 || e.status === 422);

/**
 * Saves a JSON file. `change` receives the file as it is on GitHub and returns the new
 * version, so after a conflict we can fetch the latest file and apply the same change on
 * top. We retry once; if it still conflicts we stop instead of overwriting anything.
 * `check` runs before every send and throws to block an invalid file.
 */
export async function saveJsonFile<T>(
  token: string,
  path: string,
  start: FileVersion<T>,
  change: (latest: T) => T,
  message: string,
  check: (next: T) => void = () => {},
): Promise<FileVersion<T> & { commitUrl: string }> {
  let base = start;
  for (let attempt = 0; ; attempt++) {
    const next = change(base.data);
    check(next);
    try {
      const r = await putFile(token, path, toBase64(formatJson(next)), message, base.sha);
      return { data: next, sha: r.sha, commitUrl: r.commitUrl };
    } catch (e) {
      if (!isConflict(e) || attempt > 0) throw e;
      base = await readJsonFile<T>(token, path); // someone saved meanwhile: start from theirs
    }
  }
}

/** Uploads a binary file (an architecture diagram), replacing it if it already exists. */
export async function saveBinaryFile(
  token: string,
  path: string,
  bytes: Uint8Array,
  message: string,
): Promise<CommitResult> {
  let sha: string | undefined;
  try {
    sha = (
      await gh<{ sha: string }>(
        token,
        `/repos/${REPO.owner}/${REPO.name}/contents/${path}?ref=${REPO.branch}`,
      )
    ).sha;
  } catch (e) {
    if (!(e instanceof GitHubError && e.status === 404)) throw e;
  }
  return putFile(token, path, bytesToBase64(bytes), message, sha);
}
