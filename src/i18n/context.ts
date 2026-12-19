import { createContext } from 'react';
import type { Lang, Localized, LocalizedList } from '../types';
import { en, type UiStrings } from './en';
import { es } from './es';
import { ar } from './ar';
import { localeFor } from './detect';

export const dictionaries: Record<Lang, UiStrings> = { en, es, ar };

/** Picks a content field in `lang`, falling back to English when missing or blank. */
export function pick(field: Localized | undefined, lang: Lang = 'en'): string {
  if (!field) return '';
  const v = field[lang];
  return v && v.trim() ? v : field.en;
}

export function pickList(field: LocalizedList | undefined, lang: Lang = 'en'): string[] {
  if (!field) return [];
  const list = field[lang];
  return list && list.length ? list : field.en;
}

export function makeI18n(lang: Lang) {
  return {
    lang,
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    locale: localeFor(lang),
    t: dictionaries[lang],
    pick: (f: Localized | undefined) => pick(f, lang),
    pickList: (f: LocalizedList | undefined) => pickList(f, lang),
  };
}

export type I18n = ReturnType<typeof makeI18n> & { setLang: (l: Lang) => void };

// Without a provider (e.g. a single component in a test) everything is English.
export const I18nContext = createContext<I18n>({ ...makeI18n('en'), setLang: () => {} });
