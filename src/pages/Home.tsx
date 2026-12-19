import { categories, progress, services, servicesIn } from '../lib/data';
import { useT } from '../i18n';
import { TopBar } from '../components/layout/TopBar';
import { Footer } from '../components/layout/Footer';
import { RegionSection } from '../components/map/RegionSection';

// Stage 1 renders the Storage region only; Stage 2 maps over every category.
const STAGE_1_REGIONS = ['storage'];

export function Home() {
  const t = useT();
  const total = progress(services);
  const shown = categories.filter((c) => STAGE_1_REGIONS.includes(c.id));
  return (
    <>
      <TopBar categories={shown} published={total.published} total={total.total} />
      <main id="top" className="min-h-[calc(100vh-140px)]">
        <section className="mx-auto flex max-w-[1280px] flex-wrap items-end gap-10 px-5 pt-16 pb-10 sm:px-8">
          <div className="min-w-0 flex-[999_1_560px]">
            <p className="text-[13px] font-semibold uppercase tracking-[.08em] text-[#0E7C6B]">
              {t.kicker}
            </p>
            <h1 className="mt-3 mb-4 font-display text-[40px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[56px]">
              {t.h1}
            </h1>
            <p className="max-w-[640px] text-lg leading-relaxed text-muted">{t.sub}</p>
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
        {shown.map((c) => (
          <RegionSection key={c.id} category={c} services={servicesIn(c.id)} />
        ))}
      </main>
      <Footer />
    </>
  );
}
