import { useState, type FormEvent } from 'react';
import { REPO, checkRepo, saveToken } from './github';
import { Panel, btnPrimary, fieldClass, labelClass } from './ui';

const DOCS =
  'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token';

type Step = { label: string; state: 'todo' | 'ok' | 'bad' };

/** One-time setup: paste the fine-grained token, test it, keep it in this browser only. */
export function ConnectGitHub({ onConnected }: { onConnected: (token: string) => void }) {
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>([
    { label: 'Token accepted by GitHub', state: 'todo' },
    { label: `Repository ${REPO.owner}/${REPO.name} found`, state: 'todo' },
    { label: 'Token can save files (Contents: write)', state: 'todo' },
  ]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const mark = (states: Step['state'][]) =>
      setSteps((s) => s.map((x, i) => ({ ...x, state: states[i] })));
    try {
      const r = await checkRepo(token.trim());
      if (!r.canWrite) {
        mark(['ok', 'ok', 'bad']);
        setError('This token can read but not save. Give it Contents: Read and write.');
        return;
      }
      mark(['ok', 'ok', 'ok']);
      saveToken(token);
      onConnected(token.trim());
    } catch (err) {
      mark(['bad', 'todo', 'todo']);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[640px] px-4 py-10">
      <Panel className="flex flex-col gap-5">
        <div>
          <h1 className="font-display text-2xl font-bold">Connect GitHub</h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
            The admin saves your changes as commits to the repository. It needs a fine-grained token
            that can only touch this one repository.
          </p>
        </div>
        <details className="rounded-xl bg-chip p-4 text-sm leading-relaxed">
          <summary className="cursor-pointer font-semibold">How to create the token</summary>
          <ol className="mt-2 list-decimal space-y-1 ps-5">
            <li>
              GitHub → Settings → Developer settings → Personal access tokens →{' '}
              <b>Fine-grained tokens</b> → Generate new token.
            </li>
            <li>Expiration: 90 days (you can make a new one later).</li>
            <li>
              Repository access: <b>Only select repositories</b> → {REPO.name}.
            </li>
            <li>
              Permissions → Repository → <b>Contents: Read and write</b>. Nothing else.
            </li>
            <li>Generate, copy it, and paste it below. Never paste it anywhere else.</li>
          </ol>
          <a
            href={DOCS}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-[#0E7C6B] underline"
          >
            GitHub’s guide (new tab)
          </a>
        </details>
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <div>
            <label htmlFor="gh-token" className={labelClass}>
              Fine-grained token
            </label>
            <input
              id="gh-token"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="github_pat_…"
              className={fieldClass}
            />
          </div>
          <button
            type="submit"
            disabled={!token.trim() || busy}
            className={`${btnPrimary} self-start`}
          >
            {busy ? 'Testing…' : 'Test & save'}
          </button>
        </form>
        <ul aria-label="Setup status" className="flex flex-col gap-1.5 text-sm">
          {steps.map((s) => (
            <li key={s.label} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                  s.state === 'ok'
                    ? 'bg-[#0E9F8A] text-white'
                    : s.state === 'bad'
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#E3E8EE] text-muted'
                }`}
              >
                {s.state === 'ok' ? '✓' : s.state === 'bad' ? '!' : ''}
              </span>
              {s.label}
              <span className="sr-only">
                {s.state === 'ok'
                  ? ' (done)'
                  : s.state === 'bad'
                    ? ' (failed)'
                    : ' (not checked yet)'}
              </span>
            </li>
          ))}
        </ul>
        {error && (
          <p role="alert" className="rounded-xl bg-[#FDECEC] p-3 text-sm text-[#B91C1C]">
            {error}
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted">
          The token is stored only in this browser (localStorage) and is sent only to
          api.github.com. Use “Forget token” on shared computers.
        </p>
      </Panel>
    </div>
  );
}
