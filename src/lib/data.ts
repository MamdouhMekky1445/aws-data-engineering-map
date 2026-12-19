import categoriesJson from '../../data/categories.json';
import servicesJson from '../../data/services.json';
import quizzesJson from '../../data/quizzes.json';
import devFixtures from '../../data/dev-fixtures.json';
import type { Category, QuizBank, Service } from '../types';

type ServicePatch = Partial<Omit<Service, 'id' | 'category' | 'name'>>;

/** Returns a copy of `services` with each fixture patch merged over its service. */
export function applyFixtures(
  services: Service[],
  patches: Record<string, ServicePatch>,
): Service[] {
  return services.map((s) => (patches[s.id] ? { ...s, ...patches[s.id] } : s));
}

const baseServices = servicesJson as unknown as Service[];

// In `npm run dev`, S3 and EBS are shown as published so the card can be built.
// `import.meta.env.DEV` is replaced by `false` in production builds, so Vite drops
// the fixtures from the bundle entirely.
export const services: Service[] = import.meta.env.DEV
  ? applyFixtures(baseServices, devFixtures.services as Record<string, ServicePatch>)
  : baseServices;

export const categories: Category[] = [...(categoriesJson as Category[])].sort(
  (a, b) => a.order - b.order,
);

export function servicesIn(categoryId: string, list: Service[] = services): Service[] {
  return list.filter((s) => s.category === categoryId);
}

/** Progress is derived from the services' status, never stored. */
export function progress(list: Service[]): { published: number; total: number } {
  return { published: list.filter((s) => s.status === 'published').length, total: list.length };
}

const baseQuizzes = quizzesJson as unknown as QuizBank;

// Dev builds add sample questions (same rule as the service fixtures above).
export const quizzes: QuizBank = import.meta.env.DEV
  ? mergeQuizzes(baseQuizzes, devFixtures.quizzes as unknown as QuizBank)
  : baseQuizzes;

export function mergeQuizzes(base: QuizBank, extra: QuizBank): QuizBank {
  const out: QuizBank = { ...base };
  for (const [region, list] of Object.entries(extra))
    out[region] = [...(out[region] ?? []), ...list];
  return out;
}
