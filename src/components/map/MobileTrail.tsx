import type { Service } from '../../types';
import { useT } from '../../i18n';
import { trailOrder } from '../../lib/trail';
import { LockIcon, ServiceIcon } from '../icons';

/** On phones the island becomes a vertical path: one row per location, in trail order. */
export function MobileTrail({
  services,
  selectedId,
  onSelect,
}: {
  services: Service[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const t = useT();
  return (
    <ol className="flex flex-col gap-2">
      {trailOrder(services).map((s) => {
        const locked = s.status === 'locked';
        return (
          <li key={s.id} className="relative">
            <button
              type="button"
              aria-disabled={locked || undefined}
              aria-pressed={!locked ? selectedId === s.id : undefined}
              onClick={() => !locked && onSelect(s.id)}
              className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border bg-white px-3 text-start ${
                selectedId === s.id ? 'border-[var(--region)]' : 'border-line'
              } ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={
                  locked
                    ? { background: '#E3E8EE', color: '#6B778A' }
                    : {
                        background: 'color-mix(in srgb, var(--region) 18%, white)',
                        color: 'var(--region)',
                      }
                }
              >
                {locked ? <LockIcon size={16} /> : <ServiceIcon icon={s.icon} size={18} />}
              </span>
              <span className={`flex-1 font-semibold ${locked ? 'text-muted' : ''}`}>{s.name}</span>
              <span
                className={`text-sm ${locked ? 'text-muted' : 'font-semibold text-[color-mix(in_srgb,var(--region)_70%,black)]'}`}
              >
                {locked ? (
                  t.soon
                ) : (
                  <>
                    {t.openCard}{' '}
                    <span aria-hidden="true" className="inline-block rtl:rotate-180">
                      ›
                    </span>
                  </>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
