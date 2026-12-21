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

## Stage 2: from 1 island to 12

**What we built.** All 12 regions now appear on the page, each with its own hand-drawn island shape, colour and hand-placed pins. Storage and Database come first (as in the mockup), then the "More regions" cards, which work as a table of contents, then the full maps for regions 03–12. A region with nothing published shows a "First post coming soon" panel with a Follow on LinkedIn button and a link to a region that has something to open. The top menu jumps to the first four regions and to "More".

**Concepts used (in plain words).**

- _A loop is a stamp._ `categories.map(c => <RegionSection … />)` stamps one section per island. A 13th island in the JSON would appear with no new code.
- _Coordinates are seat numbers._ `{ x: 44, y: 30 }` means 44% from the left and 30% from the top. We hand-placed 70 pins.
- _Crowding._ Long labels like "Managed Service for Apache Flink" collide, so services can have a `shortName` for the map ("Managed Flink"). "· Coming soon" now shows only on hover or keyboard focus, which keeps labels short.
- _Bigger islands for bigger regions._ `mapHeight()` gives Analytics (13 services) more room than Cost (3).

**A bug we met.** A new test failed with _"Found multiple elements with the role banner"_. Reading the error: there were two "page headers". Guess: the card used a `<header>` tag, which the testing tool counts as a page banner. Test: switch it to `<div>` and re-run only that file. It passed.

**How we checked label overlaps.** A small browser script measures every label on every map at 1440, 900 and 768 px wide and reports any two that touch or any that are cut off. Pins were nudged until it reported nothing. A unit test also checks that no two pins in a region are closer than 8%.

**Files touched.** `data/services.json` (positions, `shortName`), `data/categories.json` (`shortTitle`), both schemas, `src/components/map/{shapes.ts,RegionMap,RegionSection,Pin,EmptyRegionPanel}`, `src/components/overview/MoreRegions.tsx`, `src/components/layout/TopBar.tsx`, `src/pages/Home.tsx`, `src/config.ts`, `tests/{Home,positions}.test.*`.

**How to verify it yourself.**

1. `git pull`, then `npm run dev`.
2. Scroll: 12 islands, each a different colour and shape.
3. Click a card under "More regions": the page scrolls to that island.
4. On Analytics, the right side says "First post coming soon … 13 services". Click "Explore Storage instead →".
5. Hover a grey pin: "· Coming soon" appears.
6. `npm test` should show 22 passed.

**Quiz.**

1. Why does Analytics get a taller map than Cost & Other?
2. What is `shortName` for, and where is the full `name` still used?
3. If you published your first Database service, what would replace the "First post coming soon" panel?

<details><summary>Answers</summary>

1. It has 13 services instead of 3, so the pins and labels need more room to avoid overlapping.
2. It's a shorter label for the pin on the map. The full name is still used in the card, the screen-reader label and the mobile list.
3. The "Pick a glowing location" hint (or the card itself, since the first published service opens by default).

</details>

**How a senior engineer would think about this.**

- _What could break:_ the nearest-neighbour trail sometimes draws a long line across an island (Machine Learning). If it bothers us, store an explicit trail order per region.
- _What could break:_ positions are tuned for English labels. Spanish names are the same (AWS names stay English), but Arabic flips the map, so Stage 4 must re-run the overlap check in RTL.
- _With more time:_ let the admin page drag pins on the map and save `mapPosition` directly.

## Stage 3: finishing the service card

**What we built.** Two new parts on the card. _Similar in other clouds_ shows the closest Microsoft Azure and Google Cloud service as chips that open the official docs in a new tab (or "—" when there is no close equivalent). The _feedback box_ has Yes / Not really, a love (heart) toggle, an optional comment with a live 500-character counter, a hidden spam trap and Send. After sending, a ✓ thank-you replaces the buttons, and this browser remembers it for that service.

