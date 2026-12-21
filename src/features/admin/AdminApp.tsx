import { useCallback, useEffect, useState } from 'react';
import type { Project, QuizBank, Service } from '../../types';
import { homeHref } from '../../lib/router';
import { MapIcon } from '../../components/icons';
import {
  GitHubError,
  REPO,
  actionsUrl,
  forgetToken,
  loadToken,
  readJsonFile,
  saveJsonFile,
  type FileVersion,
} from './github';
import {
  ValidationError,
  assertProjects,
  assertQuizzes,
  assertServices,
  type Problem,
} from './validate';
import { ConnectGitHub } from './ConnectGitHub';
import { ServicesTab } from './ServicesTab';
import { QuizTab } from './QuizTab';
import { ProjectsTab } from './ProjectsTab';

export interface Files {
  services: FileVersion<Service[]>;
  quizzes: FileVersion<QuizBank>;
  projects: FileVersion<Project[]>;
}
export type FileKey = keyof Files;
export interface SaveResult {
  ok: boolean;
  /** Problems with the item being edited, to mark on its form. */
  problems: Problem[];
}
export type SaveFn = <K extends FileKey>(
  key: K,
  change: (latest: Files[K]['data']) => Files[K]['data'],
  message: string,
  /** The id of the service, question or project being edited. */
  itemId: string,
) => Promise<SaveResult>;

const PATHS: Record<FileKey, string> = {
  services: 'data/services.json',
  quizzes: 'data/quizzes.json',
  projects: 'data/projects.json',
};

type Notice = { tone: 'ok' | 'error'; title: string; items?: string[]; link?: string };
type Tab = 'services' | 'quiz' | 'projects';

/** /admin. Lazy-loaded, so map visitors never download it. */
export default function AdminApp() {
  // Search engines: please skip this page (the build also writes this into admin/index.html).
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    const title = document.title;
    document.title = 'Admin · AWS Services for Data Engineers';
    return () => {
      meta.remove();
      document.title = title;
    };
  }, []);

  const [token, setToken] = useState(loadToken);
  const forget = useCallback(() => {
    forgetToken();
    setToken(null);
  }, []);

  return (
    <div
      lang="en"
      dir="ltr"
      className="min-h-screen bg-[#F2F5F9] font-[Inter,system-ui,sans-serif] text-ink"
    >
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-7">
          <a href={homeHref()} className="flex items-center gap-2.5 text-white no-underline">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#23324A] text-[#5EE0C8]">
              <MapIcon size={20} />
            </span>
            <span className="font-display text-[17px] font-bold">
              AWS Data Map <span className="text-[#5EE0C8]">· Admin</span>
            </span>
          </a>
          {token && (
            <>
              <span className="ms-auto flex items-center gap-2 text-[13px] text-[#C3CEDD]">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#34D399]" />
                Connected to GitHub · {REPO.owner}/{REPO.name}
              </span>
              <button
                type="button"
                onClick={forget}
                className="min-h-9 cursor-pointer rounded-[10px] border border-[#3A4B66] px-3 text-[13px] text-white hover:bg-[#23324A]"
              >
                Forget token
              </button>
            </>
          )}
        </div>
      </header>
      {token ? (
        <Dashboard token={token} onAuthFailed={forget} />
      ) : (
        <ConnectGitHub onConnected={setToken} />
      )}
    </div>
  );
}

