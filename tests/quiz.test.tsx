import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  availableQuestions,
  MAX_QUESTIONS,
  prepareQuiz,
  quizReducer,
  shuffle,
  startState,
} from '../src/lib/quiz';
import { quizzes, services, servicesIn, categories } from '../src/lib/data';
import { RegionSection } from '../src/components/map/RegionSection';
import type { QuizQuestion } from '../src/types';

const L = (en: string) => ({ en });
function q(id: string, serviceId: string, status: 'live' | 'draft' = 'live'): QuizQuestion {
  return {
    id,
    serviceId,
    difficulty: 'easy',
    status,
    question: L(`Q ${id}`),
    options: { en: ['right', 'w1', 'w2', 'w3'] },
    answerIndex: 0,
    explanation: L('because'),
  };
}

/** A predictable "random" source for tests. */
function seeded(seed = 1) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

describe('which questions are shown', () => {
  it('needs both keys: live question AND published service', () => {
    const shown = availableQuestions('storage', quizzes, services).map((x) => x.id);
    expect(shown).toEqual(['s3-intelligent-tiering', 's3-encryption-kms', 'ebs-one-az']);
    // Draft and locked-service samples stay hidden.
    expect(shown).not.toContain('s3-draft-example');
    expect(shown).not.toContain('s3-tables-locked-example');
  });

  it('shows nothing for a region with no questions', () => {
    expect(availableQuestions('database', quizzes, services)).toEqual([]);
  });
});

describe('preparing a quiz', () => {
  it('uses at most 10 questions', () => {
    const many = Array.from({ length: 25 }, (_, i) => q(`q${i}`, 's3'));
    expect(prepareQuiz(many, seeded())).toHaveLength(MAX_QUESTIONS);
    expect(prepareQuiz(many.slice(0, 3), seeded())).toHaveLength(3);
  });

  it('shuffles without losing or duplicating anything', () => {
    const out = shuffle([1, 2, 3, 4, 5, 6], seeded(7));
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(prepareQuiz([q('a', 's3')], seeded())[0].order.sort()).toEqual([0, 1, 2, 3]);
  });
});

describe('the quiz traffic light', () => {
  const quiz = prepareQuiz([q('a', 's3'), q('b', 's3')], seeded());
  const step = (s: typeof startState, a: Parameters<typeof quizReducer>[1]) =>
    quizReducer(s, a, quiz);

  it('scores, refuses double answers and skipping, and finishes', () => {
    let s = step(startState, { type: 'next' });
    expect(s).toEqual(startState); // can't skip an unanswered question
    s = step(s, { type: 'pick', option: 0 });
    expect(s).toMatchObject({ phase: 'answered', score: 1, correct: true });
    expect(step(s, { type: 'pick', option: 1 })).toBe(s); // can't answer twice
    s = step(step(s, { type: 'next' }), { type: 'pick', option: 2 });
    expect(s).toMatchObject({ phase: 'answered', score: 1, correct: false });
    expect(step(s, { type: 'next' })).toEqual({ phase: 'finished', score: 1 });
  });
});

describe('Test yourself button', () => {
  const storage = categories.find((c) => c.id === 'storage')!;
  const database = categories.find((c) => c.id === 'database')!;

  it('is greyed out when a region has no questions', () => {
    render(<RegionSection category={database} services={servicesIn('database')} />);
    const locked = screen.getByRole('button', { name: 'Quiz unlocks with the first post' });
    expect(locked).toHaveAttribute('aria-disabled', 'true');
  });

  it('runs a full quiz and shows the score', async () => {
    const user = userEvent.setup();
    render(<RegionSection category={storage} services={servicesIn('storage')} />);
    await user.click(screen.getByRole('button', { name: 'Test yourself' }));
    const dialog = await screen.findByRole('dialog', { name: 'Test yourself: Storage' });

    for (let i = 1; i <= 3; i++) {
      expect(within(dialog).getByText(new RegExp(`Question ${i} of 3`))).toBeInTheDocument();
      const answers = within(dialog).getAllByRole('listitem');
      expect(answers).toHaveLength(4);
      await user.click(within(answers[0]).getByRole('button'));
      expect(
        within(dialog).getByText(/Correct!|Not quite\./, { selector: 'b' }),
      ).toBeInTheDocument();
      await user.click(
        within(dialog).getByRole('button', { name: i < 3 ? 'Next question' : 'See my score' }),
      );
    }
    expect(within(dialog).getByText('Quiz complete')).toBeInTheDocument();
    expect(within(dialog).getByText(/You got \d of 3 right\./)).toBeInTheDocument();
  });

  it('switches to flashcards and flips a card', async () => {
    const user = userEvent.setup();
    render(<RegionSection category={storage} services={servicesIn('storage')} />);
    await user.click(screen.getByRole('button', { name: 'Test yourself' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Flashcards' }));
    const card = within(dialog).getByRole('button', { name: /^Flip card: Question/ });
    await user.click(card);
    expect(card).toHaveAttribute('aria-pressed', 'true');
    expect(card).toHaveAccessibleName(/^Flip card: Answer/);
    await user.click(within(dialog).getByRole('button', { name: 'I knew it' }));
    expect(within(dialog).getByText(/Card 2 of 3/)).toBeInTheDocument();
  });

  it('closes with the close button', async () => {
    const user = userEvent.setup();
    render(<RegionSection category={storage} services={servicesIn('storage')} />);
    await user.click(screen.getByRole('button', { name: 'Test yourself' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('closing the quiz', () => {
  it('returns focus to the Test yourself button', async () => {
    const user = userEvent.setup();
    const storage = categories.find((c) => c.id === 'storage')!;
    render(<RegionSection category={storage} services={servicesIn('storage')} />);
    const open = screen.getByRole('button', { name: 'Test yourself' });
    await user.click(open);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(document.activeElement).toBe(open);
  });
});

describe('single-service quiz', () => {
  const storage = categories.find((c) => c.id === 'storage')!;

  it('quizzes only on the open service and returns focus to its button', async () => {
    const user = userEvent.setup();
    render(<RegionSection category={storage} services={servicesIn('storage')} />);
    const button = screen.getByRole('button', { name: /Quiz me on Amazon S3/ });
    expect(button).toHaveTextContent('Quiz me (2)');
    expect(button).toHaveAccessibleName('Quiz me on Amazon S3, 2 questions');
    await user.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Test yourself: Amazon S3' });
    expect(within(dialog).getByText(/Question 1 of 2/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(document.activeElement).toBe(button);
  });

  it('follows the service shown on the card', async () => {
    const user = userEvent.setup();
    render(<RegionSection category={storage} services={servicesIn('storage')} />);
    await user.click(screen.getAllByRole('button', { name: 'Amazon EBS, Open card' })[0]);
    await user.click(screen.getByRole('button', { name: /Quiz me on Amazon EBS/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Test yourself: Amazon EBS' });
    expect(within(dialog).getByText(/Question 1 of 1/)).toBeInTheDocument();
  });
});
