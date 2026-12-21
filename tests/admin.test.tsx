import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import servicesJson from '../data/services.json';
import quizzesJson from '../data/quizzes.json';
import projectsJson from '../data/projects.json';
import AdminApp from '../src/features/admin/AdminApp';
import {
  fromBase64,
  loadToken,
  readJsonFile,
  saveJsonFile,
  toBase64,
} from '../src/features/admin/github';
import { ValidationError, assertProjects, assertServices } from '../src/features/admin/validate';
import { setLines, setText, slugify, missingLangs } from '../src/features/admin/edit';
import { cleanProject } from '../src/features/admin/ProjectsTab';
import { applyServiceEdit } from '../src/features/admin/ServicesTab';
import type { Project, Service } from '../src/types';

/** A pretend GitHub: files in memory, version stamps, and optional forced conflicts. */
function fakeGitHub() {
  let n = 0;
  const files = new Map<string, { text: string; sha: string }>();
  const put = (path: string, text: string) => files.set(path, { text, sha: `sha${++n}` });
  put('data/services.json', JSON.stringify(servicesJson));
  put('data/quizzes.json', JSON.stringify(quizzesJson));
  put('data/projects.json', JSON.stringify(projectsJson));
  const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
  const state = { conflictsLeft: 0, canWrite: true };

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, url, body });
    const auth = new Headers(init.headers).get('Authorization');
    if (auth !== 'Bearer good-token') return json(401, { message: 'Bad credentials' });
    const m =
      /^https:\/\/api\.github\.com\/repos\/MamdouhMekky1445\/aws-data-engineering-map(\/contents\/([^?]+))?/.exec(
        url,
      );
    if (!m) return json(404, { message: 'Not Found' });
    if (!m[1])
      return json(200, {
        full_name: 'MamdouhMekky1445/aws-data-engineering-map',
        permissions: { push: state.canWrite },
      });
    const path = m[2];
    if (method === 'GET') {
      const f = files.get(path);
      return f
        ? json(200, { content: toBase64(f.text), sha: f.sha })
        : json(404, { message: 'Not Found' });
    }
    // PUT
    if (state.conflictsLeft > 0) {
      state.conflictsLeft--;
      put(path, files.get(path)!.text); // someone else saved: new stamp
      return json(409, { message: 'sha mismatch' });
    }
    if (files.get(path) && body.sha !== files.get(path)!.sha)
      return json(409, { message: 'sha mismatch' });
    put(path, fromBase64(body.content));
    return json(200, {
      content: { sha: files.get(path)!.sha },
      commit: { html_url: `https://github.com/commit/${n}` },
    });
  });
  return { files, calls, state, fetchMock };
}

