import { useMemo, useState } from 'react';
import type { Equivalent, Lang, Service } from '../../types';
import { categories } from '../../lib/data';
import { cleanList, cleanText, compact, missingLangs, setLines, setText, today } from './edit';
import type { SaveFn } from './AdminApp';
import {
  Field,
  LangTabs,
  Panel,
  ProblemCount,
  SaveBar,
  useProblems,
  StatusChip,
  btnPrimary,
  btnSecondary,
  fieldClass,
  langProps,
} from './ui';

const catTitle = new Map(categories.map((c) => [c.id, c.title.en]));

export function ServicesTab({
  services,
  save,
  busy,
}: {
  services: Service[];
  save: SaveFn;
  busy: boolean;
}) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');
  const [status, setStatus] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      services.filter(
        (s) =>
          (cat === 'all' || s.category === cat) &&
          (status === 'all' || s.status === status) &&
          s.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [services, cat, status, query],
  );
  const published = services.filter((s) => s.status === 'published').length;
  const selected = services.find((s) => s.id === selectedId);

  return (
    <div className="flex flex-wrap items-start gap-6">
      <Panel className="flex max-w-full flex-[1_1_320px] flex-col gap-3 lg:max-w-[400px]">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-xl font-bold">Services</h1>
          <span className="text-[13px] text-muted">
            {published} published · {services.length - published} locked
          </span>
        </div>
        <label htmlFor="svc-q" className="sr-only">
          Search services
        </label>
        <input
          id="svc-q"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search services…"
          className={fieldClass}
        />
        <div className="flex gap-2">
          <select
            aria-label="Category"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className={fieldClass}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title.en}
              </option>
            ))}
          </select>
          <select
            aria-label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={fieldClass}
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="locked">Locked</option>
          </select>
        </div>
        <ul className="flex max-h-[60vh] flex-col gap-1.5 overflow-y-auto">
          {rows.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                aria-current={s.id === selectedId ? 'true' : undefined}
                onClick={() => setSelectedId(s.id)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-start ${
                  s.id === selectedId
                    ? 'border-[#0E9F8A] bg-[#F0FAF7]'
                    : 'border-[#EEF1F5] bg-white hover:bg-chip'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{s.name}</span>
                  <span className="block text-xs text-muted">{catTitle.get(s.category)}</span>
                </span>
                <StatusChip status={s.status} />
              </button>
            </li>
          ))}
          {rows.length === 0 && <li className="p-3 text-sm text-muted">No services match.</li>}
        </ul>
      </Panel>
      <div className="min-w-0 flex-[999_1_520px]">
        {selected ? (
          <ServiceEditor key={selected.id} service={selected} save={save} busy={busy} />
        ) : (
          <Panel>
            <p className="text-muted">Pick a service on the left to edit or publish it.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}

type Draft = Pick<
  Service,
  | 'linkedinUrl'
  | 'publishDate'
  | 'docsUrl'
  | 'summary'
  | 'useCases'
  | 'fact'
  | 'examTip'
  | 'equivalents'
>;

const pickDraft = (s: Service): Draft => ({
  linkedinUrl: s.linkedinUrl,
  publishDate: s.publishDate,
  docsUrl: s.docsUrl,
  summary: s.summary,
  useCases: s.useCases,
  fact: s.fact,
  examTip: s.examTip,
  equivalents: s.equivalents,
});

function cleanEquivalent(e: Equivalent | undefined): Equivalent | undefined {
  const name = e?.name.trim() ?? '';
  const url = e?.url?.trim() || undefined;
  // Both empty: nothing to save. A link without a name is kept so the check can flag it.
  if (!name && !url) return undefined;
  return compact({ name, url });
}

/** The editable part of a service, cleaned up for saving (empty fields removed). */
function cleanDraft(d: Draft): Draft {
  const azure = cleanEquivalent(d.equivalents?.azure);
  const gcp = cleanEquivalent(d.equivalents?.gcp);
  return {
    linkedinUrl: d.linkedinUrl?.trim() || undefined,
    publishDate: d.publishDate || undefined,
    docsUrl: d.docsUrl?.trim() || undefined,
    summary: cleanText(d.summary),
    useCases: cleanList(d.useCases),
    fact: cleanText(d.fact),
    examTip: cleanText(d.examTip),
    equivalents: azure || gcp ? compact({ azure, gcp }) : undefined,
  };
}

/** Applies the edited fields onto the service as it is on GitHub right now. */
export function applyServiceEdit(
  list: Service[],
  id: string,
  draft: Draft,
  status: Service['status'],
): Service[] {
  const fields = cleanDraft(draft);
  return list.map((s) => {
    if (s.id !== id) return s;
    const merged = { ...s, status, ...fields };
    for (const k of Object.keys(fields) as (keyof Draft)[])
      if (fields[k] === undefined) delete merged[k];
    return merged;
  });
}

function ServiceEditor({ service, save, busy }: { service: Service; save: SaveFn; busy: boolean }) {
  const [lang, setLang] = useState<Lang>('en');
  const [d, setD] = useState<Draft>(() => pickDraft(service));
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const dirty = JSON.stringify(cleanDraft(d)) !== JSON.stringify(cleanDraft(pickDraft(service)));
  const isPublished = service.status === 'published';
  const id = service.id;

  const pr = useProblems(setLang);
  const err = pr.errorFor;

  const commit = async (status: Service['status'], verb: string) => {
    const draft = status === 'published' && !d.publishDate ? { ...d, publishDate: today() } : d;
    if (draft !== d) setD(draft);
    const r = await save(
      'services',
      (list) => applyServiceEdit(list, id, draft, status),
      `${verb}: ${service.name}`,
      id,
    );
    pr.show(r.problems);
  };
  // The English tab also shows problems about a whole field (e.g. "Summary is required").
  const here = (base: string) => (lang === 'en' ? [base, `${base}.en*`] : [`${base}.${lang}*`]);

  const eq = (side: 'azure' | 'gcp', patch: Partial<Equivalent>) =>
    set({
      equivalents: {
        ...d.equivalents,
        [side]: { name: '', ...d.equivalents?.[side], ...patch },
      },
    });

  return (
    <Panel reveal innerRef={pr.ref} onInput={pr.onInput} className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-muted">{catTitle.get(service.category)} · edit service</p>
          <h2 className="font-display text-[26px] font-bold">{service.name}</h2>
        </div>
        <StatusChip status={service.status} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`${id}-li`}
          label="LinkedIn post URL"
          hint="Required to publish. The link to your post (not your profile)."
          field="linkedinUrl"
          error={err('linkedinUrl')}
        >
          <input
            id={`${id}-li`}
            type="url"
            value={d.linkedinUrl ?? ''}
            onChange={(e) => set({ linkedinUrl: e.target.value })}
            placeholder="https://www.linkedin.com/posts/…"
            className={fieldClass}
          />
        </Field>
        <Field
          id={`${id}-date`}
          label="Publish date"
          hint="Filled with today when you publish, if empty."
          field="publishDate"
          error={err('publishDate')}
        >
          <input
            id={`${id}-date`}
            type="date"
            value={d.publishDate ?? ''}
            onChange={(e) => set({ publishDate: e.target.value })}
            className={fieldClass}
          />
        </Field>
      </div>
      <Field
        id={`${id}-docs`}
        label="AWS documentation URL (optional)"
        field="docsUrl"
        error={err('docsUrl')}
      >
        <input
          id={`${id}-docs`}
          type="url"
          value={d.docsUrl ?? ''}
          onChange={(e) => set({ docsUrl: e.target.value })}
          placeholder="https://docs.aws.amazon.com/…"
          className={fieldClass}
        />
      </Field>

      <LangTabs
        value={lang}
        onChange={setLang}
        missing={missingLangs([d.summary, d.useCases, d.fact, d.examTip])}
      />
      <div role="tabpanel" className="flex flex-col gap-4">
        <Field
          id={`${id}-sum-${lang}`}
          label="What it is (1–2 sentences)"
          field={here('summary').join(' ')}
          error={err(...here('summary'))}
        >
          <textarea
            id={`${id}-sum-${lang}`}
            rows={3}
            value={d.summary?.[lang] ?? ''}
            onChange={(e) => set({ summary: setText(d.summary, lang, e.target.value) })}
            {...langProps(lang)}
          />
        </Field>
        <Field
          id={`${id}-use-${lang}`}
          label="When to use it (one per line, 2–3 lines)"
          field={here('useCases').join(' ')}
          error={err(...here('useCases'))}
        >
          <textarea
            id={`${id}-use-${lang}`}
            rows={3}
            defaultValue={(d.useCases?.[lang] ?? []).join('\n')}
            key={`use-${lang}`}
            onChange={(e) => set({ useCases: setLines(d.useCases, lang, e.target.value) })}
            {...langProps(lang)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id={`${id}-fact-${lang}`}
            label="Did you know? (optional)"
            field={here('fact').join(' ')}
            error={err(...here('fact'))}
          >
            <textarea
              id={`${id}-fact-${lang}`}
              rows={2}
              value={d.fact?.[lang] ?? ''}
              onChange={(e) => set({ fact: setText(d.fact, lang, e.target.value) })}
              {...langProps(lang)}
            />
          </Field>
          <Field
            id={`${id}-tip-${lang}`}
            label="Exam tip (optional)"
            field={here('examTip').join(' ')}
            error={err(...here('examTip'))}
          >
            <textarea
              id={`${id}-tip-${lang}`}
              rows={2}
              value={d.examTip?.[lang] ?? ''}
              onChange={(e) => set({ examTip: setText(d.examTip, lang, e.target.value) })}
              {...langProps(lang)}
            />
          </Field>
        </div>
      </div>

      <fieldset className="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2">
        <legend className="px-1 text-[13px] font-semibold text-ink-2">
          Similar in other clouds (names stay in English; leave empty for “—”)
        </legend>
        {(
          [
            ['azure', 'Microsoft Azure', 'https://learn.microsoft.com/…'],
            ['gcp', 'Google Cloud', 'https://cloud.google.com/…'],
          ] as const
        ).map(([side, label, ph]) => (
          <div key={side} className="flex flex-col gap-2">
            <Field
              id={`${id}-${side}-n`}
              label={`${label}: service name`}
              field={`equivalents.${side}.name`}
              error={err(`equivalents.${side}.name`)}
            >
              <input
                id={`${id}-${side}-n`}
                value={d.equivalents?.[side]?.name ?? ''}
                onChange={(e) => eq(side, { name: e.target.value })}
                className={fieldClass}
              />
            </Field>
            <Field
              id={`${id}-${side}-u`}
              label={`${label}: docs link`}
              field={`equivalents.${side}.url`}
              error={err(`equivalents.${side}.url`)}
            >
              <input
                id={`${id}-${side}-u`}
                type="url"
                value={d.equivalents?.[side]?.url ?? ''}
                onChange={(e) => eq(side, { url: e.target.value })}
                placeholder={ph}
                className={fieldClass}
              />
            </Field>
          </div>
        ))}
      </fieldset>

      <SaveBar
        note={
          <>
            Saving commits <b>data/services.json</b> to GitHub.
            {dirty && !pr.count && (
              <span className="ms-1 font-semibold text-[#B45309]">Unsaved changes.</span>
            )}
            <ProblemCount count={pr.count} />
          </>
        }
      >
        {isPublished ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => commit('locked', 'unpublish')}
              className={btnSecondary}
            >
              Move back to locked
            </button>
            <button
              type="button"
              disabled={busy || !dirty}
              onClick={() => commit('published', 'update')}
              className={btnPrimary}
            >
              {busy ? 'Saving…' : 'Save changes'}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={busy || !dirty}
              onClick={() => commit('locked', 'draft')}
              className={btnSecondary}
            >
              Save draft
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => commit('published', 'publish')}
              className={btnPrimary}
            >
              {busy ? 'Saving…' : 'Publish & unlock'}
            </button>
          </>
        )}
      </SaveBar>
    </Panel>
  );
}
