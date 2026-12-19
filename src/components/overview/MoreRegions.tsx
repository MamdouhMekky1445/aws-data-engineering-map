import type { Category, Service } from '../../types';
import { useI18n } from '../../i18n';
import { progress, servicesIn } from '../../lib/data';

/** Overview cards: a table of contents that scrolls to each region's full map. */
export function MoreRegions({
  categories,
  services,
}: {
  categories: Category[];
  services: Service[];
}) {
  const { t, pick } = useI18n();
  return (
    <section
      id="more"
      aria-labelledby="more-title"
      className="mx-auto max-w-[1280px] scroll-mt-24 px-5 pt-2 pb-16 sm:px-8"
    >
      <h2 id="more-title" className="mb-4 font-display text-2xl font-bold">
        {t.more}
      </h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3.5">
        {categories.map((c) => {
          const { published, total } = progress(servicesIn(c.id, services));
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                aria-label={`${t.jumpTo(pick(c.title))}, ${t.progressLabel(published, total)}`}
                className="flex h-full flex-col gap-2.5 rounded-[18px] border border-line bg-white p-[18px] text-ink no-underline transition-shadow hover:shadow-[0_8px_24px_rgba(15,27,45,.08)]"
              >
                <span className="flex items-center justify-between">
                  <span className="font-display text-[13px] font-bold text-muted">
                    {String(c.order).padStart(2, '0')}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ background: c.color }}
                  />
                </span>
                <span className="font-display text-[17px] font-bold">{pick(c.title)}</span>
                <span className="text-[13px] text-muted">
                  <bdi dir="ltr">{t.regionCount(published, total)}</bdi>
                  {published === 0 && ` · ${t.soon}`}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
