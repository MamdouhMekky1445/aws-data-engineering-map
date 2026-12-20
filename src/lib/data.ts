import categoriesJson from '../../data/categories.json';
import servicesJson from '../../data/services.json';
import quizzesJson from '../../data/quizzes.json';
import projectsJson from '../../data/projects.json';
import devFixtures from '../../data/dev-fixtures.json';
import type { Category, Project, QuizBank, Service } from '../types';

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

const baseProjects = projectsJson as unknown as Project[];

// Dev builds add five sample project cards (one published) so the band and the
// page can be built before any real project exists. Same tree-shaking rule as above.
export const projects: Project[] = import.meta.env.DEV
  ? [...baseProjects, ...(devFixtures.projects as unknown as Project[])]
  : baseProjects;

/** A project page exists only for a published project. */
export function findPublishedProject(
  slug: string,
  list: Project[] = projects,
): Project | undefined {
  return list.find((p) => p.slug === slug && p.status === 'published');
}

const serviceIndex = new Map(services.map((s) => [s.id, s]));

/** The services a project uses, in flow order (unknown ids are skipped). */
export function projectServices(p: Project): Service[] {
  return p.services.map((id) => serviceIndex.get(id)).filter((s): s is Service => !!s);
}

/** Short chip label: "Amazon S3" becomes "S3", "AWS Glue" becomes "Glue". */
export function chipLabel(s: Service): string {
  return s.shortName ?? s.name.replace(/^(Amazon|AWS)\s+/, '');
}
