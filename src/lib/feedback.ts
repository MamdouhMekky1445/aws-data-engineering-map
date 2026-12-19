import type { Lang } from '../types';
import { readJSON, writeJSON } from './safeStorage';

export const COMMENT_MAX = 500;
const VOTED_KEY = 'awsmap:feedbackSent';

export interface FeedbackInput {
  /** The service (or, later, project) the feedback is about. */
  targetId: string;
  vote: 'yes' | 'no' | null;
  love: boolean;
  comment: string;
  lang: Lang;
  /** Honeypot: a hidden field people never see. Robots fill it in. */
  website: string;
}

/** True when there is something worth sending: a vote, a love or a comment. */
export function hasContent(f: Pick<FeedbackInput, 'vote' | 'love' | 'comment'>): boolean {
  return f.vote !== null || f.love || f.comment.trim().length > 0;
}

/** Cleans the input before it leaves the browser. The server checks the same limits again. */
export function normalize(f: FeedbackInput): FeedbackInput {
  return { ...f, comment: f.comment.trim().slice(0, COMMENT_MAX) };
}

/**
 * Sends feedback. Stage 3: nothing leaves the browser yet; Stage 8 replaces the
 * marked line with an insert into the private Supabase table.
 * Returns 'ignored' for robots so they get no hint that they were caught.
 */
export async function submitFeedback(input: FeedbackInput): Promise<'sent' | 'ignored'> {
  if (input.website.trim() !== '') return 'ignored';
  if (!hasContent(input)) throw new Error('empty feedback');
  normalize(input); // Stage 8: await supabase.from('feedback').insert(toRow(normalize(input)))
  return 'sent';
}

export function alreadySent(targetId: string): boolean {
  return readJSON<string[]>(VOTED_KEY, []).includes(targetId);
}

export function rememberSent(targetId: string): void {
  const list = readJSON<string[]>(VOTED_KEY, []);
  if (!list.includes(targetId)) writeJSON(VOTED_KEY, [...list, targetId]);
}