**Decision from you.** Equivalents are added one service at a time, when you publish it, each with a link to the official docs. Only S3 and EBS have sample equivalents (in the dev fixtures). The schema only accepts docs links on `learn.microsoft.com`, `azure.microsoft.com`, `cloud.google.com` and `docs.cloud.google.com`, so a typo or a random link can't slip in.

**Concepts used (in plain words).**

- _Missing data is normal._ `eq ? eq.name : '—'`: show the answer if there is one, otherwise a dash.
- _State is a whiteboard._ The Yes, heart and comment live in React state (`useState`) while the visitor chooses. They're gone when the page closes.
- _localStorage is a notebook._ After Send we write "already sent feedback on s3" to the browser's notebook, so the thank-you is still there next week, on that device only.
- _A `key` gives a fresh whiteboard._ `<FeedbackBox key={service.id} />` makes React start a new, empty box when you switch from S3 to EBS, instead of carrying the S3 vote over.
- _Honeypot._ A form field that people never see (moved off-screen, hidden from screen readers, skipped by Tab) but robots fill in. If it has text, we quietly pretend it worked and send nothing.

**AWS docs link (your request).** Each service can also have a `docsUrl` pointing at its official AWS documentation. The card shows it as an outlined _AWS documentation ↗_ button under the LinkedIn button. The schema only accepts `docs.aws.amazon.com` or `aws.amazon.com` links. Like the equivalents, you add it when you publish each service.

**Not yet connected.** Send doesn't leave the browser yet. `submitFeedback()` in `src/lib/feedback.ts` has one marked line that Stage 8 replaces with the real private Supabase insert.

**Files touched.** `data/dev-fixtures.json`, `data/services.json`, `schemas/{defs,services}.schema.json`, `src/types.ts`, `src/lib/feedback.ts`, `src/components/card/{CloudEquivalents,FeedbackBox,ServiceCard}.tsx`, `src/i18n/en.ts`, `tests/card.test.tsx`.

**How to verify it yourself.**

1. `git pull`, `npm run dev`.
2. On the S3 card, click _Azure Blob Storage_ and _Cloud Storage_: each opens the docs in a new tab.
3. Send is grey until you pick Yes / Not really / heart or type a comment.
4. Type a comment and watch the counter. Press Send: the ✓ thank-you appears.
5. Reload the page: S3 still shows the thank-you. EBS still shows the buttons.
6. To reset, open DevTools (F12) → Application → Local Storage → delete `awsmap:feedbackSent`.
7. Click _AWS documentation ↗_ on S3: the AWS docs open in a new tab.
8. `npm test` should show 30 passed.

**Quiz.**

1. Why do we give the feedback box `key={service.id}`?
2. A robot fills the hidden "website" field and presses Send. What does it see, and what do you receive?
3. Why does the schema limit which websites an equivalent link can point to?

<details><summary>Answers</summary>

1. So React builds a new, empty box for each service. Without it, a "Yes" on S3 would still be selected when you open EBS.
2. It sees the normal thank-you message, and you receive nothing. It gets no hint that it was caught.
3. To stop typos and bad links (for example a phishing page) from being published. Only the official Microsoft and Google docs sites are allowed.

</details>

**How a senior engineer would think about this.**

- _What could break:_ docs URLs change over time. A scheduled CI job that checks every link once a week would catch broken ones.
- _What could break:_ "one vote per service per browser" is only a courtesy. Someone can clear storage and vote again. Real limits must live on the server (Stage 8).
- _With more time:_ animate the switch from buttons to the thank-you, and send the feedback in the background so the visitor never waits.

## Stage 4: three languages (English, Español, عربي)

**What we built.** An EN / ES / عربي switch in the top bar changes every word on the page and every content field. Arabic turns the whole page into a mirror image: right-to-left text, the menu on the right, the card on the left, and the islands flipped. The choice is remembered, can come from the address bar (`?lang=ar`), and otherwise follows the browser's language. AWS, Azure and Google service names stay in English. Search engines get `hreflang` links for each language.

