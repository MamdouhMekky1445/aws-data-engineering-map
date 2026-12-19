import { useId, useState, type FormEvent } from 'react';
import { useI18n } from '../../i18n';
import {
  alreadySent,
  COMMENT_MAX,
  hasContent,
  rememberSent,
  submitFeedback,
} from '../../lib/feedback';
import { LockIcon } from '../icons';

type Status = 'idle' | 'sending' | 'error';

/**
 * "Did this content help you?" State lives here while the visitor chooses
 * (the whiteboard); once sent, localStorage remembers it (the notebook), so the
 * buttons stay hidden for this service on this browser.
 */
export function FeedbackBox({ targetId }: { targetId: string }) {
  const { t, lang } = useI18n();
  const id = useId();
  const [done, setDone] = useState(() => alreadySent(targetId));
  const [vote, setVote] = useState<'yes' | 'no' | null>(null);
  const [love, setLove] = useState(false);
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [status, setStatus] = useState<Status>('idle');

  if (done) {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-2xl bg-[#E7F7F3] p-4 text-sm leading-relaxed"
      >
        <span
          aria-hidden="true"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0E9F8A] font-bold text-white"
        >
          ✓
        </span>
        {t.thanks}
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('sending');
    try {
      await submitFeedback({ targetId, vote, love, comment, lang, website });
      rememberSent(targetId);
      setDone(true);
    } catch {
      setStatus('error');
    }
  }

  const toggle = (on: boolean) =>
    on
      ? 'border-[var(--region)] bg-[color-mix(in_srgb,var(--region)_10%,white)]'
      : 'border-line bg-white';
  const left = COMMENT_MAX - comment.length;

  return (
    <form
      onSubmit={onSubmit}
      aria-labelledby={`${id}-q`}
      className="relative flex flex-col gap-2.5 border-t border-line pt-4"
    >
      <p id={`${id}-q`} className="text-[15px] font-semibold">
        {t.helpQ}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={vote === 'yes'}
          onClick={() => setVote(vote === 'yes' ? null : 'yes')}
          className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 px-3.5 text-sm font-semibold ${toggle(vote === 'yes')}`}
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
            <path d="M7 10v11H3V10z" />
            <path d="M7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.1 21H7" />
          </svg>
          {t.yes}
        </button>
        <button
          type="button"
          aria-pressed={vote === 'no'}
          onClick={() => setVote(vote === 'no' ? null : 'no')}
          className={`min-h-11 flex-1 cursor-pointer rounded-xl border-2 px-3.5 text-sm font-semibold ${vote === 'no' ? 'border-muted bg-[#EEF1F5]' : 'border-line bg-white'}`}
        >
          {t.no}
        </button>
        <button
          type="button"
          aria-pressed={love}
          aria-label={t.love}
          onClick={() => setLove(!love)}
          className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 ${love ? 'border-[#E11D48] bg-[#FFE4EA] text-[#E11D48]' : 'border-line bg-white text-muted'}`}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill={love ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 21s-7-4.4-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6C19 16.6 12 21 12 21z" />
          </svg>
        </button>
      </div>

      <label htmlFor={`${id}-c`} className="sr-only">
        {t.commentLabel}
      </label>
      <textarea
        id={`${id}-c`}
        rows={2}
        maxLength={COMMENT_MAX}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={t.commentPh}
        aria-describedby={`${id}-n`}
        className="resize-y rounded-xl border border-[#D3DCE6] px-3 py-2.5 text-sm"
      />
      <p
        id={`${id}-n`}
        className={`-mt-1 text-end text-xs ${left < 50 ? 'text-[#B45309]' : 'text-muted'}`}
        aria-live="polite"
      >
        {comment.length > 0 ? t.charsLeft(left) : ''}
      </p>

      {/* Honeypot: hidden from people and screen readers, tempting for robots. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute start-0 h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor={`${id}-w`}>{t.honeypot}</label>
        <input
          id={`${id}-w`}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {status === 'error' && (
        <p role="alert" className="text-sm text-[#B91C1C]">
          {t.sendError}
        </p>
      )}

      <div className="flex items-center gap-2.5">
        <span className="flex flex-1 items-center gap-1.5 text-xs text-muted">
          <LockIcon size={14} />
          {t.private}
        </span>
        <button
          type="submit"
          disabled={!hasContent({ vote, love, comment }) || status === 'sending'}
          className="min-h-10 cursor-pointer rounded-[10px] bg-ink px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {status === 'sending' ? t.sending : t.send}
        </button>
      </div>
    </form>
  );
}
