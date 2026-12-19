import type { Lang } from '../../types';
import { useI18n } from '../../i18n';

// Each label is written in its own language, so it is recognisable whatever language is active.
const options: { lang: Lang; label: string }[] = [
  { lang: 'en', label: 'EN' },
  { lang: 'es', label: 'ES' },
  { lang: 'ar', label: 'عربي' },
];

export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.language} className="flex rounded-[10px] bg-chip p-[3px]">
      {options.map((o) => (
        <button
          key={o.lang}
          type="button"
          lang={o.lang}
          aria-pressed={lang === o.lang}
          onClick={() => setLang(o.lang)}
          className={`min-h-9 cursor-pointer rounded-lg px-3 text-[13px] font-semibold text-ink ${
            lang === o.lang ? 'bg-white shadow-[0_1px_3px_rgba(15,27,45,.12)]' : 'hover:bg-white/60'
          } ${o.lang === 'ar' ? "font-['IBM_Plex_Sans_Arabic',sans-serif]" : ''}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