**Concepts used (in plain words).**

- _One dictionary per language._ `src/i18n/en.ts`, `es.ts`, `ar.ts` all have the same nicknames (`send`, `helpQ`…). TypeScript refuses to build if Spanish or Arabic is missing a key, because each one is typed as `UiStrings`.
- _A master switch (React context)._ `LanguageProvider` holds the current language. Every component asks `useI18n()` for `t` (UI words) and `pick` (content in the current language).
- _Fall back to English._ `pick()` shows English when a translation is missing or blank, so visitors never see an empty box.
- _Right to left._ `<html dir="rtl">` flips most of the layout. That's why the code uses `start`/`end` (and `insetInlineStart`) instead of `left`/`right`: they flip by themselves.
- _Western digits in Arabic (your choice)._ Dates use the locale `ar-u-nu-latn` ("Arabic, with Latin numbers"), so they show 2026, not ٢٠٢٦.
- _No flash._ A tiny script in `index.html` sets the language and direction before the page paints, so Arabic visitors don't see the page jump from left-to-right.

**Bugs we met (and how we found them).**

1. _The Arabic page could scroll sideways._ A script listed every element sticking out of the page and found the hidden spam-trap field, which was pushed 9999px to the left. In a right-to-left page that side can scroll. Fix: make the trap a zero-size invisible box inside the form.
2. _"86 / 2" instead of "2 / 86"._ In Arabic the browser's right-to-left rule flipped the order of the numbers around the slash. Fix: wrap counters in `<bdi dir="ltr">`, a "left-to-right island" inside right-to-left text. A test now checks it.
3. _The phone header took a quarter of the screen._ The region menu now scrolls sideways on one line, and the header only sticks to the top on wider screens. The "›" arrow also flips in Arabic.
4. _A command that never finished (my mistake)._ A stray `cat >> /dev/null` waited forever for typing that never came. Lesson: when a command hangs with no output, look for something waiting for input.

**Files touched.** `src/i18n/{en,es,ar,detect,context,index}.ts`, `src/i18n/LanguageProvider.tsx`, `src/components/layout/{LanguageSwitch,TopBar}.tsx`, every component that shows text, `src/main.tsx`, `index.html`, `tests/i18n.test.tsx`.

**How to verify it yourself.**

1. `git pull`, `npm run dev`.
2. Click عربي: the page mirrors, the islands flip, and the address bar shows `?lang=ar`. Reload: still Arabic.
3. Check that the counters read "2 / 86" and "2 / 6" and the S3 date has Western digits.
4. Click ES, then EN. Open `http://localhost:5173/?lang=es` in a new tab: it opens in Spanish.
5. In Arabic, press Tab to a pin and use the arrow keys: right and left follow the mirrored map.
6. `npm test` should show 36 passed.
7. Please review the Arabic wording in `src/i18n/ar.ts` and tell me anything that sounds unnatural.

**Quiz.**

1. Why do we write `start` and `end` in the code instead of `left` and `right`?
2. What does `<bdi dir="ltr">` fix?
3. Someone shares `…/?lang=es` with a visitor whose browser is in Arabic. Which language opens, and why?

<details><summary>Answers</summary>

1. They follow the reading direction, so the same code works for English (left to right) and Arabic (right to left) without extra rules.
2. It keeps a small piece of left-to-right content, like "2 / 86", in its own order inside Arabic text, so it doesn't turn into "86 / 2".
3. Spanish. The address bar comes first in the order (address bar → memory → browser → English), so shared links always open as intended.

</details>

**How a senior engineer would think about this.**

