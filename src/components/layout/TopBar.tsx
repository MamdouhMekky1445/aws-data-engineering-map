import type { Category } from '../../types';
import { pick, useT } from '../../i18n';
import { MapIcon } from '../icons';
import { ProgressBar } from '../ProgressBar';

export function TopBar({
  categories,
  published,
  total,
}: {
  categories: Category[];
  published: number;
  total: number;
}) {
  const t = useT();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-5 px-5 py-3.5 sm:px-8">
        <a href="#top" className="flex items-center gap-3 text-ink no-underline">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-[#5EE0C8]">
            <MapIcon size={22} />
          </span>
          <span className="font-display text-lg font-bold">{t.site}</span>
        </a>
        <nav aria-label={t.categoriesNav} className="flex flex-[1_1_400px] flex-wrap gap-1.5">
          {categories.map((c) => (
            <a
              key={c.id}
              href={`#${c.id}`}
              className="rounded-full bg-chip px-3 py-1.5 text-[13px] font-medium text-ink-2 no-underline hover:bg-line"
            >
              {pick(c.title)}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ProgressBar
            value={published}
            total={total}
            color="var(--color-amber)"
            width="w-[90px]"
            label={t.progressLabel(published, total)}
          />
          <span className="text-[13px] text-muted">{t.unlocked}</span>
        </div>
      </div>
    </header>
  );
}
