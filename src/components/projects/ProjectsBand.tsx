import { useEffect, useRef, useState } from 'react';
import type { Project } from '../../types';
import { useI18n } from '../../i18n';
import { owner } from '../../config';
import { projectServices } from '../../lib/data';
import { projectHref } from '../../lib/router';
import { Link } from '../Link';
import { LockIcon } from '../icons';
import { kindStyle } from './kinds';
import { LockedProjectDialog } from './LockedProjectDialog';
import { ServiceChain } from './ServiceChain';

/**
 * The dark "boss levels" band after all the islands. Locked cards open a small
 * pop-up; published ones link to their own page.
 */
export function ProjectsBand({ projects }: { projects: Project[] }) {
  const { t, pick } = useI18n();
  const [openId, setOpenId] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  // Same focus rule as the quiz: once the pop-up is gone, focus goes back to its card.
  useEffect(() => {
    if (wasOpen.current && !openId) opener.current?.focus();
    wasOpen.current = !!openId;
  }, [openId]);
  const open = projects.find((p) => p.id === openId);
  const anyPublished = projects.some((p) => p.status === 'published');

  const cardClass =
    'flex h-full w-full flex-col gap-3.5 rounded-[20px] border border-[#2B3D5A] bg-[#17263D] p-[22px] text-start text-white no-underline';

  return (
    <section
      id="projects"
      aria-labelledby="projects-title"
      className="mx-auto max-w-[1280px] scroll-mt-24 px-5 pt-2 pb-[72px] sm:px-8"
    >
      <div className="flex flex-col gap-6 rounded-[28px] bg-ink p-6 text-white sm:p-9">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-[999_1_420px]">
            <p className="text-[13px] font-semibold tracking-[.08em] text-[#F5B544] uppercase">
              {t.projKicker}
            </p>
            <h2
              id="projects-title"
              className="mt-2 mb-1.5 font-display text-[28px] font-bold sm:text-[34px]"
            >
              {t.projTitle}
            </h2>
            <p className="max-w-[640px] text-base leading-relaxed text-[#C3CEDD]">{t.projDesc}</p>
          </div>
          {!anyPublished && (
            <span className="rounded-full bg-[#23324A] px-3.5 py-2 text-[13px] font-semibold text-[#F5B544]">
              {t.soon}
            </span>
          )}
        </div>

        {projects.length === 0 ? (
          <div className="flex flex-wrap items-center gap-4 rounded-[20px] border-2 border-dashed border-[#3A4B66] p-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#23324A] text-[#F5B544]">
              <LockIcon size={22} />
            </span>
            <div className="min-w-0 flex-[999_1_300px]">
              <p className="font-display text-lg font-bold">{t.projEmptyTitle}</p>
              <p className="mt-1 text-[15px] text-[#C3CEDD]">{t.projEmptyBody}</p>
            </div>
            <a
              href={owner.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center rounded-xl bg-linkedin px-[18px] text-sm font-semibold text-white no-underline hover:bg-[#08559f]"
            >
              {t.follow}
            </a>
          </div>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-4">
            {projects.map((p) => {
              const title = pick(p.title);
              const published = p.status === 'published';
              const body = (
                <>
                  <span className="flex items-center justify-between gap-3">
                    <span
                      className="text-xs font-bold tracking-[.06em] uppercase"
                      style={{ color: kindStyle[p.kind].onDark }}
                    >
                      {t.kinds[p.kind]}
                    </span>
                    {!published && (
                      <span className="text-[#7F90AA]">
                        <LockIcon size={18} />
                      </span>
                    )}
                  </span>
                  <span className="font-display text-[19px] leading-snug font-bold">{title}</span>
                  <ServiceChain services={projectServices(p)} />
                  <span className="mt-auto flex items-center justify-between gap-3 text-[13px] text-[#9FB0C8]">
                    {published ? (
                      <>
                        <span>{t.projNote}</span>
                        <span className="font-semibold whitespace-nowrap text-[#5EE0C8]">
                          {t.viewProject}
                        </span>
                      </>
                    ) : (
                      <span>
                        {t.projNote} · {t.soon}
                      </span>
                    )}
                  </span>
                </>
              );
              return (
                <li key={p.id}>
                  {published ? (
                    <Link
                      href={projectHref(p.slug)}
                      className={`${cardClass} transition-colors hover:border-[#5EE0C8]`}
                    >
                      {body}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={t.projectSoonLabel(title)}
                      onClick={(e) => {
                        opener.current = e.currentTarget;
                        setOpenId(p.id);
                      }}
                      className={`${cardClass} cursor-pointer opacity-90 hover:opacity-100`}
                    >
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {open && <LockedProjectDialog project={open} onClose={() => setOpenId(null)} />}
    </section>
  );
}
