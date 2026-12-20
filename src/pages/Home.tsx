import { useState } from 'react';
import { categories, progress, projects, services, servicesIn } from '../lib/data';
import { useT } from '../i18n';
import { TopBar } from '../components/layout/TopBar';
import { Footer } from '../components/layout/Footer';
import { RegionSection } from '../components/map/RegionSection';
import { MoreRegions } from '../components/overview/MoreRegions';
import { ProjectsBand } from '../components/projects/ProjectsBand';
import { AboutSection } from '../components/AboutSection';

// The first two regions are shown in full at the top (as in the mockup);
// the "More regions" cards then act as a table of contents for the rest.
const FEATURED = 2;

export function Home() {
  const t = useT();
  const total = progress(services);
  const featured = categories.slice(0, FEATURED);
  const rest = categories.slice(FEATURED);
  // Where an empty region sends visitors: the first region with something published, else Storage.
  const suggestion =
    categories.find((c) => progress(servicesIn(c.id)).published > 0) ?? categories[0];

  // A link like ?service=s3#storage (from a project page) opens that service's card.
  const [linked] = useState(() => new URLSearchParams(window.location.search).get('service'));

  const region = (c: (typeof categories)[number]) => (
    <RegionSection
      key={c.id}
      category={c}
      services={servicesIn(c.id)}
      suggestion={suggestion.id === c.id ? undefined : suggestion}
      initialServiceId={linked ?? undefined}
    />
  );

  return (
    <>
      <TopBar categories={categories} published={total.published} total={total.total} />
      <main id="top" className="min-h-[calc(100vh-140px)]">
        <section className="mx-auto flex max-w-[1280px] flex-wrap items-end gap-10 px-5 pt-16 pb-10 sm:px-8">
          <div className="min-w-0 flex-[999_1_560px]">
            <p className="text-[13px] font-semibold tracking-[.08em] text-[#0E7C6B] uppercase">
              {t.kicker}
            </p>
            <h1 className="mt-3 mb-4 font-display text-[40px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[56px]">
              {t.h1}
            </h1>
            <p className="max-w-[640px] text-lg leading-relaxed text-muted">{t.sub}</p>
            <a
              href="#projects"
              className="mt-4 inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink no-underline hover:border-ink"
            >
              {t.seePipelines}
            </a>
          </div>
          <div className="flex flex-[1_1_300px] flex-col gap-3 rounded-[18px] border border-line bg-white p-5">
            <p className="flex items-center gap-3 text-sm">
              <span
                aria-hidden="true"
                className="h-[18px] w-[18px] rounded-full border-[3px] border-white bg-[#0E9F8A] shadow-[0_0_0_2px_#0E9F8A]"
              />
              {t.legendOpen}
            </p>
            <p className="flex items-center gap-3 text-sm text-muted">
              <span
                aria-hidden="true"
                className="h-[18px] w-[18px] rounded-full border-[3px] border-white bg-[#E3E8EE] shadow-[0_0_0_2px_#C5CED9]"
              />
              {t.legendLocked}
            </p>
          </div>
        </section>
        {featured.map(region)}
        <MoreRegions categories={rest} services={services} />
        {rest.map(region)}
        <ProjectsBand projects={projects} />
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}
