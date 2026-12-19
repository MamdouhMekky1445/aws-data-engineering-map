import { useEffect, useReducer, useRef, useState } from 'react';
import type { QuizQuestion } from '../../types';
import { useI18n } from '../../i18n';
import { prepareQuiz, quizReducer, startState, type PreparedQuestion } from '../../lib/quiz';
import { CloseIcon } from '../../components/icons';
import { Flashcards } from './Flashcards';

/**
 * The "Test yourself" pop-up. This file (and Flashcards) is lazy-loaded: the
 * browser only downloads it when someone clicks the button.
 *
 * Built on the native <dialog> element: showModal() traps focus inside,
 * Escape closes it, and focus returns to the button that opened it.
 */
export default function QuizDialog({
  regionTitle,
  regionNumber,
  serviceName,
  questions,
  onClose,
}: {
  regionTitle: string;
  regionNumber: string;
  /** Set for a single-service quiz ("Quiz me on S3"). */
  serviceName?: string;
  questions: QuizQuestion[];
  onClose: () => void;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<'quiz' | 'cards'>('quiz');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', ''); // very old browsers / test environments
    return () => {
      if (typeof d.close === 'function' && d.open) d.close();
    };
  }, []);

  const titleId = 'quiz-title';
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // click on the dark backdrop
      }}
      className="m-auto w-[min(640px,calc(100vw-24px))] max-w-none rounded-3xl p-0 text-ink shadow-[0_24px_60px_rgba(15,27,45,.3)] backdrop:bg-[rgba(15,27,45,.55)]"
    >
      <div className="flex max-h-[calc(100dvh-24px)] flex-col gap-4 overflow-y-auto p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id={titleId} className="sr-only">
            {t.quizTitle(serviceName ?? regionTitle)}
          </h2>
          <span
            aria-hidden="true"
            className="rounded-lg px-2.5 py-1.5 font-display text-[13px] font-bold"
            style={{
              background: 'color-mix(in srgb, var(--region) 18%, white)',
              color: 'color-mix(in srgb, var(--region) 70%, black)',
            }}
          >
            {regionNumber} {regionTitle}
          </span>
          {serviceName && (
            <span
              aria-hidden="true"
              className="rounded-lg bg-chip px-2.5 py-1.5 text-[13px] font-bold"
            >
              {serviceName}
            </span>
          )}
          <div
            role="group"
            aria-label={t.mode}
            className="ms-auto flex rounded-[10px] bg-chip p-[3px]"
          >
            {(['quiz', 'cards'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-9 cursor-pointer rounded-lg px-3.5 text-[13px] font-semibold ${mode === m ? 'bg-white shadow-[0_1px_3px_rgba(15,27,45,.12)]' : ''}`}
              >
                {m === 'quiz' ? t.quizMode : t.cardsMode}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeQuiz}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-line text-muted hover:bg-chip"
          >
            <CloseIcon size={18} />
          </button>
        </div>
        {mode === 'quiz' ? <Quiz questions={questions} /> : <Flashcards questions={questions} />}
      </div>
    </dialog>
  );
}

function Quiz({ questions }: { questions: QuizQuestion[] }) {
  const { t, pick, pickList } = useI18n();
  const [quiz, setQuiz] = useState<PreparedQuestion[]>(() => prepareQuiz(questions));
  const [state, dispatch] = useReducer(
    (s: Parameters<typeof quizReducer>[0], a: Parameters<typeof quizReducer>[1]) =>
      quizReducer(s, a, quiz),
    startState,
  );
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (state.phase === 'answered') nextRef.current?.focus();
  }, [state.phase]);

  if (state.phase === 'finished') {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
        <p className="font-display text-2xl font-bold">{t.finished}</p>
        <p className="text-lg text-muted">{t.finishedBody(state.score, quiz.length)}</p>
        <button
          type="button"
          onClick={() => {
            setQuiz(prepareQuiz(questions));
            dispatch({ type: 'restart' });
          }}
          className="mt-2 min-h-11 cursor-pointer rounded-xl bg-ink px-5 font-semibold text-white"
        >
          {t.tryAgain}
        </button>
      </div>
    );
  }

  const { question, order } = quiz[state.index];
  const options = pickList(question.options);
  const answered = state.phase === 'answered';
  const last = state.index === quiz.length - 1;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex justify-between gap-3 text-[13px] text-muted">
        <span>
          {t.questionOf(state.index + 1, quiz.length)} · {t.publishedOnly}
        </span>
        <span>
          {t.score}{' '}
          <bdi dir="ltr">
            {state.score} / {quiz.length}
          </bdi>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div
          className="h-full rounded-full"
          style={{
            width: `${((state.index + (answered ? 1 : 0)) / quiz.length) * 100}%`,
            background: 'var(--region)',
          }}
        />
      </div>
      <h3 className="font-display text-xl leading-snug font-bold sm:text-[22px]">
        {pick(question.question)}
      </h3>
      <ul className="flex flex-col gap-2.5">
        {order.map((optionIndex, position) => {
          const isRight = optionIndex === question.answerIndex;
          const isPicked = answered && state.picked === optionIndex;
          const look = !answered
            ? 'border-line bg-white hover:border-[var(--region)]'
            : isRight
              ? 'border-[#0E9F8A] bg-[#E7F7F3]'
              : isPicked
                ? 'border-[#DC2626] bg-[#FDECEC]'
                : 'border-line bg-white opacity-70';
          return (
            <li key={optionIndex}>
              <button
                type="button"
                aria-disabled={answered || undefined}
                onClick={() => dispatch({ type: 'pick', option: optionIndex })}
                className={`flex min-h-13 w-full items-center gap-3 rounded-[14px] border-2 px-4 py-3 text-start text-[15px] ${look} ${answered ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-chip text-[13px] font-bold"
                >
                  {t.optionKeys[position]}
                </span>
                <span className="flex-1">{options[optionIndex]}</span>
                {answered && isRight && <span className="sr-only">({t.correct})</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite">
        {answered && (
          <div
            className={`rounded-[14px] p-3.5 text-sm leading-relaxed ${state.correct ? 'bg-[#E7F7F3]' : 'bg-[#FDECEC]'}`}
          >
            <b>{state.correct ? t.correct : t.notQuite}</b> {pick(question.explanation)}
          </div>
        )}
      </div>
      {answered && (
        <button
          ref={nextRef}
          type="button"
          onClick={() => dispatch({ type: 'next' })}
          className="min-h-11 cursor-pointer self-end rounded-xl bg-ink px-5 font-semibold text-white"
        >
          {last ? t.seeScore : t.next}
        </button>
      )}
    </div>
  );
}