let gh: ReturnType<typeof fakeGitHub>;
beforeEach(() => {
  gh = fakeGitHub();
  vi.stubGlobal('fetch', gh.fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('GitHub helper', () => {
  it('keeps Arabic and Spanish text intact through Base64', () => {
    const text = 'تخزين كائنات · almacenamiento ñ · S3';
    expect(fromBase64(toBase64(text))).toBe(text);
  });

  it('retries once after a conflict, applying the change to the latest file', async () => {
    const start = await readJsonFile<Service[]>('good-token', 'data/services.json');
    gh.state.conflictsLeft = 1;
    const saved = await saveJsonFile(
      'good-token',
      'data/services.json',
      start,
      (l) => l.slice(0, 1),
      'test',
    );
    expect(saved.data).toHaveLength(1);
    const puts = gh.calls.filter((c) => c.method === 'PUT');
    expect(puts).toHaveLength(2);
    expect(gh.files.get('data/services.json')!.text).toBe(
      JSON.stringify([servicesJson[0]], null, 2) + '\n',
    );
  });

  it('gives up after a second conflict instead of overwriting', async () => {
    const start = await readJsonFile<Service[]>('good-token', 'data/services.json');
    gh.state.conflictsLeft = 2;
    await expect(
      saveJsonFile('good-token', 'data/services.json', start, (l) => l, 'test'),
    ).rejects.toThrow('changed on GitHub');
    expect(gh.calls.filter((c) => c.method === 'PUT')).toHaveLength(2);
  });

  it('does not send anything when the check fails', async () => {
    const start = await readJsonFile<Service[]>('good-token', 'data/services.json');
    const bad = (l: Service[]) =>
      l.map((s, i) => (i === 0 ? { ...s, status: 'published' as const } : s));
    await expect(
      saveJsonFile('good-token', 'data/services.json', start, bad, 'x', assertServices),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(gh.calls.filter((c) => c.method === 'PUT')).toHaveLength(0);
  });

  it('only ever talks to api.github.com', async () => {
    await readJsonFile('good-token', 'data/quizzes.json');
    expect(gh.calls.every((c) => c.url.startsWith('https://api.github.com/'))).toBe(true);
  });
});

describe('admin form helpers', () => {
  it('explains a missing LinkedIn link in plain words', () => {
    const list = applyServiceEdit(
      servicesJson as unknown as Service[],
      's3',
      { summary: { en: 'x' }, useCases: { en: ['a'] } },
      'published',
    );
    try {
      assertServices(list);
      throw new Error('should fail');
    } catch (e) {
      expect((e as ValidationError).problems).toContainEqual({
        itemId: 's3',
        field: 'linkedinUrl',
        message: 'LinkedIn post URL is required.',
      });
    }
  });

  it('drops empty translations and keeps English', () => {
    expect(setText({ en: 'Hi', ar: 'مرحبا' }, 'ar', '  ')).toEqual({ en: 'Hi' });
    expect(setLines(undefined, 'en', 'one\n\n two \n')).toEqual({ en: ['one', 'two'] });
    expect(missingLangs([{ en: 'a', es: 'b' }])).toEqual(['ar']);
  });

  it('makes safe page addresses', () => {
    expect(slugify('Batch data lake (S3 → Athena)!')).toBe('batch-data-lake-s3-athena');
    expect(slugify('Migración rápida')).toBe('migracion-rapida');
  });

  it('needs 3 steps before a project can be published', () => {
    const p: Project = cleanProject({
      id: 'x',
      slug: 'x',
      kind: 'pipeline',
      status: 'published',
      title: { en: 'X' },
      summary: { en: 'Y' },
      services: ['s3'],
      steps: [{ title: { en: 'a' }, body: { en: 'b' } }],
      linkedinUrl: 'https://www.linkedin.com/posts/x',
      publishDate: '2026-12-21',
    });
    expect(() => assertProjects([p], servicesJson as unknown as Service[])).toThrow(
      /at least 3 steps/,
    );
  });
});

describe('admin page', () => {
  it('connects with a token, keeps it in this browser only, and can forget it', async () => {
    const user = userEvent.setup();
    render(<AdminApp />);
    await user.type(screen.getByLabelText('Fine-grained token'), 'good-token');
    await user.click(screen.getByRole('button', { name: 'Test & save' }));
    expect(await screen.findByText(/Connected to GitHub/)).toBeInTheDocument();
    expect(loadToken()).toBe('good-token');
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');

    await user.click(screen.getByRole('button', { name: 'Forget token' }));
    expect(loadToken()).toBeNull();
    expect(screen.getByLabelText('Fine-grained token')).toBeInTheDocument();
  });

  it('refuses a token that cannot save', async () => {
    gh.state.canWrite = false;
    const user = userEvent.setup();
    render(<AdminApp />);
    await user.type(screen.getByLabelText('Fine-grained token'), 'good-token');
    await user.click(screen.getByRole('button', { name: 'Test & save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('can read but not save');
    expect(loadToken()).toBeNull();
  });

  it('publishes a service with one commit to data/services.json', async () => {
    localStorage.setItem('awsmap:githubToken', JSON.stringify('good-token'));
    const user = userEvent.setup();
    render(<AdminApp />);
    await user.click(await screen.findByRole('button', { name: /^Amazon S3\s*Storage/ }));
    const editor = screen
      .getByRole('heading', { level: 2, name: 'Amazon S3' })
      .closest('div[class*="rounded-[18px]"]') as HTMLElement;
    await user.type(
      within(editor).getByLabelText('LinkedIn post URL'),
      'https://www.linkedin.com/posts/s3',
    );
    await user.type(within(editor).getByLabelText('What it is (1–2 sentences)'), 'Object storage.');
    await user.type(within(editor).getByLabelText(/When to use it/), 'Data lakes');
    await user.click(within(editor).getByRole('tab', { name: /عربي/ }));
    await user.type(within(editor).getByLabelText('What it is (1–2 sentences)'), 'تخزين');
    await user.click(within(editor).getByRole('button', { name: 'Publish & unlock' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved “publish: Amazon S3”');
    const put = gh.calls.find((c) => c.method === 'PUT')!;
    expect(put.url).toMatch(/contents\/data\/services\.json$/);
    expect(put.body!.message).toBe('publish: Amazon S3');
    const saved = JSON.parse(fromBase64(put.body!.content as string)) as Service[];
    const s3 = saved.find((s) => s.id === 's3')!;
    expect(s3).toMatchObject({
      status: 'published',
      linkedinUrl: 'https://www.linkedin.com/posts/s3',
      summary: { en: 'Object storage.', ar: 'تخزين' },
      useCases: { en: ['Data lakes'] },
    });
    expect(s3.publishDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const before = servicesJson.filter((s) => s.status === 'published' && s.id !== 's3').length;
    expect(saved.filter((s) => s.status === 'published')).toHaveLength(before + 1);
  });

  it('marks the exact field in red and jumps to it, instead of saving', async () => {
    localStorage.setItem('awsmap:githubToken', JSON.stringify('good-token'));
    const user = userEvent.setup();
    render(<AdminApp />);
    await user.click(await screen.findByRole('button', { name: /^Amazon EBS\s*Storage/ }));
    await user.type(
      screen.getByLabelText('Microsoft Azure: docs link'),
      'https://example.com/disks',
    );
    await user.click(screen.getByRole('button', { name: 'Publish & unlock' }));

    const azure = screen.getByLabelText('Microsoft Azure: docs link');
    await waitFor(() => expect(azure).toHaveAttribute('aria-invalid', 'true'));
    expect(azure).toHaveAccessibleDescription(
      'Microsoft Azure: docs link must start with https://learn.microsoft.com/ or https://azure.microsoft.com/.',
    );
    expect(screen.getByLabelText('LinkedIn post URL')).toHaveAccessibleDescription(
      'LinkedIn post URL is required.',
    );
    // A link typed without a name is flagged, not silently dropped.
    expect(screen.getByLabelText('Microsoft Azure: service name')).toHaveAccessibleDescription(
      'Microsoft Azure: service name can’t be empty.',
    );
    expect(document.activeElement).toBe(screen.getByLabelText('LinkedIn post URL'));
    expect(screen.getByText(/fields need fixing/)).toBeInTheDocument();
    expect(gh.calls.some((c) => c.method === 'PUT')).toBe(false);

    // Typing in a field clears its red mark.
    await user.clear(azure);
    expect(azure).not.toHaveAttribute('aria-invalid');
  });

  it('accepts a post link but not a profile link when publishing', async () => {
    const base = servicesJson as unknown as Service[];
    const withLink = (url: string) =>
      applyServiceEdit(
        base,
        's3',
        {
          linkedinUrl: url,
          publishDate: '2026-12-01',
          summary: { en: 'x' },
          useCases: { en: ['a'] },
        },
        'published',
      );
    expect(() =>
      assertServices(withLink('https://www.linkedin.com/posts/me_s3-activity-1')),
    ).not.toThrow();
    try {
      assertServices(withLink('https://www.linkedin.com/in/someone/'));
      throw new Error('should fail');
    } catch (e) {
      expect((e as ValidationError).problems[0].message).toMatch(/a profile link won’t work/);
    }
    // A draft (still locked) may keep any LinkedIn link for now.
    expect(() =>
      assertServices(
        applyServiceEdit(
          base,
          's3',
          { linkedinUrl: 'https://www.linkedin.com/in/someone/' },
          'locked',
        ),
      ),
    ).not.toThrow();
  });

  it('adds a quiz question to the right region', async () => {
    localStorage.setItem('awsmap:githubToken', JSON.stringify('good-token'));
    const user = userEvent.setup();
    render(<AdminApp />);
    await user.click(await screen.findByRole('button', { name: 'Quiz' }));
    await user.click(screen.getByRole('button', { name: '+ New question' }));
    await user.type(screen.getByLabelText('Question'), 'Which S3 class is cheapest?');
    for (const [i, t] of [
      'Standard',
      'Glacier Deep Archive',
      'One Zone-IA',
      'Intelligent-Tiering',
    ].entries())
      await user.type(
        screen.getAllByRole('textbox').find((el) => el.id.endsWith(`-o${i}-en`))!,
        t,
      );
    await user.click(screen.getByLabelText('Answer B is correct'));
    await user.type(
      screen.getByLabelText('Explanation (shown after answering)'),
      'Deep Archive costs least.',
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(gh.calls.some((c) => c.method === 'PUT')).toBe(true));
    const put = gh.calls.find((c) => c.method === 'PUT')!;
    expect(put.body!.message).toBe('quiz: add question on Amazon S3');
    const bank = JSON.parse(fromBase64(put.body!.content as string));
    expect(bank.storage).toHaveLength(1);
    expect(bank.storage[0]).toMatchObject({ serviceId: 's3', answerIndex: 1, status: 'draft' });
  });
});
