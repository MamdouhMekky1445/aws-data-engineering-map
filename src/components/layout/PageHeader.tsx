import { useT } from '../../i18n';
import { homeHref } from '../../lib/router';
import { Link } from '../Link';
import { MapIcon } from '../icons';
import { LanguageSwitch } from './LanguageSwitch';

/** Slim header for pages other than the map: logo, "← Back to the map", language switch. */
export function PageHeader() {
  const t = useT();
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-8">
        <Link href={homeHref()} className="flex min-w-0 items-center gap-2.5 text-ink no-underline">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-ink text-[#5EE0C8]">
            <MapIcon size={20} />
          </span>
          <span className="truncate font-display text-base font-bold sm:text-[17px]">
            <span className="sm:hidden">{t.siteShort}</span>
            <span className="hidden sm:inline">{t.site}</span>
          </span>
        </Link>
        <Link
          href={homeHref()}
          className="ms-auto text-sm font-semibold whitespace-nowrap text-[#0E7C6B] no-underline hover:text-[#0A5C50]"
        >
          {t.backToMap}
        </Link>
        <LanguageSwitch />
      </div>
    </header>
  );
}
