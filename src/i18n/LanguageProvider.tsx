import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang } from '../types';
import { readJSON, writeJSON } from '../lib/safeStorage';
import { detectLang, STORAGE_KEY } from './detect';
import { I18nContext, makeI18n } from './context';

/** The page's "master switch": every component below it hears the language change. */
export function LanguageProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(
    () =>
      initial ??
      detectLang({
        search: window.location.search,
        stored: readJSON<string | null>(STORAGE_KEY, null),
        browser: navigator.languages ?? [navigator.language],
      }),
  );

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    writeJSON(STORAGE_KEY, next);
    // Keep the address bar in sync so a copied link opens in the same language.
    const url = new URL(window.location.href);
    if (next === 'en') url.searchParams.delete('lang');
    else url.searchParams.set('lang', next);
    window.history.replaceState(null, '', url);
  }, []);

  // <html lang> helps screen readers and search engines; dir="rtl" mirrors the page.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value = useMemo(() => ({ ...makeI18n(lang), setLang }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
