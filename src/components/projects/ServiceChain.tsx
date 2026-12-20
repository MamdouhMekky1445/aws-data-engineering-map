import type { Service } from '../../types';
import { useT } from '../../i18n';
import { chipLabel } from '../../lib/data';
import { ArrowIcon } from '../icons';

/**
 * S3 → Glue → Athena → QuickSight, as chips. The arrows flip in Arabic.
 * Spans with list roles (not <ol>), so it is also valid inside a button.
 */
export function ServiceChain({ services }: { services: Service[] }) {
  const t = useT();
  return (
    <span role="list" aria-label={t.flowLabel} className="flex flex-wrap items-center gap-1.5">
      {services.map((s, i) => (
        <span role="listitem" key={s.id} className="flex items-center gap-1.5">
          {i > 0 && (
            <span className="text-[#7F90AA]">
              <ArrowIcon size={14} className="rtl:-scale-x-100" />
            </span>
          )}
          <bdi
            dir="ltr"
            title={s.name}
            className="rounded-lg bg-[#23324A] px-2.5 py-1.5 text-xs font-semibold text-[#DCE4EF]"
          >
            {chipLabel(s)}
          </bdi>
        </span>
      ))}
    </span>
  );
}
