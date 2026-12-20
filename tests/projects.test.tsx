import { describe, expect, it } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Ajv from 'ajv';
import defs from '../schemas/defs.schema.json';
import projectsSchema from '../schemas/projects.schema.json';
import projectsJson from '../data/projects.json';
import fixtures from '../data/dev-fixtures.json';
import App from '../src/App';
import { Home } from '../src/pages/Home';
import { ProjectsBand } from '../src/components/projects/ProjectsBand';
import { findPublishedProject, projects } from '../src/lib/data';
import { navigate, parseRoute, projectHref, serviceHref } from '../src/lib/router';
import { renderPageHtml } from '../src/lib/pageMeta';
import type { Project } from '../src/types';

const ajv = new Ajv({ allErrors: true });
ajv.addSchema(defs);

describe('projects data', () => {
  it('real list and dev samples match the schema', () => {
    expect(ajv.validate(projectsSchema, projectsJson), ajv.errorsText()).toBe(true);
    expect(ajv.validate(projectsSchema, fixtures.projects), ajv.errorsText()).toBe(true);
  });

  it('starts empty in the real data (Mekky adds projects from the admin page)', () => {
    expect(projectsJson).toEqual([]);
  });

  it('rejects a published project with fewer than 3 steps', () => {
    const sample = fixtures.projects[0];
    const bad = [{ ...sample, steps: sample.steps!.slice(0, 2) }];
    expect(ajv.validate(projectsSchema, bad)).toBe(false);
  });

  it('only gives a page to published projects', () => {
    expect(findPublishedProject('batch-data-lake')?.id).toBe('batch-data-lake');
    expect(findPublishedProject('realtime-clickstream')).toBeUndefined();
    expect(findPublishedProject('nope')).toBeUndefined();
  });
});

describe('router', () => {
  it('reads addresses with and without the GitHub Pages base path', () => {
    for (const base of ['/', '/aws-data-engineering-map/']) {
      expect(parseRoute(base, base)).toEqual({ name: 'home' });
      expect(parseRoute(`${base}projects/batch-data-lake/`, base)).toEqual({
        name: 'project',
        slug: 'batch-data-lake',
      });
      expect(parseRoute(`${base}projects/batch-data-lake`, base).name).toBe('project');
      expect(parseRoute(`${base}nowhere`, base)).toEqual({ name: 'notFound' });
      expect(parseRoute(`${base}projects/Bad_Slug/`, base)).toEqual({ name: 'notFound' });
    }
    expect(parseRoute('/aws-data-engineering-map', '/aws-data-engineering-map/')).toEqual({
      name: 'home',
    });
  });

  it('builds links to projects and to a service card on the map', () => {
    expect(projectHref('batch-data-lake')).toBe('/projects/batch-data-lake/');
    expect(serviceHref('s3', 'storage')).toBe('/?service=s3#storage');
  });
});

describe('Projects band', () => {
  it('shows an empty "coming soon" panel when there are no projects', () => {
    render(<ProjectsBand projects={[]} />);
    expect(screen.getByText('First project coming soon')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Follow on LinkedIn to get notified' })).toBeVisible();
  });

  it('opens a pop-up for a locked card, then gives focus back', async () => {
    const user = userEvent.setup();
    render(<ProjectsBand projects={projects} />);
    const card = screen.getByRole('button', { name: 'Real-time clickstream, coming soon' });
    await user.click(card);
    const dialog = screen.getByRole('dialog', { name: 'Real-time clickstream' });
    expect(within(dialog).getByText('Pipeline')).toBeInTheDocument();
    expect(within(dialog).getByRole('list', { name: 'Services in order' })).toHaveTextContent(
      /Kinesis Data Streams.*Data Firehose.*S3.*Athena/,
    );
    await user.click(within(dialog).getAllByRole('button', { name: 'Close' })[1]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(card);
  });

  it('links a published card to its own page', () => {
    render(<ProjectsBand projects={projects} />);
    expect(screen.getByRole('link', { name: /Batch data lake pipeline/ })).toHaveAttribute(
      'href',
      '/projects/batch-data-lake/',
    );
  });

  it('can be reached from the top of the page and from the menu', () => {
    render(<Home />);
    expect(screen.getByRole('link', { name: /See real pipelines/ })).toHaveAttribute(
      'href',
      '#projects',
    );
    const nav = screen.getByRole('navigation', { name: 'Categories' });
    expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '#projects',
    );
  });
});

describe('pages', () => {
  it('shows a project page, with locked services as plain text', () => {
    window.history.replaceState(null, '', '/projects/batch-data-lake/');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Batch data lake pipeline');
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    // S3 is published in the dev samples, so its chip opens its card on the map.
    expect(screen.getByRole('link', { name: 'Amazon S3' })).toHaveAttribute(
      'href',
      '/?service=s3#storage',
    );
    expect(screen.queryByRole('link', { name: 'AWS Glue' })).toBeNull();
    expect(screen.getByLabelText('AWS Glue, coming soon')).toBeInTheDocument();
    expect(document.title).toMatch(/^Batch data lake pipeline ·/);
  });

  it('opens the linked card when coming back to the map', async () => {
    window.history.replaceState(null, '', '/projects/batch-data-lake/');
    render(<App />);
    act(() => navigate('/?service=ebs#storage'));
    const storage = document.getElementById('storage')!;
    expect(within(storage).getByRole('heading', { level: 3, name: 'Amazon EBS' })).toBeVisible();
  });

  it('shows "not on the map" for unknown and locked projects', () => {
    for (const path of ['/projects/realtime-clickstream/', '/somewhere']) {
      window.history.replaceState(null, '', path);
      const { unmount } = render(<App />);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'This spot isn’t on the map',
      );
      unmount();
    }
    window.history.replaceState(null, '', '/');
  });
});

describe('pre-printed project pages (for LinkedIn previews)', () => {
  const template =
    '<html><head><title>Old</title><meta name="description" content="old" />' +
    '<meta property="og:title" content="old" /><meta property="og:description" content="old" />' +
    '<meta property="og:url" content="https://x.example/site/" />' +
    '<link rel="alternate" hreflang="es" href="https://x.example/site/?lang=es" /></head></html>';
  const p = fixtures.projects[0] as unknown as Project;

  it('bakes the title, description and address into the HTML', () => {
    const html = renderPageHtml(template, {
      title: 'A <b> & "c"',
      description: p.summary!.en,
      url: 'https://x.example/site/projects/batch-data-lake/',
    });
    expect(html).toContain('<title>A &lt;b&gt; &amp; &quot;c&quot;</title>');
    expect(html).toContain(
      '<meta property="og:title" content="A &lt;b&gt; &amp; &quot;c&quot;" />',
    );
    expect(html).toContain(`content="${p.summary!.en}"`);
    expect(html).toContain(
      '<meta property="og:url" content="https://x.example/site/projects/batch-data-lake/" />',
    );
    expect(html).toContain('href="https://x.example/site/projects/batch-data-lake/?lang=es"');
    expect(html).not.toContain('old');
  });
});