- _What could break:_ a new string added only to `en.ts` would break the build. That's on purpose, but it means every new feature needs three translations (or a deliberate English copy) before it ships.
- _What could break:_ `?lang=` pages share one URL path, so search engines treat them as one page. Separate paths (`/es/`, `/ar/`) with pre-rendered HTML would rank better.
- _With more time:_ have a native speaker review every Arabic and Spanish string, and run the label-overlap check in CI for all three languages.

### Stage 4 follow-up: phone menu and button spacing (your feedback)

**What changed.**

- _Phone header:_ one slim row that stays at the top while you scroll. It shows a short name ("AWS Data Map"), the overall progress pill (2 / 86) and a **hamburger button** (☰).
- _Hamburger menu:_ opens a panel with the language switch, the progress bar and **all 12 regions**, each with its colour, number and "0 / 8" count. Tapping a region scrolls there and closes the menu. Escape also closes it, and focus goes back to the button for keyboard users.
- _Cramped buttons:_ the "Follow on LinkedIn" and LinkedIn/AWS docs buttons now have inner padding and can wrap onto two lines, so longer Spanish text ("Sígueme en LinkedIn para enterarte") has room. The "→" arrow is glued to the last word with a non-breaking space, so it never sits alone on a line.

**Concepts.**

- _`aria-expanded` and `aria-controls`_ tell screen readers whether the menu is open and which panel the button controls.
- _Focus management:_ when a menu opens, move focus into it. When it closes, put focus back on the button, so keyboard users don't get lost.
- _Responsive "show/hide" pairs:_ `md:hidden` (phones only) and `hidden md:flex` (wide screens only) let one component draw two layouts.

**Check it yourself.** Make the window narrow (or press F12 → phone icon). Scroll down: the slim bar stays. Tap ☰, pick "Analytics": the menu closes and the page jumps there. Switch to ES and look at an empty region's LinkedIn button. `npm test` → 38 passed.

## Stage 5: "Test yourself" quizzes and flashcards

**What we built.** Every region has a **Test yourself** button. It opens a pop-up quiz of up to **10 random questions** with shuffled answers, instant feedback with an explanation, and a score at the end. A toggle switches to **flashcards** (tap to flip, then "Still learning" or "I knew it"). Regions with no questions show a greyed-out **"Quiz unlocks with the first post"** button. Everything works in English, Spanish and Arabic.

**Your decisions.** Up to 10 questions per quiz. You write every question through the admin page (Stage 7). For now `data/quizzes.json` is empty and the dev fixtures hold 3 sample questions (2 for S3, 1 for EBS) plus 2 that must stay hidden (a draft, and one about the still-locked S3 Tables).

**Concepts used (in plain words).**

- _Two keys must turn._ A question shows only when it's **live** in `quizzes.json` **and** its service is **published** in `services.json` (`availableQuestions()`). A quiz can never spoil a post that isn't out yet.
- _The traffic light (state machine)._ `quizReducer()` only allows asking → answered → next → … → finished. "Answer twice" or "skip a question" simply do nothing. Because it's a plain function, the tests check every step without a browser.
- _Fair shuffling._ `shuffle()` is the Fisher–Yates shuffle: every order is equally likely. Tests pass in a predictable "random" source so the results are repeatable.
- _Answers keep their meaning in every language._ We shuffle answer **positions** once, so switching language mid-quiz doesn't move the right answer. `answerIndex` points at the same answer in all three languages.
- _Lazy loading (dessert on order)._ `lazy(() => import('…/QuizDialog'))` puts the quiz in its own file (`QuizDialog-….js`), downloaded only when someone clicks Test yourself.
- _A proper pop-up._ The browser's `<dialog>` with `showModal()` keeps focus inside, closes with Escape and dims the page.

**A bug we met.** After closing the quiz with Escape, keyboard focus landed on the page body, so keyboard users lost their place. Guess 1: focus the button when closing. That didn't work in the real browser, because while a modal is open everything behind it is _inert_ and can't take focus. Fix: focus the button **after** the pop-up is gone (in a `useEffect` that watches `quizOpen`). A test checks it, and a real-browser script confirmed focus returns to "Test yourself".

