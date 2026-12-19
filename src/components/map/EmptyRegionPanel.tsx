import { useI18n } from '../../i18n';
import { owner } from '../../config';
import type { Category } from '../../types';
import { MapIcon } from '../icons';

/**
 * Shown beside a region where nothing is published yet. It needs no extra data:
 * the count comes from services.json and the suggestion is any region that has
 * something to open (Storage when nothing is published anywhere).
 */
export function EmptyRegionPanel({
  count,
  suggestion,
}: {
  count: number;
  suggestion: Category | undefined;
}) {
  const { t, pick } = useI18n();
  return (
    <div className="flex h-full flex-col justify-center gap-3.5 rounded-3xl border border-line bg-white p-7">
      <div
        className="flex h-13 w-13 items-center justify-center rounded-2xl"
        style={{
          background: 'color-mix(in srgb, var(--region) 18%, white)',
          color: 'color-mix(in srgb, var(--region) 70%, black)',
        }}
      >
        <MapIcon size={24} />
      </div>
      <h3 className="font-display text-[22px] font-bold">{t.emptyTitle}</h3>
      <p className="text-[15px] leading-relaxed text-muted">{t.emptyBody(count)}</p>
      <a
        href={owner.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-12 items-center justify-center rounded-xl bg-linkedin px-5 py-3 text-center leading-snug font-semibold text-white no-underline hover:bg-[#08539e]"
      >
        {t.follow}
      </a>
      {suggestion && (
        <a
          href={`#${suggestion.id}`}
          className="py-1 text-center text-sm leading-snug font-semibold text-[#0E7C6B] no-underline hover:underline"
        >
          {t.exploreInstead(pick(suggestion.title))}
        </a>
      )}
    </div>
  );
}
