import { useMemo, useState } from 'react';
import type { Difficulty, Lang, Localized, QuizBank, QuizQuestion, Service } from '../../types';
import { categories } from '../../lib/data';
import { LANGS, LANG_LABEL, cleanText, compact, setText } from './edit';
import type { SaveFn } from './AdminApp';
import {
  Field,
  LangTabs,
  Panel,
  ErrorText,
  ProblemCount,
  SaveBar,
  invalidGroup,
  useProblems,
  StatusChip,
  btnDanger,
  btnPrimary,
  btnSecondary,
  fieldClass,
  labelClass,
  langProps,
} from './ui';

/** Is this language fully written for the question (text, 4 answers, explanation)? */
function hasLang(q: QuizQuestion, l: Lang): boolean {
  return !!q.question[l]?.trim() && (q.options[l]?.length ?? 0) === 4 && !!q.explanation[l]?.trim();
}

export function QuizTab({
  bank,
  services,
  save,
  busy,
}: {
  bank: QuizBank;
  services: Service[];
  save: SaveFn;
  busy: boolean;
}) {
  const [region, setRegion] = useState(categories[0].id);
  const [editing, setEditing] = useState<string | null>(null); // question id, or "new"
  const [newKey, setNewKey] = useState(0);
  const list = bank[region] ?? [];
  const regionServices = useMemo(
    () => services.filter((s) => s.category === region),
    [services, region],
  );
  const name = new Map(services.map((s) => [s.id, s.name]));
  const current = list.find((q) => q.id === editing);

  return (
    <div className="flex flex-wrap items-start gap-6">
      <Panel className="flex max-w-full flex-[1_1_320px] flex-col gap-3 lg:max-w-[400px]">
        <h1 className="font-display text-xl font-bold">Quiz questions</h1>
        <label htmlFor="quiz-region" className={labelClass}>
          Region
        </label>
        <select
          id="quiz-region"
          value={region}
          onChange={(e) => {
            setRegion(e.target.value);
            setEditing(null);
          }}
          className={fieldClass}
        >
          {categories.map((c) => {
            const qs = bank[c.id] ?? [];
            return (
              <option key={c.id} value={c.id}>
                {c.title.en} ({qs.filter((q) => q.status === 'live').length} live / {qs.length})
              </option>
            );
          })}
        </select>
        <button
          type="button"
          onClick={() => {
            setEditing('new');
            setNewKey((k) => k + 1);
          }}
          className={btnSecondary}
        >
          + New question
        </button>
        <ul className="flex max-h-[55vh] flex-col gap-1.5 overflow-y-auto">
          {list.map((q) => (
            <li key={q.id}>
              <button
                type="button"
                aria-current={q.id === editing ? 'true' : undefined}
                onClick={() => setEditing(q.id)}
                className={`flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border p-3 text-start ${
                  q.id === editing
                    ? 'border-[#0E9F8A] bg-[#F0FAF7]'
                    : 'border-[#EEF1F5] bg-white hover:bg-chip'
                }`}
              >
                <span className="line-clamp-2 text-sm font-semibold">{q.question.en}</span>
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  {name.get(q.serviceId)}
                  {LANGS.map((l) => (
                    <span
                      key={l}
                      title={hasLang(q, l) ? 'Translated' : 'Not translated yet'}
                      className={`rounded px-1.5 py-0.5 font-semibold ${hasLang(q, l) ? 'bg-[#D5F2EC] text-[#0A5C50]' : 'bg-[#FFF1D6] text-[#8A5300]'}`}
                    >
                      {LANG_LABEL[l]}
                      <span className="sr-only">{hasLang(q, l) ? ' done' : ' missing'}</span>
                    </span>
                  ))}
                  <span className="ms-auto">
                    <StatusChip status={q.status} />
                  </span>
                </span>
              </button>
            </li>
          ))}
          {list.length === 0 && (
            <li className="p-3 text-sm text-muted">No questions in this region yet.</li>
          )}
        </ul>
      </Panel>
      <div className="min-w-0 flex-[999_1_520px]">
        {editing === 'new' ? (
          <QuestionEditor
            key={`new-${newKey}`}
            region={region}
            services={regionServices}
            save={save}
            busy={busy}
            onSaved={(id) => setEditing(id)}
            onDeleted={() => setEditing(null)}
          />
        ) : current ? (
          <QuestionEditor
            key={current.id}
            region={region}
            question={current}
            services={regionServices}
            save={save}
            busy={busy}
            onSaved={() => {}}
            onDeleted={() => setEditing(null)}
          />
        ) : (
          <Panel>
            <p className="text-muted">Pick a question, or add a new one.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}

const blank = (serviceId: string): QuizQuestion => ({
  id: '',
  serviceId,
  difficulty: 'medium',
  status: 'draft',
  question: { en: '' },
  options: { en: ['', '', '', ''] },
  answerIndex: 0,
  explanation: { en: '' },
});

/** Cleans a question for saving: empty translations and an empty flashcard are dropped. */
export function cleanQuestion(q: QuizQuestion): QuizQuestion {
  const options: QuizQuestion['options'] = { en: (q.options.en ?? []).map((o) => o.trim()) };
  for (const l of ['es', 'ar'] as const) {
    const list = (q.options[l] ?? []).map((o) => o.trim());
    if (list.some(Boolean)) options[l] = list; // partly filled → the check will point it out
  }
  const front = cleanText(q.flashcard?.front);
  const back = cleanText(q.flashcard?.back);
  return compact({
    ...q,
    question: cleanText(q.question) ?? { en: '' },
    explanation: cleanText(q.explanation) ?? { en: '' },
    options,
    flashcard: front || back ? { front: front ?? { en: '' }, back: back ?? { en: '' } } : undefined,
  });
}

function QuestionEditor({
  region,
  question,
  services,
  save,
  busy,
  onSaved,
  onDeleted,
}: {
  region: string;
  question?: QuizQuestion;
  services: Service[];
  save: SaveFn;
  busy: boolean;
  onSaved: (id: string) => void;
  onDeleted: () => void;
}) {
  const [q, setQ] = useState<QuizQuestion>(() => question ?? blank(services[0]?.id ?? ''));
  const [lang, setLang] = useState<Lang>('en');
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (patch: Partial<QuizQuestion>) => setQ((x) => ({ ...x, ...patch }));
  const svc = services.find((s) => s.id === q.serviceId);
  const isNew = !question;
  const uid = question?.id ?? 'new';

  const options = q.options[lang] ?? ['', '', '', ''];
  const setOption = (i: number, value: string) => {
    const next = [...options];
    next[i] = value;
    set({ options: { ...q.options, [lang]: next } });
  };
  const setLoc = (key: 'question' | 'explanation', value: string) =>
    set({ [key]: setText(q[key], lang, value) } as Partial<QuizQuestion>);
  const setCard = (side: 'front' | 'back', value: string) => {
    const card = q.flashcard ?? { front: { en: '' }, back: { en: '' } };
    set({ flashcard: { ...card, [side]: setText(card[side], lang, value) } });
  };

  const pr = useProblems(setLang);
  const err = pr.errorFor;
  const here = (base: string) => (lang === 'en' ? [base, `${base}.en*`] : [`${base}.${lang}*`]);

  async function onSave() {
    const id = q.id || `${q.serviceId}-${Date.now().toString(36)}`;
    const clean = cleanQuestion({ ...q, id });
    const verb = isNew ? 'add' : 'update';
    const { ok, problems } = await save(
      'quizzes',
      (bank) => {
        const list = bank[region] ?? [];
        const next = isNew ? [...list, clean] : list.map((x) => (x.id === id ? clean : x));
        return { ...bank, [region]: next };
      },
      `quiz: ${verb} question on ${svc?.name ?? q.serviceId}`,
      id,
    );
    pr.show(problems);
    if (ok) {
      setQ(clean);
      onSaved(id);
    }
  }

  async function onDelete() {
    const { ok } = await save(
      'quizzes',
      (bank) => ({ ...bank, [region]: (bank[region] ?? []).filter((x) => x.id !== q.id) }),
      `quiz: delete question on ${svc?.name ?? q.serviceId}`,
      q.id,
    );
    if (ok) onDeleted();
  }

  const missing = LANGS.filter((l) => !hasLang(q, l));
  const optsErr = err(`options.${lang}`, ...(lang === 'en' ? ['options'] : []));

  return (
    <Panel reveal innerRef={pr.ref} onInput={pr.onInput} className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="min-w-0 flex-1 font-display text-[22px] font-bold">
          {isNew ? 'New question' : 'Edit question'}
        </h2>
        <StatusChip status={q.status} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id={`${uid}-svc`} label="Service" field="serviceId" error={err('serviceId')}>
          <select
            id={`${uid}-svc`}
            value={q.serviceId}
            onChange={(e) => set({ serviceId: e.target.value })}
            className={fieldClass}
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.status === 'locked' ? ' (locked)' : ''}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${uid}-diff`} label="Difficulty">
          <select
            id={`${uid}-diff`}
            value={q.difficulty}
            onChange={(e) => set({ difficulty: e.target.value as Difficulty })}
            className={fieldClass}
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </Field>
        <Field id={`${uid}-status`} label="Status">
          <select
            id={`${uid}-status`}
            value={q.status}
            onChange={(e) => set({ status: e.target.value as QuizQuestion['status'] })}
            className={fieldClass}
          >
            <option value="draft">Draft (hidden)</option>
            <option value="live">Live</option>
          </select>
        </Field>
      </div>
      {svc?.status === 'locked' && q.status === 'live' && (
        <p className="rounded-xl bg-[#FFF6E5] p-3 text-sm text-[#8A5300]">
          {svc.name} is still locked, so this question stays hidden until you publish it.
        </p>
      )}

      <LangTabs value={lang} onChange={setLang} missing={missing} />
      <div role="tabpanel" className="flex flex-col gap-4">
        <Field
          id={`${uid}-q-${lang}`}
          label="Question"
          field={here('question').join(' ')}
          error={err(...here('question'))}
        >
          <textarea
            id={`${uid}-q-${lang}`}
            rows={2}
            value={q.question[lang] ?? ''}
            onChange={(e) => setLoc('question', e.target.value)}
            {...langProps(lang)}
          />
        </Field>
        <fieldset
          className={`flex flex-col gap-2 ${invalidGroup(optsErr)}`}
          data-field={`options.${lang}${lang === 'en' ? ' options' : ''}`}
        >
          <legend className={labelClass}>
            Four answers · pick the correct one (same in every language)
          </legend>
          <ErrorText id={`${uid}-opts-err`}>{optsErr}</ErrorText>
          {[0, 1, 2, 3].map((i) => {
            const e = err(`options.${lang}.${i}`);
            return (
              <div
                key={i}
                data-field={`options.${lang}.${i}`}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="radio"
                  name={`${uid}-correct`}
                  checked={q.answerIndex === i}
                  onChange={() => set({ answerIndex: i })}
                  aria-label={`Answer ${'ABCD'[i]} is correct`}
                  className="h-5 w-5 shrink-0 accent-[#0E9F8A]"
                />
                <label
                  htmlFor={`${uid}-o${i}-${lang}`}
                  className="w-5 text-sm font-bold text-muted"
                >
                  {'ABCD'[i]}
                </label>
                <input
                  id={`${uid}-o${i}-${lang}`}
                  value={options[i] ?? ''}
                  onChange={(ev) => setOption(i, ev.target.value)}
                  aria-invalid={e ? true : undefined}
                  aria-describedby={e ? `${uid}-o${i}-err` : undefined}
                  {...langProps(lang)}
                  className={`${langProps(lang).className} min-w-0 flex-1 ${e ? 'border-[#DC2626] ring-1 ring-[#DC2626]' : ''}`}
                />
                {e && (
                  <div className="basis-full ps-14">
                    <ErrorText id={`${uid}-o${i}-err`}>{e}</ErrorText>
                  </div>
                )}
              </div>
            );
          })}
        </fieldset>
        <Field
          id={`${uid}-ex-${lang}`}
          label="Explanation (shown after answering)"
          field={here('explanation').join(' ')}
          error={err(...here('explanation'))}
        >
          <textarea
            id={`${uid}-ex-${lang}`}
            rows={2}
            value={q.explanation[lang] ?? ''}
            onChange={(e) => setLoc('explanation', e.target.value)}
            {...langProps(lang)}
          />
        </Field>
        <details className="rounded-xl border border-line p-3" open={!!q.flashcard}>
          <summary className="cursor-pointer text-[13px] font-semibold text-ink-2">
            Flashcard (optional)
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field
              id={`${uid}-ff-${lang}`}
              label="Front"
              field={here('flashcard.front').join(' ')}
              error={err(...here('flashcard.front'))}
            >
              <input
                id={`${uid}-ff-${lang}`}
                value={q.flashcard?.front[lang] ?? ''}
                onChange={(e) => setCard('front', e.target.value)}
                {...langProps(lang)}
              />
            </Field>
            <Field
              id={`${uid}-fb-${lang}`}
              label="Back"
              field={here('flashcard.back').join(' ')}
              error={err(...here('flashcard.back'))}
            >
              <input
                id={`${uid}-fb-${lang}`}
                value={q.flashcard?.back[lang] ?? ''}
                onChange={(e) => setCard('back', e.target.value)}
                {...langProps(lang)}
              />
            </Field>
          </div>
        </details>
      </div>

      {preview && <QuestionPreview q={q} lang={lang} />}

      <SaveBar
        note={
          <>
            Saving commits <b>data/quizzes.json</b> to GitHub.
            <ProblemCount count={pr.count} />
          </>
        }
      >
        {!isNew &&
          (confirmDelete ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className={btnSecondary}
              >
                Keep it
              </button>
              <button type="button" disabled={busy} onClick={onDelete} className={btnDanger}>
                Yes, delete
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className={btnDanger}>
              Delete
            </button>
          ))}
        <button
          type="button"
          aria-pressed={preview}
          onClick={() => setPreview(!preview)}
          className={btnSecondary}
        >
          {preview ? 'Hide preview' : 'Preview'}
        </button>
        <button
          type="button"
          disabled={busy || !q.serviceId}
          onClick={onSave}
          className={btnPrimary}
        >
          {busy ? 'Saving…' : 'Save'}
        </button>
      </SaveBar>
    </Panel>
  );
}

function QuestionPreview({ q, lang }: { q: QuizQuestion; lang: Lang }) {
  const text = (f: Localized) => f[lang]?.trim() || f.en;
  const opts = q.options[lang]?.some(Boolean) ? q.options[lang]! : q.options.en;
  return (
    <section
      aria-label="Preview"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      lang={lang}
      className="flex flex-col gap-2.5 rounded-2xl border-2 border-dashed border-[#C9D6E3] p-4"
    >
      <p className="text-xs font-bold tracking-[.06em] text-muted uppercase">
        Preview · as visitors see it
      </p>
      <p className="font-display text-lg font-bold">{text(q.question)}</p>
      <ol className="flex flex-col gap-1.5">
        {opts.map((o, i) => (
          <li
            key={i}
            className={`rounded-xl border-2 px-3 py-2 text-sm ${i === q.answerIndex ? 'border-[#0E9F8A] bg-[#E7F7F3]' : 'border-line'}`}
          >
            <b className="me-2">{'ABCD'[i]}</b>
            {o || '…'}
          </li>
        ))}
      </ol>
      <p className="text-sm text-ink-2">{text(q.explanation)}</p>
    </section>
  );
}
