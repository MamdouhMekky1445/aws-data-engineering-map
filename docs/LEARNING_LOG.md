# Learning log

A stage-by-stage record of how this site was built: what we made, the ideas behind it, and what to watch out for.

## Stage 1: data + the Storage region, end to end

**What we built.** The project skeleton (Vite, React, TypeScript, Tailwind), the data files for all 12 regions and 86 services (all locked), JSON Schemas that check them, and a working Storage region: an island drawn in SVG, a pin per service, a trail between them, and a preview card for published services. On phones the island becomes a vertical list.

**Concepts used.**

- _JSON as the data source, TypeScript as the contract._ `data/services.json` is the "spreadsheet"; `src/types.ts` is its column headers. The JSON Schemas in `schemas/` repeat that contract for CI and for the future admin page.
- _Components and props._ `RegionSection → RegionMap → Pin` and `ServiceCard`: each is a function from data to UI. The map never decides whether S3 is unlocked; it renders what `status` says.
- _Percent coordinates._ The island's SVG uses a 100×100 `viewBox` stretched to the box, and pins sit at `left: x%; top: y%`, so both share one scale at every screen width.
- _Derived state / single source of truth._ "2 / 6" is counted from `services.json`, never stored, so it can't disagree with the pins.
- _Roving tabindex._ Only one pin is in the Tab order; arrow keys walk the trail. Locked pins use `aria-disabled` (not `disabled`) so screen readers still announce "coming soon".
- _Dev-only fixtures._ `data/dev-fixtures.json` marks S3 and EBS as published in `npm run dev` and tests. `import.meta.env.DEV` becomes `false` in production, so Vite removes the fixtures from the bundle (checked after the build).

**Files touched.** `package.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json`, `index.html`, `data/*.json`, `schemas/*.json`, `scripts/validate-data.mjs`, `src/types.ts`, `src/lib/{data,safeStorage,unlocks,trail}.ts`, `src/i18n/{index,en}.ts`, `src/components/**`, `src/pages/Home.tsx`, `tests/*`, `.github/workflows/ci.yml`.

**How to verify it yourself.**

1. `npm install`, then `npm run dev` and open http://localhost:5173.
2. You should see the Storage island with S3 and EBS glowing and four grey locked pins. Clicking EBS swaps the card; clicking a grey pin does nothing.
3. Press Tab until a pin is focused, then use the arrow keys to move along the trail.
4. Make the window narrow (< 768 px): the island turns into a list.
5. `npm test` (16 tests), `npm run lint`, `npm run validate:data`, `npm run build`.
6. Break the data on purpose: change one `"status"` to `"publised"` and run `npm run validate:data`. It should fail and name the service.

**Quiz.**

1. Why is a locked pin `aria-disabled` instead of `disabled`?
2. What would happen to the live site if `dev-fixtures.json` were imported without the `import.meta.env.DEV` check?
3. Why do the island and the pins both use a 0–100 scale?

<details><summary>Answers</summary>

1. A `disabled` button can't receive focus, so keyboard and screen-reader users would skip it and never learn that the service exists and is coming soon.
2. S3 and EBS would appear as published on the real site, with sample text and placeholder dates.
3. So a pin at `{x: 16, y: 42}` lands on the same spot of the island at any width; the SVG stretches to the box and the percentages scale with it.

</details>

**How a senior engineer would think about this.**

- _What could break:_ pins are positioned by hand; with 13 services (Analytics) labels may overlap on medium screens. Stage 2 will need a collision check or per-breakpoint label sides.
- _What could break:_ the nearest-neighbour trail can cross itself for some layouts. If it looks messy, store an explicit `trailOrder` per region.
- _With more time:_ render the map server-side at build time (pre-rendering) so the page shows content before JavaScript loads, which also helps SEO.
