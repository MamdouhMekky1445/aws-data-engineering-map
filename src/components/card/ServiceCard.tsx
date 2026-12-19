import type { Category, Service } from '../../types';
import { useI18n } from '../../i18n';
import { CloseIcon, LockIcon, ServiceIcon } from '../icons';
import { CloudEquivalents } from './CloudEquivalents';
import { FeedbackBox } from './FeedbackBox';

function formatDate(iso: string, locale: string): string {
  // Parse as a calendar date (no time zone shift), then format for the visitor's language.
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
}

const label =
  'mb-1.5 text-xs font-bold uppercase tracking-[.06em] text-[color-mix(in_srgb,var(--region)_70%,black)]';

/**
 * The preview card for a published service. Stage 4 switches the language.
 */
export function ServiceCard({
  service,
  category,
  onClose,
  quizCount = 0,
  onQuiz,
}: {
  service: Service;
  category: Category;
  onClose: () => void;
  /** Live questions about this service; 0 shows a greyed-out button. */
  quizCount?: number;
  onQuiz?: () => void;
}) {
  const { t, pick, pickList, locale } = useI18n();
  const uses = pickList(service.useCases);
  return (
    <article
      aria-labelledby={`card-${service.id}`}
      className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-6 shadow-[0_12px_32px_rgba(15,27,45,.08)]"
    >
      <div className="flex items-center gap-3.5">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-[14px]"
          style={{
            background: 'color-mix(in srgb, var(--region) 18%, white)',
            color: 'color-mix(in srgb, var(--region) 70%, black)',
          }}
        >
          <ServiceIcon icon={service.icon} size={24} />
        </div>
        <div className="flex-1">
          <h3 id={`card-${service.id}`} className="font-display text-[22px] font-bold">
            {service.name}
          </h3>
          <p className="text-[13px] text-muted">
            {pick(category.title)}
            {service.publishDate && (
              <>
                {' '}
                · {t.published} {formatDate(service.publishDate, locale)}
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-line text-muted hover:bg-chip"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      {service.summary && (
        <section>
          <h4 className={label}>{t.what}</h4>
          <p className="text-[15px] leading-relaxed">{pick(service.summary)}</p>
        </section>
      )}

      {uses.length > 0 && (
        <section>
          <h4 className={label}>{t.when}</h4>
          <ul className="flex flex-col gap-1.5">
            {uses.map((u) => (
              <li key={u} className="flex gap-2.5 text-sm leading-normal">
                <span aria-hidden="true" className="font-bold" style={{ color: 'var(--region)' }}>
                  ✓
                </span>
                <span>{u}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {service.fact && (
        <section className="rounded-[14px] bg-[#F2F8FC] p-3.5">
          <h4 className="mb-1 text-xs font-bold text-ink-2">{t.fact}</h4>
          <p className="text-sm leading-normal">{pick(service.fact)}</p>
        </section>
      )}

      {service.examTip && (
        <section className="rounded-[14px] bg-[#FFF6E5] p-3.5">
          <h4 className="mb-1 text-xs font-bold text-[#8A5300]">{t.tip}</h4>
          <p className="text-sm leading-normal">{pick(service.examTip)}</p>
        </section>
      )}

      <CloudEquivalents equivalents={service.equivalents} />

      {/* Secondary actions side by side, then the one primary action right before feedback. */}
      {(service.docsUrl || onQuiz) && (
        <div className="grid grid-cols-2 gap-2">
          {service.docsUrl && (
            <a
              href={service.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.awsDocsLabel(service.name)}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-2 text-center text-sm font-semibold text-ink no-underline hover:border-[var(--region)] hover:bg-[color-mix(in_srgb,var(--region)_6%,white)]"
            >
              {t.awsDocsShort}
              <span aria-hidden="true" className="text-muted">
                ↗
              </span>
            </a>
          )}
          {onQuiz &&
            (quizCount > 0 ? (
              <button
                type="button"
                onClick={onQuiz}
                aria-label={`${t.quizService(service.name)}, ${t.questionCount(quizCount)}`}
                className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--region)_45%,white)] bg-[color-mix(in_srgb,var(--region)_14%,white)] px-3 py-2 text-center text-sm font-semibold text-ink hover:border-[var(--region)] hover:bg-[color-mix(in_srgb,var(--region)_22%,white)]"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  style={{ color: 'var(--region)' }}
                >
                  <path d="M9 11l3 3 8-8" />
                  <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />
                </svg>
                {t.quizMeShort(quizCount)}
              </button>
            ) : (
              <button
                type="button"
                aria-disabled="true"
                aria-label={t.quizServiceSoon}
                className="flex min-h-11 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#C9D6E3] bg-[#EEF1F5] px-3 py-2 text-center text-sm font-semibold text-[#5A6780]"
              >
                <LockIcon size={14} />
                {t.quizSoonShort}
              </button>
            ))}
        </div>
      )}

      {service.linkedinUrl && (
        <a
          href={service.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center rounded-xl bg-linkedin px-5 py-3 text-center leading-snug font-semibold text-white no-underline hover:bg-[#08539e]"
        >
          {t.read}
        </a>
      )}

      {/* key: a fresh box (empty whiteboard) for each service */}
      <FeedbackBox key={service.id} targetId={service.id} />
    </article>
  );
}
