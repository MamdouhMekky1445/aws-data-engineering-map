/// <reference types="vitest/config" />
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { renderPageHtml } from './src/lib/pageMeta.ts';
import type { Project } from './src/types.ts';

// The site is served from https://<user>.github.io/aws-data-engineering-map/,
// so every asset URL needs that prefix in production builds.
const BASE = '/aws-data-engineering-map/';
const SITE_URL = `https://mamdouhmekky1445.github.io${BASE}`;

/**
 * After the build, print one real HTML file per published project
 * (dist/projects/<slug>/index.html) with its title baked in, plus dist/404.html.
 * GitHub Pages serves 404.html for any unknown address, and our router then shows
 * "This spot isn't on the map". No server and no new package needed.
 */
function projectPages(): Plugin {
  let outDir = 'dist';
  return {
    name: 'project-pages',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      const projects = JSON.parse(
        readFileSync(resolve(import.meta.dirname, 'data/projects.json'), 'utf8'),
      ) as Project[];
      const site = 'AWS Services for Data Engineers';
      for (const p of projects.filter((x) => x.status === 'published')) {
        const dir = resolve(outDir, 'projects', p.slug);
        mkdirSync(dir, { recursive: true });
        const html = renderPageHtml(template, {
          title: `${p.title.en} · ${site}`,
          description: p.summary?.en ?? p.title.en,
          url: `${SITE_URL}projects/${p.slug}/`,
        });
        writeFileSync(resolve(dir, 'index.html'), html);
      }
      // /admin gets its own copy marked noindex, so search engines skip it.
      mkdirSync(resolve(outDir, 'admin'), { recursive: true });
      writeFileSync(
        resolve(outDir, 'admin', 'index.html'),
        renderPageHtml(template, {
          title: `Admin · ${site}`,
          description: 'Private admin page.',
          url: `${SITE_URL}admin/`,
          noindex: true,
        }),
      );
      writeFileSync(
        resolve(outDir, '404.html'),
        renderPageHtml(template, {
          title: `This spot isn’t on the map · ${site}`,
          description: 'This page is not on the AWS data map.',
          url: SITE_URL,
          noindex: true,
        }),
      );
    },
  };
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? BASE : '/',
  plugins: [react(), tailwindcss(), projectPages()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    css: false,
  },
}));