**Files touched.** `data/quizzes.json`, `data/dev-fixtures.json`, `schemas/quizzes.schema.json`, `scripts/validate-data.mjs`, `src/types.ts`, `src/lib/{data,quiz}.ts`, `src/features/quiz/{QuizDialog,Flashcards}.tsx`, `src/components/map/RegionSection.tsx`, `src/i18n/*`, `tests/quiz.test.tsx`.

**How to verify it yourself.**

1. `git pull`, `npm run dev`.
2. Storage → **Test yourself**: 3 questions (only the published S3/EBS ones). Pick an answer: green or red plus an explanation. Finish to see your score, then **Try again**: a new order.
3. Switch to **Flashcards**, tap a card to flip it, and press "I knew it".
4. Press **Escape**: the quiz closes and the Test yourself button is focused again.
5. Database shows the grey "Quiz unlocks with the first post".
6. Try it in عربي (answer letters become أ ب ج د).
7. Open DevTools → Network, reload, then open a quiz: a new `QuizDialog-….js` file downloads only then.
8. `npm test` → 48 passed.

**Quiz.**

1. A question is `live` but its service is `locked`. Is it shown? Why?
2. Why do we shuffle answer _positions_ instead of shuffling the text in each language?
3. What does lazy loading change for a visitor who never opens a quiz?

<details><summary>Answers</summary>

1. No. Both keys must turn: live question **and** published service.
2. So the correct answer stays the same one (`answerIndex`) in every language, and switching language mid-quiz doesn't change which option is right.
3. Their browser never downloads the quiz code, so the page loads a little faster.

</details>

**How a senior engineer would think about this.**

- _What could break:_ a translated answer list in a different order from English would mark the wrong answer as correct. The admin editor (Stage 7) should show the four answers side by side in all languages.
- _What could break:_ with only one or two live questions, a 10-question quiz is just 1–2 questions. That's fine, but the button could say "3 questions" so visitors know what to expect.
- _With more time:_ remember each visitor's best score per region in localStorage, and show it on the button.

### Stage 5 follow-up: a quiz for one service (your request)

**What changed.** Quizzes were per island (region). Now each service card also has a **"Quiz me on Amazon S3 · 2 questions"** button that opens the same pop-up with only that service's questions. A service with no live questions shows a greyed-out "Quiz for this service coming soon". The island-wide **Test yourself** button is unchanged.

**How it works.** No new data was needed: every question already has a `serviceId`. The region keeps one piece of state, _which quiz is open_ (`{ serviceId?: string } | null`). No `serviceId` means the whole region, and a `serviceId` means filter the questions to that service. The same `QuizDialog` brick handles both, with the service name added to its title.

**Reusing the focus fix.** Instead of remembering one specific button, the region now remembers _whichever element opened the quiz_ (`document.activeElement` at the moment of the click), and focus goes back there when the pop-up closes.

**Check it yourself.** Open the S3 card → **Quiz me on Amazon S3** → 2 questions. Open EBS → 1 question. `npm test` → 50 passed.

### Follow-up: calmer card bottom

**Analogy:** a shop window has one big "Buy" sign; everything else is a small label. The card had three equally loud buttons, so nothing stood out.

- One primary button only: **Read the full post on LinkedIn**, placed right before the feedback question (read first, then react).
- AWS docs and Quiz me became small outline buttons, side by side in a 2-column grid.
- Arrows are glued to their words with a non-breaking space (`\u00A0`) so they never wrap alone; the Spanish label was shortened to "Practicar (n)".

## Stage 6: Projects, case studies and full pipelines

