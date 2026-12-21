import { useSyncExternalStore } from 'react';

/**
 * A tiny router: the "receptionist" that reads the address and says which page to show.
 * Three pages are enough for this site, so a router library would be overkill.
 */
export type Route =
  { name: 'home' } | { name: 'project'; slug: string } | { name: 'admin' } | { name: 'notFound' };

/** "/" in dev and tests, "/aws-data-engineering-map/" on GitHub Pages. */
export const BASE = import.meta.env.BASE_URL;

export function parseRoute(pathname: string, base: string = BASE): Route {
  const root = base.replace(/\/$/, '');
  let rest = pathname.startsWith(root) ? pathname.slice(root.length) : pathname;
  rest = rest.replace(/^\/+|\/+$/g, '');
  if (rest === '' || rest === 'index.html') return { name: 'home' };
  if (rest === 'admin' || rest === 'admin/index.html') return { name: 'admin' };
  const m = /^projects\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/index\.html)?$/.exec(rest);
  return m ? { name: 'project', slug: m[1] } : { name: 'notFound' };
}

/** Address of a page inside the site, e.g. projectHref("batch-data-lake"). */
export const homeHref = (hash = '') => `${BASE}${hash}`;
export const adminHref = () => `${BASE}admin/`;
export const projectHref = (slug: string) => `${BASE}projects/${slug}/`;
/** Opens a service's card on the map, e.g. /?service=s3#storage. */
export const serviceHref = (serviceId: string, categoryId: string) =>
  `${BASE}?service=${encodeURIComponent(serviceId)}#${categoryId}`;

const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener('popstate', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('popstate', fn);
  };
}

/** Changes the address without reloading, then tells every useRoute() to re-read it. */
export function navigate(to: string) {
  const url = new URL(to, window.location.href);
  // Keep the visitor's language in the address if it was there.
  const lang = new URLSearchParams(window.location.search).get('lang');
  if (lang && !url.searchParams.has('lang')) url.searchParams.set('lang', lang);
  window.history.pushState(null, '', url);
  listeners.forEach((fn) => fn());
}

export function useRoute(): Route {
  const path = useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => '/',
  );
  return parseRoute(path);
}
