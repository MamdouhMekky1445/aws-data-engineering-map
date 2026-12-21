import {
  cloneElement,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import type { Problem } from './validate';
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

const invalidClass =
  '[&_:is(input,textarea,select)]:border-[#DC2626] [&_:is(input,textarea,select)]:ring-1 [&_:is(input,textarea,select)]:ring-[#DC2626]';

/** The red sentence under a field that needs fixing. */
export function ErrorText({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1 text-[13px] font-medium text-[#B91C1C]">
      {children}
    </p>
  );
}

/**
 * A labelled form field. `field` names it for error marking (space-separated if it
 * covers several data paths); `error` turns it red and says what to fix.
 */
export function Field({
  id,
  label,
  hint,
  field,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  field?: string;
  error?: string;
  children: ReactElement<Record<string, unknown>>;
}) {
  const errId = `${id}-err`;
  return (
    <div className={`min-w-0 ${error ? invalidClass : ''}`} data-field={field}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {error
        ? cloneElement(children, { 'aria-invalid': true, 'aria-describedby': errId })
        : children}
      <ErrorText id={errId}>{error}</ErrorText>
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** A red outline round a group (answers, steps, the service chain); the inputs inside keep their own marks. */
export const invalidGroup = (error?: string) =>
  error ? 'rounded-xl outline-2 outline-offset-4 outline-[#DC2626]' : '';

/**
 * Keeps the problems for one form: shows them on the fields, jumps to the first
 * one (switching language tab if needed), and clears a field's mark as you type in it.
 */
export function useProblems(setLang?: (l: 'en' | 'es' | 'ar') => void) {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [tick, setTick] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tick) return;
    const el = ref.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]');
    el?.scrollIntoView?.({ block: 'center' });
    el?.focus({ preventScroll: true });
  }, [tick]);

  return {
    ref,
    count: problems.length,
    show(list: Problem[]) {
      setProblems(list);
      const lang = list[0]?.field.split('.').find((x) => x === 'en' || x === 'es' || x === 'ar');
      if (lang && setLang) setLang(lang);
      setTick((t) => t + 1);
    },
    /** First message for these fields. A key ending in "*" also matches deeper paths. */
    errorFor(...keys: string[]) {
      return problems.find((p) =>
        keys.some((k) =>
          k.endsWith('*')
            ? p.field === k.slice(0, -1) || p.field.startsWith(k.slice(0, -1) + '.')
            : p.field === k,
        ),
      )?.message;
    },
    onInput(e: FormEvent) {
      const f = (e.target as HTMLElement).closest<HTMLElement>('[data-field]')?.dataset.field;
      if (!f) return;
      const keys = f.split(' ');
      setProblems((ps) =>
        ps.filter(
          (p) =>
            !keys.some((k) =>
              k.endsWith('*') ? p.field.startsWith(k.slice(0, -1)) : p.field === k,
            ),
        ),
      );
    },
  };
}

export type Problems = ReturnType<typeof useProblems>;

/** The red line in the save bar when fields need fixing. */
export function ProblemCount({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span role="alert" className="ms-1 font-semibold text-[#B91C1C]">
      {count === 1 ? '1 field needs fixing' : `${count} fields need fixing`} (marked in red).
    </span>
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
  innerRef,
  onInput,
}: {
  children: ReactNode;
  className?: string;
  /** Scroll into view when it opens below the fold (phones, where the list comes first). */
  reveal?: boolean;
  innerRef?: Ref<HTMLDivElement>;
  onInput?: (e: FormEvent) => void;
}) {
  const own = useRef<HTMLDivElement>(null);
  const ref = (innerRef as React.RefObject<HTMLDivElement> | undefined) ?? own;
  useEffect(() => {
    const el = ref.current;
    if (reveal && el && el.getBoundingClientRect().top > window.innerHeight * 0.6)
      el.scrollIntoView?.({ block: 'start' });
  }, [reveal, ref]);
  return (
    <div
      ref={ref}
      onInput={onInput}
      onChange={onInput}
      className={`scroll-mt-4 rounded-[18px] border border-line bg-white p-5 sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}