**What we built.** A dark **Projects** band after all the islands, with Pipeline, Case study and Project cards. Each card shows its service chain as chips (S3 → Glue → Athena → QuickSight). A locked card opens a small **"Coming soon"** pop-up with the chain and a Follow on LinkedIn button. A published card opens its own page at **`/projects/<slug>/`**: header with a Read the LinkedIn post button, architecture, "Services used" chips that open each service's card on the map, numbered steps, a result box and the feedback box. We also added the **About me** section, a **404 page** ("This spot isn't on the map"), "Projects" in both menus, and a **"See real pipelines ↓"** link near the top.

**Your decisions.** Projects sit after all the islands (they make most sense once visitors have seen the services), with two pointers so nobody misses them. The five starter cards are **test data only** (in `dev-fixtures.json`); the real `data/projects.json` starts empty and you'll add real projects from the admin page in Stage 7. The live site shows a "First project coming soon" panel until then. Projects and case studies are explained in a LinkedIn post, with no code repository, so the page has no GitHub button (your follow-up).

**Concepts used (in plain words).**

- _One mould, many pieces (a template)._ `ProjectPage.tsx` is written once; every project in `projects.json` is poured into it. A new project is new data, not new code.
- _The receptionist (a router)._ `lib/router.ts` reads the address and picks Home, a project page, or "not on the map". It's about 60 lines with no new package. `Link` changes the address with `history.pushState`, so pages switch without a reload, and the Back button still works.
- _The printed door sign (pre-rendering)._ LinkedIn's preview robot doesn't run JavaScript. So after each build, a tiny Vite plugin copies `index.html` into `projects/<slug>/index.html` with the title, description and address baked in (`lib/pageMeta.ts`), and writes `404.html` for wrong addresses. GitHub Pages serves those files as they are.
- _Doorways between pages._ A service chip links to `/?service=s3#storage`. The map reads `service` and opens that card; the `#storage` part scrolls to the region. Locked services show a lock and aren't links.
- _No diagram yet? Draw one._ If a project has no uploaded image, the page draws the chain as boxes coloured by region (side by side on wide screens, stacked with ↓ on phones).

**Bugs we met.**

- A test failed with "scrollIntoView is not a function". _Read the error:_ the test browser (jsdom) has no scrolling. _Guess:_ the code is fine and only the test browser lacks it. _Fix:_ call it only if it exists, and stub `scrollTo` in `tests/setup.ts`.
- On Arabic phones the stacked diagram arrows pointed **up**. _Why:_ we flip arrows for right-to-left, then rotate them 90° for the stacked layout. Flip plus rotate made "down" into "up". _Fix:_ flip only on wide screens (`sm:rtl:-scale-x-100`).

**Files touched.** `data/projects.json`, `data/dev-fixtures.json`, `schemas/projects.schema.json`, `scripts/validate-data.mjs`, `src/types.ts`, `src/lib/{data,router,pageMeta,date}.ts`, `src/App.tsx`, `src/components/Link.tsx`, `src/components/projects/*`, `src/components/AboutSection.tsx`, `src/components/layout/{TopBar,PageHeader}.tsx`, `src/pages/{Home,ProjectPage,NotFound}.tsx`, `src/components/map/RegionSection.tsx`, `src/i18n/*`, `index.html` (link-preview tags), `vite.config.ts`, `tests/projects.test.tsx`.

**How to verify it yourself.**

1. `git pull`, `npm run dev`, open http://localhost:5173.
2. Click **See real pipelines ↓** (or **Projects** in the menu or ☰ on a phone). You'll see 5 sample cards.
3. Click **Real-time clickstream**: a pop-up opens. Press Escape: focus goes back to the card.
4. Click **Batch data lake pipeline**: the address becomes `/projects/batch-data-lake/`. Click the **Amazon S3** chip: you're back on the map with the S3 card open. Press the browser's Back button: you're on the project page again.
5. Open http://localhost:5173/anything: "This spot isn't on the map".
6. Run `npm run build`, then look in `dist/`: there's a `404.html`, and no `projects/` folder yet, because the real list is empty.
7. `npm test` → 64 passed.

