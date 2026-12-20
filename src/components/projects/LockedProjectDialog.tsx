import { useEffect, useRef } from 'react';
import type { Project } from '../../types';
import { useI18n } from '../../i18n';
import { owner } from '../../config';
import { projectServices } from '../../lib/data';
import { CloseIcon, LockIcon } from '../icons';
import { kindStyle } from './kinds';
import { ServiceChain } from './ServiceChain';

/** "Coming soon" pop-up for a locked project card (no new page). Same <dialog> as the quiz. */
export function LockedProjectDialog({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const { t, pick } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', '');
    return () => {
      if (typeof d.close === 'function' && d.open) d.close();
    };
  }, []);

  const title = pick(project.title);
  return (
    <dialog
      ref={ref}
      aria-labelledby="project-soon-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[min(540px,calc(100vw-24px))] max-w-none rounded-3xl border border-[#2B3D5A] bg-ink p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,.35)] backdrop:bg-[rgba(15,27,45,.55)]"
    >
      <div className="flex max-h-[calc(100dvh-24px)] flex-col gap-[18px] overflow-y-auto p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <span
            className="flex-1 text-xs font-bold tracking-[.06em] uppercase"
            style={{ color: kindStyle[project.kind].onDark }}
          >
            {t.kinds[project.kind]}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeQuiz}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[#2B3D5A] text-[#C3CEDD] hover:bg-[#17263D]"
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="flex items-center gap-3.5">
          <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-[#23324A] text-[#F5B544]">
            <LockIcon size={24} />
          </span>
          <h2 id="project-soon-title" className="font-display text-2xl leading-tight font-bold">
            {title}
          </h2>
        </div>
        <ServiceChain services={projectServices(project)} />
        <p className="text-base leading-relaxed text-[#C3CEDD]">{t.projSoonBody}</p>
        <div className="flex flex-wrap gap-2.5">
          <a
            href={owner.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 flex-[1_1_auto] items-center justify-center rounded-xl bg-linkedin px-5 text-center text-[15px] font-semibold text-white no-underline hover:bg-[#08559f]"
          >
            {t.follow}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 cursor-pointer rounded-xl border border-[#2B3D5A] px-5 text-[15px] font-semibold text-white hover:bg-[#17263D]"
          >
            {t.closeQuiz}
          </button>
        </div>
      </div>
    </dialog>
  );
}
