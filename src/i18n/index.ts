import type { Lang, Localized, LocalizedList } from '../types';
import { en, type UiStrings } from './en';

// Stage 1 is English only. Stage 4 adds a LanguageProvider, es.ts and ar.ts,
// and these helpers keep working unchanged.

export const lang: Lang = 'en';

export function useT(): UiStrings {
  return en;
}

/** Picks the visitor's language from a content field, falling back to English. */
export function pick(field: Localized | undefined, l: Lang = lang): string {
  if (!field) return '';
  return field[l]?.trim() ? (field[l] as string) : field.en;
}

export function pickList(field: LocalizedList | undefined, l: Lang = lang): string[] {
  if (!field) return [];
  const list = field[l];
  return list && list.length ? list : field.en;
}
