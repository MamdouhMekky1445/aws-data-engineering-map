import { useT } from '../i18n';
import { owner } from '../config';

/** About me: initials until a photo is added, short bio, links and an empty badge slot. */
export function AboutSection() {
  const t = useT();
  const initials = owner.name
    .split(' ')
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .map((w) => w[0])
    .join('');
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-24 bg-ink text-white">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-8 px-5 py-14 sm:px-8">
        <span
          aria-hidden="true"
          className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full bg-[#23324A] font-display text-4xl font-bold text-[#5EE0C8]"
        >
          {initials}
        </span>
        <div className="min-w-0 flex-[999_1_420px]">
          <p className="text-[13px] font-semibold tracking-[.08em] text-[#5EE0C8] uppercase">
            {t.about}
          </p>
          <h2 id="about-title" className="my-2 font-display text-[30px] font-bold">
            {owner.name}
          </h2>
          <p className="mb-[18px] max-w-[620px] text-base leading-relaxed text-[#C3CEDD]">
            {t.bio}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={owner.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center rounded-xl bg-linkedin px-[18px] text-sm font-semibold text-white no-underline hover:bg-[#08559f]"
            >
              LinkedIn
            </a>
            <a
              href={owner.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center rounded-xl bg-white px-[18px] text-sm font-semibold text-ink no-underline hover:bg-[#E3EAF2]"
            >
              GitHub
            </a>
          </div>
        </div>
        <p className="max-w-[260px] flex-[1_1_220px] rounded-[18px] border-2 border-dashed border-[#3A4B66] p-5 text-center text-sm leading-normal text-[#9FB0C8]">
          {t.badge}
        </p>
      </div>
    </section>
  );
}
