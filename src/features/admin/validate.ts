// The same rule book as CI (schemas/*.json), run in the browser before every save.
// Each problem names the item and the exact form field, so the form can mark it.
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

export interface Problem {
  /** Which service, question or project (its id). */
  itemId: string;
  /** The form field, e.g. "linkedinUrl", "summary.es", "equivalents.azure.url", "options.en.1". */
  field: string;
  /** A sentence that names the field the way the form labels it. */
  message: string;
}

export class ValidationError extends Error {
  constructor(readonly problems: Problem[]) {
    super(problems.map((p) => p.message).join('\n'));
  }
}

type Kind = 'service' | 'quiz' | 'project';

const LANG_NAME: Record<string, string> = { en: 'English', es: 'Spanish', ar: 'Arabic' };

/** Form label for a field path, matching the labels on screen. */
export function fieldLabel(field: string, kind: Kind = 'service'): string {
  const parts = field.split('.');
  const lang = parts.find((p) => p in LANG_NAME);
  const inLang = lang ? ` (${LANG_NAME[lang]})` : '';
  const num = parts.find((p) => /^\d+$/.test(p));
  switch (parts[0]) {
    case 'linkedinUrl':
      return 'LinkedIn post URL';
    case 'publishDate':
      return 'Publish date';
    case 'docsUrl':
      return 'AWS documentation URL';
    case 'summary':
      return `${kind === 'project' ? 'Summary' : 'Summary (What it is)'}${inLang}`;
    case 'useCases':
      return `When to use it${inLang}`;
    case 'fact':
      return `Did you know?${inLang}`;
    case 'examTip':
      return `Exam tip${inLang}`;
    case 'equivalents': {
      const cloud = parts[1] === 'azure' ? 'Microsoft Azure' : 'Google Cloud';
      return parts[2] === 'url' ? `${cloud}: docs link` : `${cloud}: service name`;
    }
    case 'question':
      return `Question${inLang}`;
    case 'options':
      return num !== undefined ? `Answer ${'ABCD'[Number(num)]}${inLang}` : `Answers${inLang}`;
    case 'explanation':
      return `Explanation${inLang}`;
    case 'flashcard':
      return `Flashcard ${parts[1] ?? ''}${inLang}`.trim();
    case 'title':
      return `Title${inLang}`;
    case 'result':
      return `Result / key takeaway${inLang}`;
    case 'steps':
      return num !== undefined
        ? `Step ${Number(num) + 1} ${parts[2] === 'body' ? 'text' : 'title'}${inLang}`
        : 'Steps';
    case 'services':
      return 'Service chain';
    case 'diagram':
      return 'Architecture diagram';
    case 'slug':
      return 'Page address';
    default:
      return field;
  }
}

/** What a link field must look like, in words. */
const LINK_RULE: Record<string, string> = {
  linkedinUrl:
    'must link to one LinkedIn post, like https://www.linkedin.com/posts/… (a profile link won’t work)',
  docsUrl: 'must start with https://docs.aws.amazon.com/ or https://aws.amazon.com/',
  'equivalents.azure.url':
    'must start with https://learn.microsoft.com/ or https://azure.microsoft.com/',
  'equivalents.gcp.url':
    'must start with https://cloud.google.com/ or https://docs.cloud.google.com/',
};

function sentence(e: ErrorObject, field: string, kind: Kind): string {
  const label = fieldLabel(field, kind);
  switch (e.keyword) {
    case 'required':
      return field === 'steps'
        ? 'Add at least 3 steps before publishing.'
        : `${label} is required.`;
    case 'pattern':
      return `${label} ${LINK_RULE[field.replace(/\.\d+$/, '')] ?? 'is not in the right format'}.`;
    case 'minLength':
      return `${label} can’t be empty.`;
    case 'minItems':
      return field === 'steps'
        ? 'Add at least 3 steps before publishing.'
        : field.startsWith('options')
          ? `${label}: write all four answers.`
          : `${label} needs at least one item.`;
    case 'maxItems':
      return field === 'steps' ? 'Use at most 6 steps.' : `${label} has too many items.`;
    default:
      return `${label} ${e.message}.`;
  }
}

/**
 * Turns Ajv errors into Problems. `depth` is how many path parts lead to the item:
 * 1 for a list (/12/linkedinUrl), 2 for the quiz bank (/storage/3/question/en).
 */
function toProblems(
  errors: ErrorObject[] | null | undefined,
  depth: number,
  idAt: (path: string[]) => string,
  kind: Kind,
): Problem[] {
  const seen = new Set<string>();
  const out: Problem[] = [];
  for (const e of errors ?? []) {
    if (e.keyword === 'if') continue; // the real reason is in the "then" error beside it
    const parts = e.instancePath.split('/').filter(Boolean);
    const inner = parts.slice(depth);
    if (e.keyword === 'required')
      inner.push((e.params as { missingProperty: string }).missingProperty);
    const field = inner.join('.');
    const message = sentence(e, field, kind);
    const itemId = idAt(parts.slice(0, depth));
    const key = `${itemId}|${field}|${message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ itemId, field, message });
  }
  return out;
}

export function assertServices(list: Service[]) {
  if (checkServices(list as unknown)) return;
  throw new ValidationError(
    toProblems(checkServices.errors, 1, ([i]) => list[Number(i)]?.id ?? '', 'service'),
  );
}

export function assertQuizzes(bank: QuizBank, services: Service[]) {
  const problems: Problem[] = [];
  if (!checkQuizzes(bank as unknown))
    problems.push(
      ...toProblems(checkQuizzes.errors, 2, ([r, i]) => bank[r]?.[Number(i)]?.id ?? '', 'quiz'),
    );
  const byId = new Map(services.map((s) => [s.id, s]));
  for (const [region, list] of Object.entries(bank))
    for (const q of list) {
      const s = byId.get(q.serviceId);
      if (!s) problems.push({ itemId: q.id, field: 'serviceId', message: 'Pick a service.' });
      else if (s.category !== region)
        problems.push({
          itemId: q.id,
          field: 'serviceId',
          message: 'This service is in another region.',
        });
    }
  if (problems.length) throw new ValidationError(problems);
}

export function assertProjects(list: Project[], services: Service[]) {
  const problems: Problem[] = [];
  if (!checkProjects(list as unknown))
    problems.push(
      ...toProblems(checkProjects.errors, 1, ([i]) => list[Number(i)]?.id ?? '', 'project'),
    );
  const ids = new Set(services.map((s) => s.id));
  const slugs = new Set<string>();
  for (const p of list) {
    if (slugs.has(p.slug))
      problems.push({
        itemId: p.id,
        field: 'slug',
        message: 'Another project already uses this page address.',
      });
    slugs.add(p.slug);
    for (const id of p.services)
      if (!ids.has(id))
        problems.push({ itemId: p.id, field: 'services', message: `Unknown service “${id}”.` });
  }
  if (problems.length) throw new ValidationError(problems);
}
