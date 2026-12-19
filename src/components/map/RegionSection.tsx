import { useState, type CSSProperties } from 'react';
import type { Category, Service } from '../../types';
import { useI18n } from '../../i18n';
import { progress } from '../../lib/data';
import { ProgressBar } from '../ProgressBar';
import { ServiceCard } from '../card/ServiceCard';
import { MobileTrail } from './MobileTrail';
import { RegionMap } from './RegionMap';
import { EmptyRegionPanel } from './EmptyRegionPanel';

/** One stacked section of the page: header, island map and the card panel. */
export function RegionSection({
  category,
  services,
  suggestion,
}: {
  category: Category;
  services: Service[];
  /** Where to send visitors when this region has nothing published yet. */
  suggestion?: Category;
}) {
  const { t, pick } = useI18n();
  const firstOpen = services.find((s) => s.status === 'published')?.id ?? null;
  const [selectedId, setSelectedId] = useState<string | null>(firstOpen);
  const selected = services.find((s) => s.id === selectedId && s.status === 'published');
  const { published, total } = progress(services);
  const title = pick(category.title);

  return (
    <section
      id={category.id}
      aria-labelledby={`${category.id}-title`}
      className="mx-auto max-w-[1280px] scroll-mt-24 px-5 pt-6 pb-14 sm:px-8"
      style={{ '--region': category.color } as CSSProperties}
    >
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <div
          className="rounded-[10px] px-3 py-2 font-display text-[15px] font-bold"
          style={{
            background: 'color-mix(in srgb, var(--region) 18%, white)',
            color: 'color-mix(in srgb, var(--region) 70%, black)',
          }}
        >
          {String(category.order).padStart(2, '0')}
        </div>
        <div className="min-w-0 flex-[999_1_360px]">
          <h2 id={`${category.id}-title`} className="font-display text-[32px] font-bold">
            {title}
          </h2>
          <p className="mt-1 text-[15px] text-muted">{pick(category.description)}</p>
        </div>
        <ProgressBar
          value={published}
          total={total}
          color="var(--region)"
          label={t.progressLabel(published, total)}
        />
      </div>

      <div className="flex flex-wrap gap-5">
        <div className="hidden min-w-0 flex-[999_1_560px] md:block">
          <RegionMap
            categoryId={category.id}
            regionTitle={title}
            services={services}
            selectedId={selected?.id ?? null}
            onSelect={setSelectedId}
          />
        </div>
        <div className="w-full md:hidden">
          <MobileTrail
            services={services}
            selectedId={selected?.id ?? null}
            onSelect={setSelectedId}
          />
        </div>
        <aside aria-live="polite" className="min-w-0 flex-[1_1_340px] md:max-w-[400px]">
          {selected ? (
            <ServiceCard
              service={selected}
              category={category}
              onClose={() => setSelectedId(null)}
            />
          ) : published === 0 ? (
            <EmptyRegionPanel count={total} suggestion={suggestion} />
          ) : (
            <div className="flex h-full min-h-[200px] flex-col justify-center gap-2.5 rounded-3xl border-2 border-dashed border-[#C9D6E3] p-7 text-muted">
              <p className="font-display text-xl font-bold text-ink">{t.hintTitle}</p>
              <p className="text-[15px] leading-relaxed">{t.hint}</p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