**Quiz.**

1. Why does a locked project open a pop-up instead of its own page?
2. What does the build write into `dist/projects/<slug>/index.html`, and who is it mainly for?
3. On a project page, why is the "AWS Glue" chip not a link (in the dev samples)?

<details><summary>Answers</summary>

1. A locked project has no content yet (no steps, diagram or post), so there's nothing to show on a page. The pop-up just says what's coming and how to get notified.
2. A copy of the site's HTML with the project's title, description and address baked in. It's mainly for robots that don't run JavaScript, like LinkedIn's link preview and search engines.
3. Glue is still locked on the map, so there's no card to open yet. Same rule as the pins.

</details>

**How a senior engineer would think about this.**

- _What could break:_ renaming a published project's slug breaks every link already shared on LinkedIn. The admin page should lock the slug once a project is published.
- _What could break:_ the pre-printed pages only have English titles. That's fine for LinkedIn, but a Spanish or Arabic share still shows English in the preview.
- _With more time:_ each project page gets its own preview image (planned for the deploy stage), and a sitemap lists every project page for search engines.

## Stage 7: the admin page

**What we built.** `/admin`, your control panel. It has three tabs:

- **Services:** search and filter, then edit with EN / ES / عربي tabs, Azure and Google Cloud equivalents, and **Publish & unlock**.
- **Quiz:** regions with question counts, then an editor with four answers and one "correct" radio, a preview, Draft or Live, and a two-step delete.
- **Projects:** filter by kind, then an editor with a service-chain builder, 3–6 numbered steps you can reorder, and an optional diagram upload.

Each save becomes one commit with a clear message, such as `publish: Amazon S3`. On the first visit you connect GitHub with a fine-grained token, and **Forget token** removes it. The Feedback tab and sign-in come in Stage 8.

**Your decisions.** Ajv (the rule checker) ships inside the admin page, so the form uses exactly the same rules as CI. The admin's own words are in English only; the content still has three language tabs.

**Concepts used (in plain words).**

- _Posting a letter to the repo._ GitHub Pages can't save anything, so the admin sends the new file to GitHub's API (`PUT /repos/…/contents/<path>`). GitHub records it as a normal commit.
- _The hotel key card._ A fine-grained token opens one room: this repo, with Contents read/write only. It's kept in this browser's localStorage and sent only to `api.github.com`; that address is a constant in `github.ts`, never built from input.
- _The version stamp (SHA)._ To save, you must say which version you started from. If someone saved in between, GitHub answers "conflict". We fetch the newest file, apply **the same change** on top (the change is a function, `change(latest)`), and try once more. If it conflicts again, we stop instead of overwriting.
- _One rule book, two places._ `validate.ts` runs the same JSON Schemas as CI before anything is sent, then translates the technical messages into plain sentences such as "LinkedIn post URL is required".
- _Text that survives the trip._ GitHub wants Base64. Plain `btoa()` breaks on Arabic, so we turn the text into UTF-8 bytes first (`TextEncoder`).
- _One exact file format._ The admin writes `JSON.stringify(data, null, 2)`. A new test keeps hand-edited data files in the same shape, so a commit only shows the lines that really changed. Prettier now skips `data/*.json`.

**A bug we met.** On a phone, tapping a service in the list seemed to do nothing. _Investigate:_ the editor did open, but below the long list, out of sight. _Fix:_ an editor that opens below the fold scrolls itself into view (`Panel reveal`).

**Files touched.** `src/features/admin/*` (AdminApp, ConnectGitHub, ServicesTab, QuizTab, ProjectsTab, github, validate, edit, ui), `src/lib/router.ts`, `src/App.tsx`, `vite.config.ts` (writes `dist/admin/index.html` with `noindex`), `package.json` (ajv moved to dependencies), `.prettierignore`, `tests/admin.test.tsx`, `tests/data.test.ts`.

