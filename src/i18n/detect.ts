import type { Lang } from '../types';

export const LANGS: Lang[] = ['en', 'es', 'ar'];
export const STORAGE_KEY = 'awsmap:lang';

export function isLang(x: unknown): x is Lang {
  return typeof x === 'string' && (LANGS as string[]).includes(x);
}

/**
 * Chooses the starting language, in this order:
 * 1. the address bar (?lang=ar), so shared links open in the right language
 * 2. what this visitor picked last time
 * 3. the browser's own language, if it is one of ours
 * 4. English
 */
export function detectLang(opts: {
  search: string;
  stored: string | null;
  browser: readonly string[];
}): Lang {
  const fromUrl = new URLSearchParams(opts.search).get('lang');
  if (isLang(fromUrl)) return fromUrl;
  if (isLang(opts.stored)) return opts.stored;
  for (const tag of opts.browser) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLang(base)) return base;
  }
  return 'en';
}

/** Locale for dates and numbers. Arabic keeps Western digits (2 / 86): "nu-latn". */
export function localeFor(lang: Lang): string {
  return lang === 'ar' ? 'ar-u-nu-latn' : lang;
}
