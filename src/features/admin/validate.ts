// The same rule book as CI (schemas/*.json), run in the browser before every save.
import Ajv, { type ErrorObject } from 'ajv';
import defs from '../../../schemas/defs.schema.json';
import servicesSchema from '../../../schemas/services.schema.json';
import quizzesSchema from '../../../schemas/quizzes.schema.json';
import projectsSchema from '../../../schemas/projects.schema.json';
import type { Project, QuizBank, Service } from '../../types';

const ajv = new Ajv({ allErrors: true });
ajv.addSchema(defs);
const checkServices = ajv.compile(servicesSchema);
const checkQuizzes = ajv.compile(quizzesSchema);
const checkProjects = ajv.compile(projectsSchema);

export class ValidationError extends Error {
  constructor(readonly problems: string[]) {
    super(problems.join('\n'));
  }
}

const FIELD_NAMES: Record<string, string> = {
  linkedinUrl: 'LinkedIn post URL',
  publishDate: 'Publish date',
  summary: 'Summary (English)',
  useCases: 'When to use it (English)',
  docsUrl: 'AWS docs URL',
  steps: 'Steps',
  title: 'Title (English)',
  services: 'Service chain',
  question: 'Question (English)',
  options: 'Answers',
  explanation: 'Explanation (English)',
};

/** Turns Ajv's technical messages into short sentences for the form. */
function readable(errors: ErrorObject[] | null | undefined, describe: (index: number) => string) {
  const out = new Set<string>();
  for (const e of errors ?? []) {
    if (e.keyword === 'if') continue; // the real reason is in the "then" error next to it
    const parts = e.instancePath.split('/').filter(Boolean);
    const index = Number(parts[0] === undefined ? NaN : parts.find((p) => /^\d+$/.test(p)));
    const who = Number.isNaN(index) ? '' : `${describe(index)}: `;
    const prop =
      e.keyword === 'required'
        ? (e.params as { missingProperty: string }).missingProperty
        : (parts.filter((p) => !/^\d+$/.test(p) && !['en', 'es', 'ar'].includes(p)).pop() ?? '');
    const name = FIELD_NAMES[prop] ?? prop;
    if (e.keyword === 'required') out.add(`${who}${name} is required.`);
    else if (e.keyword === 'pattern')
      out.add(`${who}${name} doesn't look right (check the link or format).`);
    else if (e.keyword === 'minItems' && prop === 'steps')
      out.add(`${who}add at least 3 steps before publishing.`);
    else if (e.keyword === 'maxItems' && prop === 'steps') out.add(`${who}use at most 6 steps.`);
    else if (e.keyword === 'minLength') out.add(`${who}${name} can't be empty.`);
    else out.add(`${who}${name} ${e.message}.`);
  }
  return [...out];
}

export function assertServices(list: Service[]) {
  if (checkServices(list as unknown)) return;
  throw new ValidationError(
    readable(checkServices.errors, (i) => list[i]?.name ?? `Service ${i + 1}`),
  );
}

export function assertQuizzes(bank: QuizBank, services: Service[]) {
  const problems: string[] = [];
  if (!checkQuizzes(bank as unknown))
    problems.push(...readable(checkQuizzes.errors, (i) => `Question ${i + 1}`));
  const byId = new Map(services.map((s) => [s.id, s]));
  for (const [region, list] of Object.entries(bank))
    for (const q of list) {
      const s = byId.get(q.serviceId);
      if (!s) problems.push(`Question "${q.id}" points to an unknown service.`);
      else if (s.category !== region) problems.push(`Question "${q.id}" is in the wrong region.`);
    }
  if (problems.length) throw new ValidationError(problems);
}

export function assertProjects(list: Project[], services: Service[]) {
  const problems: string[] = [];
  if (!checkProjects(list as unknown))
    problems.push(
      ...readable(checkProjects.errors, (i) => list[i]?.title.en || `Project ${i + 1}`),
    );
  const ids = new Set(services.map((s) => s.id));
  const slugs = new Set<string>();
  for (const p of list) {
    if (slugs.has(p.slug)) problems.push(`Two projects use the address "${p.slug}".`);
    slugs.add(p.slug);
    for (const id of p.services) if (!ids.has(id)) problems.push(`Unknown service "${id}".`);
  }
  if (problems.length) throw new ValidationError(problems);
}
