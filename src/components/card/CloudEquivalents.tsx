import type { Equivalent, Service } from '../../types';
import { useT } from '../../i18n';

const clouds = [
  {
    key: 'azure',
    label: 'Microsoft Azure',
    mark: <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0078D4]" />,
  },
  {
    key: 'gcp',
    label: 'Google Cloud',
    mark: <span className="h-2.5 w-2.5 rounded-full bg-[#34A853]" />,
  },
] as const;

/**
 * "Similar in other clouds". Each side is a chip: a link to the official docs when
 * we have a URL, plain text when we don't, and "—" when there is no close equivalent.
 */
export function CloudEquivalents({ equivalents }: { equivalents: Service['equivalents'] }) {
  const t = useT();
  return (
    <section>
      <h4 className="mb-2 text-xs font-bold tracking-[.06em] text-[color-mix(in_srgb,var(--region)_70%,black)] uppercase">
        {t.similar}
      </h4>
      <ul className="grid grid-cols-2 gap-2">
        {clouds.map(({ key, label, mark }) => {
          const eq: Equivalent | undefined = equivalents?.[key];
          const body = (
            <>
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <span aria-hidden="true" className="flex">
                  {mark}
                </span>
                {label}
              </span>
              <span className="mt-1 flex items-center gap-1 text-sm font-semibold">
                {eq ? eq.name : <span aria-label={t.noEquivalent}>—</span>}
                {eq?.url && (
                  <span aria-hidden="true" className="text-muted">
                    ↗
                  </span>
                )}
              </span>
            </>
          );
          return (
            <li key={key}>
              {eq?.url ? (
                <a
                  href={eq.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.openDocs(eq.name, label)}
                  className="block h-full rounded-xl border border-line px-3 py-2.5 text-ink no-underline transition-colors hover:border-[var(--region)] hover:bg-[color-mix(in_srgb,var(--region)_6%,white)]"
                >
                  {body}
                </a>
              ) : (
                <div className="h-full rounded-xl border border-line px-3 py-2.5">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
