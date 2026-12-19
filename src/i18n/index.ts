import { useContext } from 'react';
import { I18nContext } from './context';

export { pick, pickList, dictionaries } from './context';
export { LANGS, detectLang, localeFor } from './detect';

/** Everything a component needs: t (UI words), pick (content fields), lang, dir, setLang. */
export function useI18n() {
  return useContext(I18nContext);
}

/** Shortcut for components that only need UI words. */
export function useT() {
  return useContext(I18nContext).t;
}
