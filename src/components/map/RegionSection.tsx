import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Category, Service } from '../../types';
import { useI18n } from '../../i18n';
import { progress, quizzes } from '../../lib/data';
import { availableQuestions } from '../../lib/quiz';
import { LockIcon } from '../icons';
import { ProgressBar } from '../ProgressBar';
import { ServiceCard } from '../card/ServiceCard';
import { MobileTrail } from './MobileTrail';
import { RegionMap } from './RegionMap';
import { EmptyRegionPanel } from './EmptyRegionPanel';

/** One stacked section of the page: header, island map and the card panel. */
// Lazy: the quiz code is only downloaded when someone opens a quiz.
const QuizDialog = lazy(() => import('../../features/quiz/QuizDialog'));

export function RegionSection({
  category,
  services,
  suggestion,
  initialServiceId,
}: {
  category: Category;
  services: Service[];
  /** Where to send visitors when this region has nothing published yet. */
  suggestion?: Category;
  /** Open this service's card first (when it is published and in this region). */
  initialServiceId?: string;
}) {
  const { t, pick } = useI18n();
  const linked = services.find((s) => s.id === initialServiceId && s.status === 'published');
  const firstOpen = linked?.id ?? services.find((s) => s.status === 'published')?.id ?? null;
  const [selectedId, setSelectedId] = useState<string | null>(firstOpen);
  const selected = services.find((s) => s.id === selectedId && s.status === 'published');
  const { published, total } = progress(services);
  const title = pick(category.title);
  // Which quiz is open: the whole region, one service, or none.
  const [quizScope, setQuizScope] = useState<{ serviceId?: string } | null>(null);
  const quizOpen = quizScope !== null;
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  // After the quiz closes, give keyboard users their place back (the button that
  // opened it). This must run once the dialog is gone: while a modal is open the
  // rest of the page is inert and can't take focus.
  useEffect(() => {
    if (wasOpen.current && !quizOpen) opener.current?.focus();
    wasOpen.current = quizOpen;
  }, [quizOpen]);
  const openQuiz = (serviceId?: string) => {
    opener.current = document.activeElement as HTMLElement | null;
    setQuizScope({ serviceId });
  };
  const questions = useMemo(
    () => availableQuestions(category.id, quizzes, services),
    [category.id, services],
  );
  const quizQuestions = quizScope?.serviceId
    ? questions.filter((q) => q.serviceId === quizScope.serviceId)
    : questions;
  const quizService = services.find((s) => s.id === quizScope?.serviceId);
  const number = String(category.order).padStart(2, '0');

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
          {number}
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
        {questions.length > 0 ? (
          <button
            type="button"
            onClick={() => openQuiz()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-ink px-[18px] text-sm font-semibold text-white hover:bg-[#1c2c45]"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 11l3 3 8-8" />
              <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />
            </svg>
            {t.test}
          </button>
        ) : (
          <button
            type="button"
            aria-disabled="true"
            className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-xl border border-dashed border-[#C9D6E3] bg-[#EEF1F5] px-4 text-sm font-semibold text-[#5A6780]"
          >
            <LockIcon size={15} />
            {t.quizLocked}
          </button>
        )}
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
              quizCount={questions.filter((q) => q.serviceId === selected.id).length}
              onQuiz={() => openQuiz(selected.id)}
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
      {quizOpen && (
        <Suspense fallback={null}>
          <QuizDialog
            regionTitle={title}
            regionNumber={number}
            serviceName={quizService?.name}
            questions={quizQuestions}
            onClose={() => setQuizScope(null)}
          />
        </Suspense>
      )}
    </section>
  );
}
