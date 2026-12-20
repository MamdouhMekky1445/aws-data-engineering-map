import { useEffect, type CSSProperties } from 'react';
import type { Project } from '../types';
import { useI18n } from '../i18n';
import { categories, projectServices } from '../lib/data';
import { formatDate } from '../lib/date';
import { BASE, homeHref, serviceHref } from '../lib/router';
import { Link } from '../components/Link';
import { ArrowIcon, LockIcon } from '../components/icons';
import { Footer } from '../components/layout/Footer';
import { PageHeader } from '../components/layout/PageHeader';
import { FeedbackBox } from '../components/card/FeedbackBox';
import { kindStyle } from '../components/projects/kinds';

const colorOf = new Map(categories.map((c) => [c.id, c]));

/**
 * One template for every published project (the LEGO mould): header, architecture,
 * numbered steps, result and the feedback box. The data decides what fills it.
 */
export function ProjectPage({ project }: { project: Project }) {
  const { t, pick, locale } = useI18n();
  const title = pick(project.title);
  const kind = kindStyle[project.kind];
  const chain = projectServices(project);

  // The tab title follows the page (the pre-printed HTML already has it for LinkedIn).
  useEffect(() => {
    const before = document.title;
    document.title = `${title} · ${t.site}`;
    return () => {
      document.title = before;
    };
  }, [title, t.site]);

  return (
    <>
      <PageHeader />
      <main>
        <article
          className="mx-auto flex max-w-[1100px] flex-col gap-9 px-4 pt-10 pb-16 sm:px-8 sm:pt-12"
          style={{ '--region': kind.accent } as CSSProperties}
        >
          <div className="flex flex-col gap-3.5">
            <nav aria-label={t.breadcrumb} className="text-[13px] text-muted">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <Link href={homeHref()} className="text-[#0E7C6B] no-underline hover:underline">
                    {t.mapCrumb}
                  </Link>
                </li>
                <li aria-hidden="true">›</li>
                <li>
                  <Link
                    href={homeHref('#projects')}
                    className="text-[#0E7C6B] no-underline hover:underline"
                  >
                    {t.projectsNav}
                  </Link>
                </li>
                <li aria-hidden="true">›</li>
                <li aria-current="page">{title}</li>
              </ol>
            </nav>
            <span
              className="self-start rounded-lg px-2.5 py-1.5 text-xs font-bold tracking-[.06em] uppercase"
              style={{ background: kind.tagBg, color: kind.tagFg }}
            >
              {t.kinds[project.kind]}
            </span>
            <h1 className="font-display text-[34px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-5xl">
              {title}
            </h1>
            {project.summary && (
              <p className="max-w-[760px] text-lg leading-relaxed text-muted sm:text-[19px]">
                {pick(project.summary)}
              </p>
            )}
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              {project.publishDate && (
                <span className="me-2 text-sm text-muted">
                  {t.publishedOn(formatDate(project.publishDate, locale))}
                </span>
              )}
              {project.linkedinUrl && (
                <a
                  href={project.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-xl bg-linkedin px-[18px] text-sm font-semibold text-white no-underline hover:bg-[#08559f]"
                >
                  {t.readPost}
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-xl bg-ink px-[18px] text-sm font-semibold text-white no-underline hover:bg-[#1c2c45]"
                >
                  {t.viewCode}
                </a>
              )}
            </div>
          </div>

          <section
            aria-labelledby="arch-title"
            className="flex flex-col gap-[18px] rounded-3xl border border-line bg-white p-5 sm:p-7"
          >
            <h2 id="arch-title" className="font-display text-[22px] font-bold">
              {t.architecture}
            </h2>
            {project.diagram ? (
              <img
                src={`${BASE}${project.diagram}`}
                alt={t.diagramAlt(title)}
                className="w-full rounded-[18px] border border-line"
              />
            ) : (
              // No image uploaded yet: draw the service chain as boxes instead.
              <div
                role="img"
                aria-label={t.diagramAlt(chain.map((s) => s.name).join(', '))}
                className="sea flex flex-col items-center justify-center gap-3 rounded-[18px] px-4 py-9 sm:flex-row sm:flex-wrap sm:gap-3.5"
              >
                {chain.map((s, i) => {
                  const cat = colorOf.get(s.category);
                  return (
                    <div
                      key={s.id}
                      className="flex flex-col items-center gap-3 sm:flex-row sm:gap-3.5"
                    >
                      {i > 0 && (
                        <span className="text-[#7A8699]">
                          <ArrowIcon
                            size={24}
                            className="rotate-90 sm:rotate-0 sm:rtl:-scale-x-100"
                          />
                        </span>
                      )}
                      <div
                        className="flex w-[150px] flex-col gap-1.5 rounded-2xl border-2 bg-white px-3 py-4 text-center shadow-[0_6px_16px_rgba(15,27,45,.06)]"
                        style={{ borderColor: cat?.color }}
                      >
                        <span
                          className="text-[11px] font-bold tracking-[.06em] uppercase"
                          style={{ color: `color-mix(in srgb, ${cat?.color} 75%, black)` }}
                        >
                          {cat ? pick(cat.shortTitle ?? cat.title) : ''}
                        </span>
                        <bdi dir="ltr" className="font-display text-base font-bold">
                          {s.name}
                        </bdi>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div>
              <p className="mb-2 text-[13px] font-bold text-ink-2">{t.servicesUsed}</p>
              <ul className="flex flex-wrap gap-2">
                {chain.map((s) => {
                  const dot = (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: colorOf.get(s.category)?.color }}
                    />
                  );
                  return (
                    <li key={s.id}>
                      {s.status === 'published' ? (
                        <Link
                          href={serviceHref(s.id, s.category)}
                          className="flex min-h-10 items-center gap-2 rounded-[10px] border border-[#D3E6F3] bg-[#F2F8FC] px-3.5 text-sm font-semibold text-ink no-underline hover:border-[var(--region)]"
                        >
                          {dot}
                          <bdi dir="ltr">{s.name}</bdi>
                        </Link>
                      ) : (
                        <span
                          aria-label={t.serviceSoon(s.name)}
                          className="flex min-h-10 items-center gap-2 rounded-[10px] border border-dashed border-[#C9D6E3] bg-[#EEF1F5] px-3.5 text-sm font-semibold text-[#5A6780]"
                        >
                          <LockIcon size={13} />
                          <bdi dir="ltr">{s.name}</bdi>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {project.steps && project.steps.length > 0 && (
            <section aria-labelledby="steps-title" className="flex flex-col gap-3.5">
              <h2 id="steps-title" className="font-display text-[26px] font-bold">
                {t.howItWorks}
              </h2>
              <ol className="flex flex-col gap-3.5">
                {project.steps.map((step, i) => (
                  <li
                    key={i}
                    className="flex gap-[18px] rounded-[18px] border border-line bg-white px-5 py-5 sm:px-[22px]"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink font-display text-lg font-bold text-[#5EE0C8]"
                    >
                      {i + 1}
                    </span>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-display text-[19px] font-bold">{pick(step.title)}</h3>
                      <p className="leading-relaxed text-ink-2">{pick(step.body)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {project.result && (
            <section
              aria-labelledby="result-title"
              className="flex items-start gap-4 rounded-[20px] bg-[#FFF6E5] px-6 py-6"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#8A5300"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0"
              >
                <path d="M9 18h6M10 22h4" />
                <path d="M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z" />
              </svg>
              <div>
                <h2
                  id="result-title"
                  className="mb-1.5 text-sm font-bold tracking-[.06em] text-[#8A5300] uppercase"
                >
                  {t.resultTitle}
                </h2>
                <p className="text-[17px] leading-normal">{pick(project.result)}</p>
              </div>
            </section>
          )}

          <section className="rounded-[20px] border border-line bg-white p-5 sm:px-6 [&>form]:border-0 [&>form]:pt-0">
            <FeedbackBox targetId={`project:${project.id}`} />
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
