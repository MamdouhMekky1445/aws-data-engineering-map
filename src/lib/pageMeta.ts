// Builds the "printed door sign" for each project page: a copy of index.html with
// the project's title, description and address baked in. LinkedIn's preview robot
// reads only this HTML (it never runs our JavaScript). Used by vite.config.ts at build time.

export interface PageMeta {
  title: string;
  description: string;
  /** Full public address of the page. */
  url: string;
  /** Hide from search engines (used for the 404 page). */
  noindex?: boolean;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const metaTag = (attr: 'name' | 'property', key: string) =>
  new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/>`, 'g');

export function renderPageHtml(template: string, meta: PageMeta): string {
  const title = escapeHtml(meta.title);
  const desc = escapeHtml(meta.description);
  const url = escapeHtml(meta.url);
  const oldUrl = /<meta\s+property="og:url"\s+content="([^"]*)"/.exec(template)?.[1];

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(metaTag('name', 'description'), `<meta name="description" content="${desc}" />`)
    .replace(metaTag('property', 'og:title'), `<meta property="og:title" content="${title}" />`)
    .replace(
      metaTag('property', 'og:description'),
      `<meta property="og:description" content="${desc}" />`,
    )
    .replace(metaTag('property', 'og:url'), `<meta property="og:url" content="${url}" />`);

  // Language alternates and the canonical link point at this page, not the home page.
  if (oldUrl) {
    html = html.replace(/<link\s+rel="(?:alternate|canonical)"[\s\S]*?\/>/g, (tag) =>
      tag.replace(`href="${oldUrl}`, `href="${url}`),
    );
  }
  if (meta.noindex)
    html = html.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>');
  return html;
}
