import { useEffect, useId, useRef, useState } from 'react';
import type { Category } from '../../types';
import { useI18n } from '../../i18n';
import { progress, servicesIn } from '../../lib/data';
import { CloseIcon, MapIcon, MenuIcon } from '../icons';
import { ProgressBar } from '../ProgressBar';
import { LanguageSwitch } from './LanguageSwitch';

// Wide screens: the first few regions by name, then "More" (as in the mockup).
// Phones: one slim row that stays on screen, with a hamburger menu listing every region.
const MENU_REGIONS = 4;

export function TopBar({
  categories,
  published,
  total,
}: {
  categories: Category[];
  published: number;
  total: number;
}) {
  const { t, pick } = useI18n();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const links = [
    ...categories
      .slice(0, MENU_REGIONS)
      .map((c) => ({ href: `#${c.id}`, label: pick(c.shortTitle ?? c.title) })),
    { href: '#more', label: t.moreNav },
    { href: '#projects', label: t.projectsNav },
  ];

  // While the menu is open: Escape closes it, and focus goes into it (and back to the button after).
  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] items-center gap-x-5 gap-y-3 px-4 py-2.5 sm:px-8 md:flex-wrap md:py-3.5">
        <a
          href="#top"
          className="flex min-w-0 flex-1 items-center gap-3 text-ink no-underline md:flex-none"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-[#5EE0C8] md:h-10 md:w-10">
            <MapIcon size={20} />
          </span>
          <span className="truncate font-display text-base font-bold md:text-lg">
            <span className="sm:hidden">{t.siteShort}</span>
            <span className="hidden sm:inline">{t.site}</span>
          </span>
        </a>

        {/* Wide screens */}
        <nav
          aria-label={t.categoriesNav}
          className="hidden flex-[1_1_400px] flex-wrap gap-1.5 md:flex"
        >
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-full bg-chip px-3 py-1.5 text-[13px] font-medium text-ink-2 no-underline hover:bg-line"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <ProgressBar
            value={published}
            total={total}
            color="var(--color-amber)"
            width="w-[90px]"
            label={t.progressLabel(published, total)}
          />
          <span className="text-[13px] text-muted">{t.unlocked}</span>
        </div>
        <div className="hidden md:block">
          <LanguageSwitch />
        </div>

        {/* Phones */}
        <span className="shrink-0 rounded-full bg-[#FFF4DB] px-2.5 py-1 text-xs font-bold text-[#8A5300] md:hidden">
          <bdi dir="ltr">
            {published} / {total}
          </bdi>
          <span className="sr-only"> {t.unlocked}</span>
        </span>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? t.closeMenu : t.openMenu}
          onClick={() => setOpen(!open)}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-white text-ink md:hidden"
        >
          {open ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
        </button>
      </div>

      {open && (
        <div
          id={menuId}
          ref={panelRef}
          className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-line bg-white px-4 pt-4 pb-6 shadow-[0_16px_32px_rgba(15,27,45,.12)] md:hidden"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <LanguageSwitch />
            <ProgressBar
              value={published}
              total={total}
              color="var(--color-amber)"
              width="w-[80px]"
              label={t.progressLabel(published, total)}
            />
          </div>
          <nav aria-label={t.allRegions}>
            <p className="mb-2 text-xs font-bold tracking-[.06em] text-muted uppercase">
              {t.allRegions}
            </p>
            <ul className="flex flex-col gap-1">
              {categories.map((c) => {
                const p = progress(servicesIn(c.id));
                return (
                  <li key={c.id}>
                    <a
                      href={`#${c.id}`}
                      onClick={() => setOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-ink no-underline hover:bg-chip"
                    >
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ background: c.color }}
                      />
                      <span className="w-6 font-display text-xs font-bold text-muted">
                        {String(c.order).padStart(2, '0')}
                      </span>
                      <span className="flex-1 font-semibold">{pick(c.title)}</span>
                      <span className="text-sm text-muted">
                        <bdi dir="ltr">
                          {p.published} / {p.total}
                        </bdi>
                      </span>
                    </a>
                  </li>
                );
              })}
              <li className="mt-1 border-t border-line pt-1">
                <a
                  href="#projects"
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-ink no-underline hover:bg-chip"
                >
                  <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-[4px] bg-ink" />
                  <span className="w-6" />
                  <span className="flex-1 font-semibold">{t.projectsNav}</span>
                </a>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