function Dashboard({ token, onAuthFailed }: { token: string; onAuthFailed: () => void }) {
  const [files, setFiles] = useState<Files | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('services');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      readJsonFile<Service[]>(token, PATHS.services),
      readJsonFile<QuizBank>(token, PATHS.quizzes),
      readJsonFile<Project[]>(token, PATHS.projects),
    ])
      .then(([services, quizzes, projects]) => alive && setFiles({ services, quizzes, projects }))
      .catch((e: unknown) => {
        if (!alive) return;
        if (e instanceof GitHubError && e.status === 401) onAuthFailed();
        setLoadError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      alive = false;
    };
  }, [token, onAuthFailed]);

  const save: SaveFn = useCallback(
    async (key, change, message, itemId) => {
      if (!files) return { ok: false, problems: [] };
      setBusy(true);
      setNotice(null);
      try {
        const check = (next: unknown) => {
          if (key === 'services') assertServices(next as Service[]);
          if (key === 'quizzes') assertQuizzes(next as QuizBank, files.services.data);
          if (key === 'projects') assertProjects(next as Project[], files.services.data);
        };
        const saved = await saveJsonFile(token, PATHS[key], files[key], change, message, check);
        setFiles((f) => (f ? { ...f, [key]: { data: saved.data, sha: saved.sha } } : f));
        setNotice({
          tone: 'ok',
          title: `Saved “${message}”. It is on GitHub now. The public site will update automatically once deployment is set up (Stage 9).`,
          link: saved.commitUrl,
        });
        return { ok: true, problems: [] };
      } catch (e) {
        if (e instanceof ValidationError) {
          // Problems in this form are marked on its fields. Anything else in the file
          // (rare: e.g. a hand edit) is listed in the pop-up, since it has no field here.
          const mine = e.problems.filter((p) => p.itemId === itemId);
          const others = e.problems.filter((p) => p.itemId !== itemId);
          if (others.length)
            setNotice({
              tone: 'error',
              title: `Other entries in ${PATHS[key]} need fixing first:`,
              items: others.map((p) => `${p.itemId}: ${p.message}`),
            });
          return { ok: false, problems: mine };
        }
        setNotice({
          tone: 'error',
          title: e instanceof Error ? e.message : 'Something went wrong.',
        });
        return { ok: false, problems: [] };
      } finally {
        setBusy(false);
      }
    },
    [files, token],
  );

  const tabs: [Tab, string][] = [
    ['services', 'Services'],
    ['quiz', 'Quiz'],
    ['projects', 'Projects'],
  ];

  return (
    <>
      <nav aria-label="Admin sections" className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1280px] gap-1 overflow-x-auto px-4 py-2 sm:px-7">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => {
                setTab(id);
                setNotice(null);
              }}
              className={`min-h-10 cursor-pointer rounded-[10px] px-4 text-sm font-semibold ${
                tab === id ? 'bg-ink text-white' : 'text-ink-2 hover:bg-chip'
              }`}
            >
              {label}
            </button>
          ))}
          <span className="ms-auto self-center px-2 text-xs whitespace-nowrap text-muted">
            Feedback tab: Stage 8
          </span>
        </div>
      </nav>
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-7">
        {loadError ? (
          <p role="alert" className="rounded-xl bg-[#FDECEC] p-4 text-sm text-[#B91C1C]">
            Couldn’t load the data from GitHub. {loadError}
          </p>
        ) : !files ? (
          <p className="text-muted">Loading the latest data from GitHub…</p>
        ) : tab === 'services' ? (
          <ServicesTab services={files.services.data} save={save} busy={busy} />
        ) : tab === 'quiz' ? (
          <QuizTab
            bank={files.quizzes.data}
            services={files.services.data}
            save={save}
            busy={busy}
          />
        ) : (
          <ProjectsTab
            projects={files.projects.data}
            services={files.services.data}
            save={save}
            busy={busy}
            token={token}
          />
        )}
      </div>
      {notice && (
        <div
          role={notice.tone === 'ok' ? 'status' : 'alert'}
          className={`fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-[560px] items-start gap-3 rounded-2xl p-4 text-sm shadow-[0_16px_40px_rgba(15,27,45,.2)] ${
            notice.tone === 'ok' ? 'bg-ink text-white' : 'bg-[#FDECEC] text-[#7F1D1D]'
          }`}
        >
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{notice.title}</p>
            {notice.items && (
              <ul className="mt-1.5 list-disc ps-5">
                {notice.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            )}
            {notice.link && (
              <p className="mt-1.5 flex flex-wrap gap-x-4">
                <a
                  href={notice.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#5EE0C8]"
                >
                  See the commit
                </a>
                <a
                  href={actionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#5EE0C8]"
                >
                  Watch the build
                </a>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
            className="-m-1 cursor-pointer rounded-lg px-2 py-1 text-lg leading-none opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
