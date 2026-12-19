import { useState } from 'react';
import type { QuizQuestion } from '../../types';
import { useI18n } from '../../i18n';
import { shuffle } from '../../lib/quiz';

/** Flashcard mode: the same questions as cards. Uses the optional flashcard text, else the question and answer. */
export function Flashcards({ questions }: { questions: QuizQuestion[] }) {
  const { t, pick, pickList } = useI18n();
  const [deck, setDeck] = useState(() => shuffle(questions).slice(0, 10));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);

  if (index >= deck.length) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
        <p className="font-display text-2xl font-bold">{t.cardsDone(known, deck.length)}</p>
        <button
          type="button"
          onClick={() => {
            setDeck(shuffle(questions).slice(0, 10));
            setIndex(0);
            setKnown(0);
            setFlipped(false);
          }}
          className="mt-2 min-h-11 cursor-pointer rounded-xl bg-ink px-5 font-semibold text-white"
        >
          {t.tryAgain}
        </button>
      </div>
    );
  }

  const q = deck[index];
  const front = q.flashcard ? pick(q.flashcard.front) : pick(q.question);
  const back = q.flashcard
    ? pick(q.flashcard.back)
    : `${pickList(q.options)[q.answerIndex]}. ${pick(q.explanation)}`;
  const advance = (knewIt: boolean) => {
    if (knewIt) setKnown(known + 1);
    setFlipped(false);
    setIndex(index + 1);
  };

  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-[13px] text-muted">{t.cardOf(index + 1, deck.length)}</p>
      <button
        type="button"
        aria-pressed={flipped}
        aria-label={`${t.flip}: ${flipped ? t.back : t.front}. ${flipped ? back : front}`}
        onClick={() => setFlipped(!flipped)}
        className="flex min-h-[240px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[20px] p-7 text-center transition-colors"
        style={
          flipped
            ? { background: 'var(--region)', color: '#FFFFFF' }
            : { background: '#F2F8FC', color: '#0F1B2D' }
        }
      >
        <span className="text-xs font-bold tracking-[.08em] uppercase opacity-80">
          {flipped ? t.back : t.front}
        </span>
        <span className="max-w-[460px] font-display text-xl leading-snug font-bold sm:text-2xl">
          {flipped ? back : front}
        </span>
      </button>
      <div className="flex justify-center gap-2.5">
        <button
          type="button"
          onClick={() => advance(false)}
          className="min-h-11 cursor-pointer rounded-xl border border-line bg-white px-[18px] font-semibold"
        >
          {t.stillLearning}
        </button>
        <button
          type="button"
          onClick={() => advance(true)}
          className="min-h-11 cursor-pointer rounded-xl px-[18px] font-semibold text-white"
          style={{ background: 'color-mix(in srgb, var(--region) 80%, black)' }}
        >
          {t.knewIt}
        </button>
      </div>
    </div>
  );
}
