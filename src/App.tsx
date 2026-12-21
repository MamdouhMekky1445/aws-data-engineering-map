import { lazy, Suspense, useEffect } from 'react';
import { findPublishedProject } from './lib/data';
import { useRoute } from './lib/router';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { ProjectPage } from './pages/ProjectPage';

// The admin page is its own download: map visitors never fetch it.
const AdminApp = lazy(() => import('./features/admin/AdminApp'));

/** Picks the page from the address (see lib/router.ts). */
export default function App() {
  const route = useRoute();
  const project = route.name === 'project' ? findPublishedProject(route.slug) : undefined;
  const page =
    route.name === 'home' || route.name === 'admin'
      ? route.name
      : project
        ? `project:${project.id}`
        : 'notFound';

  // After a page change, go to the #section in the address, or to the top.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (target)
      target.scrollIntoView?.(); // (missing in the test browser)
    else window.scrollTo(0, 0);
  }, [page]);

  if (route.name === 'home') return <Home />;
  if (route.name === 'admin')
    return (
      <Suspense fallback={<p className="p-8 text-muted">Loading admin…</p>}>
        <AdminApp />
      </Suspense>
    );
  if (project) return <ProjectPage key={project.id} project={project} />;
  return <NotFound />;
}
