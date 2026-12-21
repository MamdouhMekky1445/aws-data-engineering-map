import { useMemo, useState } from 'react';
import type { Lang, Project, ProjectKind, ProjectStep, Service } from '../../types';
import { categories } from '../../lib/data';
import { BASE } from '../../lib/router';
import { cleanText, compact, missingLangs, setText, slugify, today } from './edit';
import { saveBinaryFile } from './github';
import type { SaveFn } from './AdminApp';
import {
  ErrorText,
  Field,
  LangTabs,
  Panel,
  ProblemCount,
  SaveBar,
  StatusChip,
  btnPrimary,
  btnSecondary,
  fieldClass,
  labelClass,
  invalidGroup,
  langProps,
  useProblems,
} from './ui';

const KINDS: [ProjectKind, string][] = [
  ['pipeline', 'Pipeline'],
  ['case-study', 'Case study'],
  ['project', 'Project'],
];
const kindLabel = Object.fromEntries(KINDS) as Record<ProjectKind, string>;
const MAX_DIAGRAM = 1024 * 1024;

export function ProjectsTab({
  projects,
  services,
  save,
  busy,
  token,
}: {
  projects: Project[];
  services: Service[];
  save: SaveFn;
  busy: boolean;
  token: string;
}) {
  const [filter, setFilter] = useState<ProjectKind | 'all'>('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [newKey, setNewKey] = useState(0);
  const rows = projects.filter((p) => filter === 'all' || p.kind === filter);
  const current = projects.find((p) => p.id === editing);

  return (
    <div className="flex flex-wrap items-start gap-6">
      <Panel className="flex max-w-full flex-[1_1_320px] flex-col gap-3 lg:max-w-[400px]">
        <h1 className="font-display text-xl font-bold">Projects</h1>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-1 rounded-xl bg-chip p-1">
          {([['all', 'All'], ...KINDS] as [ProjectKind | 'all', string][]).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
              className={`min-h-9 flex-1 cursor-pointer rounded-lg px-2.5 text-[13px] font-semibold whitespace-nowrap ${
                filter === k ? 'bg-white shadow-[0_1px_3px_rgba(15,27,45,.12)]' : 'text-ink-2'
              }`}
            >
              {label === 'All' ? 'All' : `${label}s`}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing('new');
            setNewKey((k) => k + 1);
          }}
          className={btnSecondary}
        >
          + New project
        </button>
        <ul className="flex max-h-[55vh] flex-col gap-1.5 overflow-y-auto">
          {rows.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-current={p.id === editing ? 'true' : undefined}
                onClick={() => setEditing(p.id)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-start ${
                  p.id === editing
                    ? 'border-[#0E9F8A] bg-[#F0FAF7]'
                    : 'border-[#EEF1F5] bg-white hover:bg-chip'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{p.title.en}</span>
                  <span className="block text-xs text-muted">{kindLabel[p.kind]}</span>
                </span>
                <StatusChip status={p.status} />
              </button>
            </li>
          ))}
          {rows.length === 0 && <li className="p-3 text-sm text-muted">No projects yet.</li>}
        </ul>
      </Panel>
      <div className="min-w-0 flex-[999_1_520px]">
        {editing === 'new' ? (
          <ProjectEditor
            key={`new-${newKey}`}
            services={services}
            save={save}
            busy={busy}
            token={token}
            takenSlugs={projects.map((p) => p.slug)}
            onSaved={(id) => setEditing(id)}
          />
        ) : current ? (
          <ProjectEditor
            key={current.id}
            project={current}
            services={services}
            save={save}
            busy={busy}
            token={token}
            takenSlugs={projects.filter((p) => p.id !== current.id).map((p) => p.slug)}
            onSaved={() => {}}
          />
        ) : (
          <Panel>
            <p className="text-muted">Pick a project, or add a new one.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}

const blank = (): Project => ({
  id: '',
  slug: '',
  kind: 'pipeline',
  status: 'locked',
  title: { en: '' },
  services: [],
  steps: [],
});

/** Cleans a project for saving: empty texts, steps and links are dropped. */
export function cleanProject(p: Project): Project {
  const steps = (p.steps ?? [])
    .map((s) => ({ title: cleanText(s.title), body: cleanText(s.body) }))
    .filter((s) => s.title || s.body)
    .map((s) => ({ title: s.title ?? { en: '' }, body: s.body ?? { en: '' } }));
  return compact({
    ...p,
    title: cleanText(p.title) ?? { en: '' },
    summary: cleanText(p.summary),
    result: cleanText(p.result),
    steps: steps.length ? steps : undefined,
    linkedinUrl: p.linkedinUrl?.trim() || undefined,
    publishDate: p.publishDate || undefined,
    diagram: p.diagram || undefined,
  });
}

function ProjectEditor({
  project,
  services,
  save,
  busy,
  token,
  takenSlugs,
  onSaved,
}: {
  project?: Project;
  services: Service[];
  save: SaveFn;
  busy: boolean;
  token: string;
  takenSlugs: string[];
  onSaved: (id: string) => void;
}) {
  const [p, setP] = useState<Project>(() => project ?? blank());
  const [lang, setLang] = useState<Lang>('en');
  const [slugTouched, setSlugTouched] = useState(!!project);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [toAdd, setToAdd] = useState('');
  const set = (patch: Partial<Project>) => setP((x) => ({ ...x, ...patch }));
  const isNew = !project;
  const wasPublished = project?.status === 'published';
  const uid = project?.id ?? 'new';
  const byId = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);
  const steps = p.steps ?? [];
  const slugTaken = takenSlugs.includes(p.slug);
  const pr = useProblems(setLang);
  const err = pr.errorFor;
  const here = (base: string) => (lang === 'en' ? [base, `${base}.en*`] : [`${base}.${lang}*`]);
  const red = (e?: string) => (e ? 'border-[#DC2626] ring-1 ring-[#DC2626]' : '');

  const setTitleEn = (value: string) =>
    set({ title: setText(p.title, 'en', value), ...(slugTouched ? {} : { slug: slugify(value) }) });

  // ---- service chain ----
  const move = <T,>(list: T[], i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= list.length) return list;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };

  // ---- steps ----
  const setStep = (i: number, key: keyof ProjectStep, value: string) =>
    set({
      steps: steps.map((s, k) => (k === i ? { ...s, [key]: setText(s[key], lang, value) } : s)),
    });

  function pickFile(f: File | undefined) {
    setFileError(null);
    if (!f) return setFile(null);
    if (!/\.(png|svg)$/i.test(f.name)) return setFileError('Use a PNG or SVG image.');
    if (f.size > MAX_DIAGRAM) return setFileError('The image must be 1 MB or smaller.');
    setFile(f);
  }

  async function commit(status: Project['status'], verb: string) {
    const id = p.id || p.slug;
    let next: Project = { ...p, id, status };
    if (status === 'published' && !next.publishDate) next.publishDate = today();
    if (file) {
      // Upload the image first, so the data never points to a file that isn't there.
      const ext = file.name.toLowerCase().endsWith('.svg') ? 'svg' : 'png';
      const path = `diagrams/${p.slug}.${ext}`;
      setUploading(true);
      try {
        await saveBinaryFile(
          token,
          `public/${path}`,
          new Uint8Array(await file.arrayBuffer()),
          `diagram: ${p.slug}`,
        );
      } catch (e) {
        setFileError(e instanceof Error ? e.message : String(e));
        setUploading(false);
        return;
      }
      setUploading(false);
      next = { ...next, diagram: path };
    }
    const clean = cleanProject(next);
    const title = clean.title.en || p.slug;
    const { ok, problems } = await save(
      'projects',
      (list) =>
        list.some((x) => x.id === id)
          ? list.map((x) => (x.id === id ? clean : x))
          : [...list, clean],
      `${verb} "${title}"`,
      id,
    );
    pr.show(problems);
    if (ok) {
      setP(clean);
      setFile(null);
      onSaved(id);
    }
  }

  const textFields = [p.title, p.summary, p.result, ...steps.flatMap((s) => [s.title, s.body])];
  const canSave = !!p.slug && !!p.title.en.trim() && !slugTaken && !busy && !uploading;

  return (
    <Panel reveal innerRef={pr.ref} onInput={pr.onInput} className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="min-w-0 flex-1 font-display text-[22px] font-bold">
          {isNew ? 'New project' : p.title.en || 'Edit project'}
        </h2>
        <StatusChip status={project?.status ?? 'locked'} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${uid}-kind`} label="Kind">
          <select
            id={`${uid}-kind`}
            value={p.kind}
            onChange={(e) => set({ kind: e.target.value as ProjectKind })}
            className={fieldClass}
          >
            {KINDS.map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id={`${uid}-slug`}
          label="Page address"
          field="slug"
          error={err('slug')}
          hint={
            wasPublished
              ? 'Locked: links already shared on LinkedIn use this address.'
              : slugTaken
                ? 'Another project already uses this address.'
                : `${BASE}projects/${p.slug || '…'}/`
          }
        >
          <input
            id={`${uid}-slug`}
            value={p.slug}
            disabled={wasPublished}
            onChange={(e) => {
              setSlugTouched(true);
              set({ slug: slugify(e.target.value) });
            }}
            className={fieldClass}
          />
        </Field>
      </div>

      <LangTabs value={lang} onChange={setLang} missing={missingLangs(textFields)} />
      <div role="tabpanel" className="flex flex-col gap-4">
        <Field
          id={`${uid}-t-${lang}`}
          label="Title"
          field={here('title').join(' ')}
          error={err(...here('title'))}
        >
          <input
            id={`${uid}-t-${lang}`}
            value={p.title[lang] ?? ''}
            onChange={(e) =>
              lang === 'en'
                ? setTitleEn(e.target.value)
                : set({ title: setText(p.title, lang, e.target.value) })
            }
            {...langProps(lang)}
          />
        </Field>
        <Field
          id={`${uid}-s-${lang}`}
          label="Summary (one line)"
          field={here('summary').join(' ')}
          error={err(...here('summary'))}
        >
          <textarea
            id={`${uid}-s-${lang}`}
            rows={2}
            value={p.summary?.[lang] ?? ''}
            onChange={(e) => set({ summary: setText(p.summary, lang, e.target.value) })}
            {...langProps(lang)}
          />
        </Field>

        <fieldset
          className={`flex flex-col gap-3 ${invalidGroup(err('steps'))}`}
          data-field="steps"
          data-invalid={err('steps') ? '' : undefined}
        >
          <legend className={labelClass}>How it works · 3 to 6 steps</legend>
          <ErrorText id={`${uid}-steps-err`}>{err('steps')}</ErrorText>
          {steps.map((s, i) => {
            const te = err(
              `steps.${i}.title.${lang}`,
              ...(lang === 'en' ? [`steps.${i}.title`, `steps.${i}`] : []),
            );
            const be = err(
              `steps.${i}.body.${lang}`,
              ...(lang === 'en' ? [`steps.${i}.body`] : []),
            );
            return (
              <div key={i} className="flex gap-3 rounded-xl border border-line p-3">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-ink font-display font-bold text-[#5EE0C8]"
                >
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <label htmlFor={`${uid}-st${i}-${lang}`} className="sr-only">
                    Step {i + 1} title
                  </label>
                  <div data-field={`steps.${i}.title.${lang} steps.${i}.title steps.${i}`}>
                    <input
                      id={`${uid}-st${i}-${lang}`}
                      placeholder={`Step ${i + 1} title`}
                      value={s.title[lang] ?? ''}
                      onChange={(e) => setStep(i, 'title', e.target.value)}
                      aria-invalid={te ? true : undefined}
                      aria-describedby={te ? `${uid}-st${i}-err` : undefined}
                      {...langProps(lang)}
                      className={`${langProps(lang).className} ${red(te)}`}
                    />
                    <ErrorText id={`${uid}-st${i}-err`}>{te}</ErrorText>
                  </div>
                  <label htmlFor={`${uid}-sb${i}-${lang}`} className="sr-only">
                    Step {i + 1} text
                  </label>
                  <div data-field={`steps.${i}.body.${lang} steps.${i}.body`}>
                    <textarea
                      id={`${uid}-sb${i}-${lang}`}
                      rows={2}
                      placeholder="One or two sentences"
                      value={s.body[lang] ?? ''}
                      onChange={(e) => setStep(i, 'body', e.target.value)}
                      aria-invalid={be ? true : undefined}
                      aria-describedby={be ? `${uid}-sb${i}-err` : undefined}
                      {...langProps(lang)}
                      className={`${langProps(lang).className} ${red(be)}`}
                    />
                    <ErrorText id={`${uid}-sb${i}-err`}>{be}</ErrorText>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => set({ steps: move(steps, i, -1) })}
                      disabled={i === 0}
                      className={`${btnSecondary} min-h-9 px-3`}
                      aria-label={`Move step ${i + 1} up`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => set({ steps: move(steps, i, 1) })}
                      disabled={i === steps.length - 1}
                      className={`${btnSecondary} min-h-9 px-3`}
                      aria-label={`Move step ${i + 1} down`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => set({ steps: steps.filter((_, k) => k !== i) })}
                      className={`${btnSecondary} min-h-9 px-3`}
                    >
                      Remove step
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            disabled={steps.length >= 6}
            onClick={() => set({ steps: [...steps, { title: { en: '' }, body: { en: '' } }] })}
            className={`${btnSecondary} self-start`}
          >
            + Add step
          </button>
        </fieldset>

        <Field
          id={`${uid}-r-${lang}`}
          label="Result / key takeaway (optional)"
          field={here('result').join(' ')}
          error={err(...here('result'))}
        >
          <textarea
            id={`${uid}-r-${lang}`}
            rows={2}
            value={p.result?.[lang] ?? ''}
            onChange={(e) => set({ result: setText(p.result, lang, e.target.value) })}
            {...langProps(lang)}
          />
        </Field>
      </div>

      <fieldset
        className={`flex flex-col gap-3 rounded-xl border border-line p-4 ${invalidGroup(err('services*'))}`}
        data-field="services*"
        data-invalid={err('services*') ? '' : undefined}
      >
        <legend className="px-1 text-[13px] font-semibold text-ink-2">
          Service chain (in the order data flows)
        </legend>
        <ErrorText id={`${uid}-chain-err`}>{err('services*')}</ErrorText>
        <ol className="flex flex-wrap items-center gap-2">
          {p.services.map((id, i) => (
            <li key={id} className="flex items-center gap-1.5">
              {i > 0 && (
                <span aria-hidden="true" className="text-muted">
                  →
                </span>
              )}
              <span className="flex items-center gap-1 rounded-[10px] border border-[#D3E6F3] bg-[#F2F8FC] py-1 ps-3 pe-1 text-sm font-semibold">
                {byId.get(id)?.name ?? id}
                <button
                  type="button"
                  onClick={() => set({ services: move(p.services, i, -1) })}
                  disabled={i === 0}
                  aria-label={`Move ${byId.get(id)?.name} earlier`}
                  className="cursor-pointer rounded-md px-1.5 text-muted hover:bg-white disabled:opacity-30"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => set({ services: move(p.services, i, 1) })}
                  disabled={i === p.services.length - 1}
                  aria-label={`Move ${byId.get(id)?.name} later`}
                  className="cursor-pointer rounded-md px-1.5 text-muted hover:bg-white disabled:opacity-30"
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() => set({ services: p.services.filter((x) => x !== id) })}
                  aria-label={`Remove ${byId.get(id)?.name}`}
                  className="cursor-pointer rounded-md px-1.5 text-muted hover:bg-white"
                >
                  ×
                </button>
              </span>
            </li>
          ))}
          {p.services.length === 0 && <li className="text-sm text-muted">No services yet.</li>}
        </ol>
        <div className="flex flex-wrap gap-2">
          <label htmlFor={`${uid}-add`} className="sr-only">
            Service to add
          </label>
          <select
            id={`${uid}-add`}
            value={toAdd}
            onChange={(e) => setToAdd(e.target.value)}
            className={`${fieldClass} flex-[1_1_220px]`}
          >
            <option value="">Choose a service…</option>
            {categories.map((c) => (
              <optgroup key={c.id} label={c.title.en}>
                {services
                  .filter((s) => s.category === c.id && !p.services.includes(s.id))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <button
            type="button"
            disabled={!toAdd}
            onClick={() => {
              set({ services: [...p.services, toAdd] });
              setToAdd('');
            }}
            className={btnSecondary}
          >
            Add to chain
          </button>
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`${uid}-li`}
          label="LinkedIn post URL"
          hint="The link to your post (not your profile). Required to publish."
          field="linkedinUrl"
          error={err('linkedinUrl')}
        >
          <input
            id={`${uid}-li`}
            type="url"
            value={p.linkedinUrl ?? ''}
            onChange={(e) => set({ linkedinUrl: e.target.value })}
            placeholder="https://www.linkedin.com/posts/…"
            className={fieldClass}
          />
        </Field>
        <Field
          id={`${uid}-date`}
          label="Publish date"
          field="publishDate"
          error={err('publishDate')}
          hint="Filled with today when you publish, if empty."
        >
          <input
            id={`${uid}-date`}
            type="date"
            value={p.publishDate ?? ''}
            onChange={(e) => set({ publishDate: e.target.value })}
            className={fieldClass}
          />
        </Field>
      </div>
      <Field
        id={`${uid}-diagram`}
        label="Architecture diagram (PNG or SVG, max 1 MB, optional)"
        field="diagram"
        error={err('diagram')}
        hint={
          file
            ? `Will upload ${file.name} on save.`
            : p.diagram
              ? `Current: public/${p.diagram}. Choose a file to replace it.`
              : 'Without an image, the page draws the service chain as boxes.'
        }
      >
        <input
          id={`${uid}-diagram`}
          type="file"
          accept=".png,.svg,image/png,image/svg+xml"
          disabled={!p.slug}
          onChange={(e) => pickFile(e.target.files?.[0])}
          className="block w-full text-sm file:me-3 file:min-h-10 file:cursor-pointer file:rounded-[10px] file:border file:border-[#D3DCE6] file:bg-white file:px-3 file:font-semibold"
        />
      </Field>
      {fileError && (
        <p role="alert" className="-mt-2 text-sm text-[#B91C1C]">
          {fileError}
        </p>
      )}

      <SaveBar
        note={
          <>
            Saving commits <b>data/projects.json</b> (and the image, if chosen) to GitHub.
            <ProblemCount count={pr.count} />
          </>
        }
      >
        {wasPublished ? (
          <>
            <button
              type="button"
              disabled={!canSave}
              onClick={() => commit('locked', 'unpublish project')}
              className={btnSecondary}
            >
              Move back to locked
            </button>
            <button
              type="button"
              disabled={!canSave}
              onClick={() => commit('published', 'update project')}
              className={btnPrimary}
            >
              {busy || uploading ? 'Saving…' : 'Save changes'}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={!canSave}
              onClick={() => commit('locked', 'project draft')}
              className={btnSecondary}
            >
              Save draft
            </button>
            <button
              type="button"
              disabled={!canSave}
              onClick={() => commit('published', 'publish project')}
              className={btnPrimary}
            >
              {busy || uploading ? 'Saving…' : 'Publish & unlock'}
            </button>
          </>
        )}
      </SaveBar>
    </Panel>
  );
}
