import type { QuizBank, QuizQuestion, Service } from '../types';

export const MAX_QUESTIONS = 10;

/**
 * The two keys that must both turn: the question is "live" in quizzes.json
 * AND its service is "published" in services.json. A quiz can never spoil a
 * post that isn't out yet.
 */
export function availableQuestions(
  regionId: string,
  bank: QuizBank,
  services: Service[],
): QuizQuestion[] {
  const published = new Set(services.filter((s) => s.status === 'published').map((s) => s.id));
  return (bank[regionId] ?? []).filter((q) => q.status === 'live' && published.has(q.serviceId));
}

/** A random number source we can replace in tests, so "random" becomes predictable. */
export type Rng = () => number;

/** Fisher–Yates shuffle: every order is equally likely. Returns a new array. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface PreparedQuestion {
  question: QuizQuestion;
  /** Display order of the four answers, as indexes into question.options. */
  order: number[];
}

/** Picks up to `max` random questions and shuffles each one's answers once. */
export function prepareQuiz(
  questions: QuizQuestion[],
  rng: Rng = Math.random,
  max = MAX_QUESTIONS,
): PreparedQuestion[] {
  return shuffle(questions, rng)
    .slice(0, max)
    .map((question) => ({ question, order: shuffle([0, 1, 2, 3], rng) }));
}

// ---- The traffic light: a tiny state machine for one quiz run ----

export type QuizState =
  | { phase: 'asking'; index: number; score: number }
  | { phase: 'answered'; index: number; score: number; picked: number; correct: boolean }
  | { phase: 'finished'; score: number };

export type QuizAction = { type: 'pick'; option: number } | { type: 'next' } | { type: 'restart' };

export const startState: QuizState = { phase: 'asking', index: 0, score: 0 };

/** `option` is the index into question.options (not the display position). */
export function quizReducer(
  state: QuizState,
  action: QuizAction,
  quiz: PreparedQuestion[],
): QuizState {
  switch (action.type) {
    case 'pick': {
      if (state.phase !== 'asking') return state; // can't answer twice
      const correct = action.option === quiz[state.index].question.answerIndex;
      return {
        phase: 'answered',
        index: state.index,
        score: state.score + (correct ? 1 : 0),
        picked: action.option,
        correct,
      };
    }
    case 'next': {
      if (state.phase !== 'answered') return state; // can't skip a question
      const index = state.index + 1;
      return index < quiz.length
        ? { phase: 'asking', index, score: state.score }
        : { phase: 'finished', score: state.score };
    }
    case 'restart':
      return startState;
  }
}
