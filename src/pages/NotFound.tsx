import { useT } from '../i18n';
import { homeHref } from '../lib/router';
import { Link } from '../components/Link';
import { Footer } from '../components/layout/Footer';
import { PageHeader } from '../components/layout/PageHeader';

/** "This spot isn't on the map": shown for any address the router doesn't know. */
export function NotFound() {
  const t = useT();
  return (
    <>
      <PageHeader />
      <main className="sea flex min-h-[calc(100vh-130px)] items-center justify-center px-5 py-16">
        <div className="flex max-w-[480px] flex-col items-center gap-4 rounded-3xl bg-white/90 p-8 text-center shadow-[0_16px_40px_rgba(15,27,45,.08)]">
          <svg
            width="72"
            height="72"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0E9F8A"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z" />
            <path d="M9 4v13M15 7v13" />
            <path d="M17.5 9.5l2 2m0-2l-2 2" stroke="#DC2626" />
          </svg>
          <h1 className="font-display text-3xl font-bold">{t.notFoundTitle}</h1>
          <p className="text-muted">{t.notFoundBody}</p>
          <Link
            href={homeHref()}
            className="flex min-h-11 items-center rounded-xl bg-ink px-5 text-sm font-semibold text-white no-underline hover:bg-[#1c2c45]"
          >
            {t.backHome}
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