**How to verify it yourself.**

1. `git pull`, `npm install`, `npm run dev`, open http://localhost:5173/admin/.
2. Create the token (the "How to create the token" box lists the steps), paste it, and press **Test & save**. Three green ticks appear.
3. **This makes real commits to `main`.** For a safe first try, open a locked service, add a sentence, and press **Save draft**. On GitHub you'll see a commit "draft: …" that changes only that service. The map is unchanged, because it's still locked.
4. Press **Forget token**: you're back at the connect screen.
5. `npm test` → 83 passed. `npm run build` → `dist/admin/index.html` contains `noindex`.

**Quiz.**

1. Where does the token live, and which website is it ever sent to?
2. You save from your laptop while a save from your phone landed a moment earlier. What happens?
3. Why does the admin check the data with the schemas before sending, if CI checks it anyway?

<details><summary>Answers</summary>

1. Only in this browser's localStorage, and it's only sent to api.github.com.
2. GitHub refuses the stale version stamp (conflict). The admin fetches the newest file, applies your change on top, and saves once more. If that conflicts too, it stops and tells you.
3. CI runs after the commit, so a broken file would already be in the repo and could break the deploy. Checking first means a broken file is never sent.

</details>

**How a senior engineer would think about this.**

- _What could break:_ the token expires (you set 90 days), and saves then fail with "GitHub did not accept the token". Make a new one and paste it again.
- _What could break:_ two tabs open on the same project, each saving different fields. The retry applies each tab's whole editor, so the last save wins for that project. Fine for one person; a team would need per-field merging.
- _With more time:_ a "what will change" preview (a diff) before each commit, and warning you when leaving a form with unsaved changes.

## Stage 7 follow-up: fixes after the first real use of the admin page

**What happened.** The first real publish (S3 Glacier) reached GitHub, but the automatic checks (CI) went red on the "publish" and "update" commits and green on "unpublish".

**How it was investigated.** The CI log for each run (`gh api .../actions/jobs/<id>/logs`) showed five failing tests. All of them had the same hidden assumption: "nothing in the real data is published yet" (for example, `expect(progress).toEqual({ published: 2, total: 6 })`). As soon as one real service was published, the counts were 3 instead of 2. The data was fine; the tests were too rigid. Saving quickly was not the cause: each save is one complete commit, and CI checks each commit on its own.

**Fixes.**

- Tests now work out the expected numbers from the data, so publishing never breaks them.
- A problem in a form now names the exact field ("Microsoft Azure: docs link must start with …"), turns that field red, writes the reason under it, switches to the right language tab and jumps to it. The red mark goes away as you type.
- The LinkedIn field only accepts a link to one post (`/posts/`, `/feed/update/` or `/pulse/`) when publishing. Drafts may still hold any LinkedIn link.
- A docs link typed without the service name used to be dropped silently. Now the missing name is flagged.
- The save message no longer says the live site updates in a minute: that only becomes true in Stage 9 (deploy).
- S3 Glacier's original content was restored in a normal new commit, so the history still shows what happened.

**Check it yourself.** Open the admin page, pick a service, type `https://www.linkedin.com/in/you/` as the LinkedIn link and press Publish. The field turns red and explains why.

**Quiz.**

1. Why did "unpublish" pass CI when "publish" failed?
2. Why compute expected counts from the data instead of writing the number?
3. Why is the post-link rule only applied to published items?

<details><summary>Answers</summary>

1. After unpublishing, nothing real was published again, so the tests' hidden assumption was true again.
2. The data is meant to change every time you post; a test should check the rule ("the counter matches the data"), not today's number.
3. A draft may be half-finished. The strict rule matters only when the card goes public and visitors click the link.

</details>

**Senior-engineer note.** A test that breaks when the product is used normally is a broken test. When CI goes red, read the log before guessing: here the guess ("I saved too fast") was reasonable but the log told a different story in a minute.
