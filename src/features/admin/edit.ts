// Small pure helpers for editing three-language fields in the admin forms.
import type { Lang, Localized, LocalizedList } from '../../types';

export const LANGS: Lang[] = ['en', 'es', 'ar'];
export const LANG_LABEL: Record<Lang, string> = { en: 'EN', es: 'ES', ar: 'عربي' };

/** Returns a copy with one language changed. Empty Spanish/Arabic text is removed. */
export function setText(field: Localized | undefined, lang: Lang, value: string): Localized {
  const next: Localized = { en: '', ...field, [lang]: value };
  if (lang !== 'en' && value.trim() === '') delete next[lang];
  return next;
}

/** Turns "one per line" text into a list for one language. */
export function setLines(
  field: LocalizedList | undefined,
  lang: Lang,
  text: string,
): LocalizedList {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const next: LocalizedList = { en: [], ...field, [lang]: lines };
  if (lang !== 'en' && lines.length === 0) delete next[lang];
  return next;
}

/** A Localized field with nothing in English counts as "not filled in" and is dropped. */
export function cleanText(field: Localized | undefined): Localized | undefined {
  if (!field || field.en.trim() === '') return undefined;
  const out: Localized = { en: field.en.trim() };
  for (const l of ['es', 'ar'] as const) if (field[l]?.trim()) out[l] = field[l]!.trim();
  return out;
}

export function cleanList(field: LocalizedList | undefined): LocalizedList | undefined {
  if (!field || field.en.length === 0) return undefined;
  const out: LocalizedList = { en: field.en };
  for (const l of ['es', 'ar'] as const) if (field[l]?.length) out[l] = field[l];
  return out;
}

/** Drops keys whose value is undefined, so the saved JSON stays tidy. */
export function compact<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

/** Which languages are missing in any of these fields (for the dots on the tabs). */
export function missingLangs(fields: (Localized | LocalizedList | undefined)[]): Lang[] {
  const used = fields.filter((f) => f && (Array.isArray(f.en) ? f.en.length : f.en.trim()));
  return LANGS.filter((l) =>
    used.some((f) => {
      const v = f![l];
      return v === undefined || (Array.isArray(v) ? v.length === 0 : v.trim() === '');
    }),
  );
}

/** "Batch data lake (S3 → Athena)!" → "batch-data-lake-s3-athena" */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
}

export const today = () => new Date().toISOString().slice(0, 10);
