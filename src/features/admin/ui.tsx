import { useEffect, useRef, type ReactNode } from 'react';
import type { Lang } from '../../types';
import { LANGS, LANG_LABEL } from './edit';

// Shared bits of the admin forms. The admin's own words are English only (Mekky's choice).

export const fieldClass =
  'w-full rounded-[10px] border border-[#D3DCE6] bg-white px-3 py-2.5 text-sm text-ink disabled:bg-[#F2F5F9] disabled:text-muted';
export const labelClass = 'mb-1.5 block text-[13px] font-semibold text-ink-2';
export const btnPrimary =
  'min-h-11 cursor-pointer rounded-xl bg-[#0E9F8A] px-5 text-sm font-semibold text-white hover:bg-[#0B8A78] disabled:cursor-not-allowed disabled:opacity-50';
export const btnSecondary =
  'min-h-11 cursor-pointer rounded-xl border border-[#D3DCE6] bg-white px-4 text-sm font-semibold text-ink hover:bg-chip disabled:cursor-not-allowed disabled:opacity-50';
export const btnDanger =
  'min-h-11 cursor-pointer rounded-xl border border-[#F3C2C2] bg-white px-4 text-sm font-semibold text-[#B91C1C] hover:bg-[#FDECEC]';

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** EN / ES / عربي tabs. A dot marks a language that still has empty fields. */
export function LangTabs({
  value,
  onChange,
  missing = [],
}: {
  value: Lang;
  onChange: (l: Lang) => void;
  missing?: Lang[];
}) {
  return (
    <div role="tablist" aria-label="Content language" className="flex gap-1 rounded-xl bg-chip p-1">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          role="tab"
          aria-selected={value === l}
          onClick={() => onChange(l)}
          className={`flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold ${
            value === l ? 'bg-white text-ink shadow-[0_1px_3px_rgba(15,27,45,.12)]' : 'text-ink-2'
          }`}
        >
          {LANG_LABEL[l]}
          {missing.includes(l) && (
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]"
              aria-label={l === 'en' ? 'has empty fields' : 'not translated yet'}
            />
          )}
        </button>
      ))}
    </div>
  );
}

/** Props that make a text box right-to-left when editing Arabic. */
export const langProps = (l: Lang) =>
  l === 'ar'
    ? {
        dir: 'rtl' as const,
        lang: 'ar',
        className: `${fieldClass} font-['IBM_Plex_Sans_Arabic',sans-serif]`,
      }
    : { lang: l, className: fieldClass };

export function StatusChip({ status }: { status: string }) {
  const on = status === 'published' || status === 'live';
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
        on ? 'bg-[#D5F2EC] text-[#0A5C50]' : 'bg-[#EEF1F5] text-muted'
      }`}
    >
      {status === 'published'
        ? 'Published'
        : status === 'live'
          ? 'Live'
          : status === 'draft'
            ? 'Draft'
            : 'Locked'}
    </span>
  );
}

/** The Save / Publish row. Sticks to the bottom of the screen so it's always in reach. */
export function SaveBar({ note, children }: { note: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-wrap items-center gap-3 rounded-b-[18px] border-t border-line bg-white/95 px-5 py-4 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6">
      <p className="min-w-0 flex-[1_1_240px] text-[13px] text-muted">{note}</p>
      {children}
    </div>
  );
}

export function Panel({
  children,
  className = '',
  reveal = false,
}: {
  children: ReactNode;
  className?: string;
  /** Scroll into view when it opens below the fold (phones, where the list comes first). */
  reveal?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (reveal && el && el.getBoundingClientRect().top > window.innerHeight * 0.6)
      el.scrollIntoView?.({ block: 'start' });
  }, [reveal]);
  return (
    <div
      ref={ref}
      className={`scroll-mt-4 rounded-[18px] border border-line bg-white p-5 sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}
