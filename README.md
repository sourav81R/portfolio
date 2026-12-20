# Sourav Portfolio  

A React 19 + TypeScript portfolio built as a product-style frontend experience
rather than a static resume page. It combines animated sections, recruiter-focused
project browsing, route-based case studies, dashboard analytics, and PWA support
in a single Vite app.

**Live:** [sourav.is-a.dev](https://sourav.is-a.dev)

## What This App Includes

- Single-page portfolio with lazy-mounted sections for faster first load
- Dedicated routes for `/dashboard` and `/case-studies/:slug`
- Theme-aware UI with Framer Motion transitions and reduced-motion support
- Lenis smooth scrolling on desktop pointers, with native smooth scrolling on
  touch devices, reduced-motion settings, and constrained networks
- Command palette (Ctrl/Cmd + K), recruiter mode, and interaction analytics
- Searchable and reorderable projects with modal previews
- Canvas cursor effects, including a click burst that cycles through rainbow colours
- Draggable WhatsApp contact widget and a back-to-top action
- PWA manifest, service worker, and install prompt support
- Portfolio assistant with local project and profile knowledge, text and voice input, spoken replies, and optional AI fallback
- Section-level and app-level error boundaries
- Build-time sitemap generation, prerendered case-study HTML, and structured data for search

## Stack

- React 19
- TypeScript 5.9 (strict, with `noUnusedLocals` / `noUnusedParameters`)
- React Router DOM 7
- Tailwind CSS 3 (class-based dark mode)
- Framer Motion
- Zustand (with `persist`)
- Lenis
- Lucide React
- Vite 7 via `rolldown-vite`
- Vitest + Testing Library

## Portfolio Assistant

The assistant answers portfolio questions from its local knowledge base, remembers project context for follow-ups, supports browser speech recognition and spoken replies, and can navigate to portfolio sections. An optional Vercel serverless endpoint adds generative answers for questions the local brain cannot resolve.

The local Vite server and Vercel function both use the same server-side fallback. Set `GROQ_API_KEY` in `.env` for local development and in the Vercel project's server environment variables for production. The key must stay server-side and must not use a `VITE_` prefix. `GROQ_MODEL` is optional; see [`.env.example`](./.env.example) for the default model. Without a key, the local assistant continues to answer known portfolio questions.

### Fact allowlist

The browser picks which portfolio facts are relevant to a question and sends
them as `context`, but [`api/assistant.ts`](./api/assistant.ts) only accepts
strings that appear in the generated allowlist
[`api/_portfolio-knowledge.ts`](./api/_portfolio-knowledge.ts). Anything else
is dropped, so a direct caller cannot supply invented "facts" for the model to
repeat. The serverless function cannot import `src/data` itself, because
`projects.ts` imports an image that only Vite can resolve.

**After editing projects, experience, skills, education or certifications, run
`npm run assistant:knowledge`.** `knowledgeSnapshot.test.ts` fails while the
allowlist is stale.

Rate limiting prefers Vercel's own `x-vercel-forwarded-for` / `x-real-ip`
headers over the client-extendable `x-forwarded-for`. The limits live in
memory, so they are per serverless instance rather than global. Each Groq call
has its own timeout inside a 6s total budget, which stays under the browser's
6.5s wait.

### A note on the Vite setup

`vite` is aliased to `rolldown-vite` through both `devDependencies` and
`overrides` in [`package.json`](./package.json), so the Rust-based Rolldown
bundler replaces Rollup. Two consequences are worth knowing before changing the
build:

- **There is no `@vitejs/plugin-react`.** JSX is transformed by the bundler's
  built-in pipeline using the `"jsx": "react-jsx"` setting in
  [`tsconfig.app.json`](./tsconfig.app.json). The plugins in
  [`vite.config.ts`](./vite.config.ts) are all local: the sitemap emitter, the
  case-study prerender, and the dev-only `/api/assistant` middleware. Adding
  the React plugin back is unnecessary and would double-transform JSX.
- **Fast Refresh comes from the bundler, not the plugin.** If HMR behaves oddly,
  look at the `rolldown-vite` version rather than searching for React plugin
  options.

Vendor chunks are split by hand in `vite.config.ts` (`react-vendor`,
`router-vendor`, `motion-vendor`) so that editing portfolio content does not
invalidate the cached framework code.

## Routes

- `/` main portfolio
- `/dashboard` analytics dashboard (excluded from search indexing)
- `/case-studies/:slug` case study detail page
- unknown routes redirect to `/`

All three routes are lazy-loaded in [`src/main.tsx`](./src/main.tsx) and wrapped
in `PageTransition` inside an `AnimatePresence mode="wait"`.

## Homepage Sections

The homepage is composed in [`src/App.tsx`](./src/App.tsx).

1. `Hero` (eagerly imported, since it carries the LCP element)
2. `About`
3. `Experience`
4. `Skills`
5. `Projects`
6. `GitHubActivity`
7. `Education`
8. `Certifications`
9. `Contact`

Everything after `Hero` is `React.lazy`. Each one mounts through `LazySection`,
which is the part most likely to surprise you when editing a section:

- An `IntersectionObserver` with a `1200px` root margin mounts the section well
  before it scrolls into view, so the swap happens off-screen.
- `SECTION_MIN_HEIGHTS` reserves an approximate height per section, measured at
  a 412px-wide viewport. This exists because a flat placeholder let a section
  grow by 1600px on mount and shove the page content down mid-read. **If you add
  or substantially resize a section, add or update its entry in that map.**
- Deep links align once, `immediate`, on the next tick. Every section wrapper
  exists from the first render and lazy sections reserve their height, so the
  target is already in place; repeatedly re-aligning fought the visitor's own
  scrolling.

## Key Files

- [`src/App.tsx`](./src/App.tsx) handles homepage composition and viewport-aware section mounting.
- [`src/main.tsx`](./src/main.tsx) sets up routing, route transitions, theme bootstrapping, and service worker behavior.
- [`src/components/layout/Navbar.tsx`](./src/components/layout/Navbar.tsx) manages navigation, theme toggling, scroll progress, and dashboard access.
- [`src/components/layout/Footer.tsx`](./src/components/layout/Footer.tsx) holds the sitemap, contact details, and resume/dashboard links.
- [`src/components/common/CommandPalette.tsx`](./src/components/common/CommandPalette.tsx) provides keyboard-driven navigation, ghost-suggestion autocomplete, and quick actions.
- [`src/components/common/CursorSpiderEffect.tsx`](./src/components/common/CursorSpiderEffect.tsx) draws the cursor trail and the per-click colour-cycling web burst.
- [`src/components/sections/Projects.tsx`](./src/components/sections/Projects.tsx) contains filtering, fuzzy search, modal previews, and drag-based project ordering.
- [`src/components/sections/GitHubActivity.tsx`](./src/components/sections/GitHubActivity.tsx) fetches live stats from the public GitHub REST API. The calls are unauthenticated (60 requests/hour per IP, and about 10/minute for the search call), so results are cached in `localStorage` for 6 hours. A refused request keeps the last good numbers, or shows a dash rather than a misleading zero.
- [`src/components/common/ProjectFilterPanel.tsx`](./src/components/common/ProjectFilterPanel.tsx) is the projects filter UI: a segmented type control with live counts, search with clear/Escape, domain chips, a featured switch, and removable active-filter tags. It is purely presentational; all state stays in `Projects.tsx`.
- [`src/hooks/useProjectDiscovery.ts`](./src/hooks/useProjectDiscovery.ts) centralizes project filtering and recommendation logic.
- [`src/hooks/usePageMetadata.ts`](./src/hooks/usePageMetadata.ts) applies per-route title, description, and canonical URL.
- [`src/lib/caseStudySeo.ts`](./src/lib/caseStudySeo.ts) builds a case study's title, description, canonical URL and JSON-LD; shared by the page and the build-time prerender.
- [`src/lib/assistant/`](./src/lib/assistant/) holds the assistant: local knowledge and retrieval (`brain/`), the React hook, and speech services.
- [`api/assistant.ts`](./api/assistant.ts) is the Vercel function for the optional Groq fallback.
- [`src/providers/SmoothScrollProvider.tsx`](./src/providers/SmoothScrollProvider.tsx) uses Lenis for desktop pointers and native smooth scrolling for touch, reduced-motion, and constrained-network users.
- [`src/hooks/useConstrainedNetwork.ts`](./src/hooks/useConstrainedNetwork.ts) detects data-saver and slow links so optional animation and idle chunk prefetching do not compete with page content.
- [`src/store/useAppStore.ts`](./src/store/useAppStore.ts) stores recruiter mode, accent, analytics events, and project ordering.
- [`scripts/sitemap.ts`](./scripts/sitemap.ts) is a Vite plugin that emits `sitemap.xml` at build time.
- [`scripts/prerender.ts`](./scripts/prerender.ts) is a Vite plugin that emits `case-studies/<slug>/index.html` and adds case-study links to the homepage's crawler block.
- [`scripts/assistant-dev-api.ts`](./scripts/assistant-dev-api.ts) serves `/api/assistant` from the Vite dev server using the same handler as Vercel.
- [`scripts/generate-assistant-knowledge.mjs`](./scripts/generate-assistant-knowledge.mjs) regenerates the assistant's server-side fact allowlist.
- [`scripts/vitest.mjs`](./scripts/vitest.mjs) launches Vitest with a normalised Windows drive letter (see Testing).
- [`scripts/optimize-project-images.js`](./scripts/optimize-project-images.js) regenerates project covers from the sources in `assets/projects/`.
- [`scripts/optimize-above-fold-images.js`](./scripts/optimize-above-fold-images.js) generates the hero portrait `srcset` widths and the navbar logo WebP.

## State

Two Zustand stores, deliberately separate:

- [`useAppStore`](./src/store/useAppStore.ts) is persisted to `localStorage`
  under `portfolio-app-store` at schema `version: 2`, with a `migrate` that
  backfills the analytics shape. It holds `recruiterMode`, `accent`,
  `projectOrder`, and the analytics buckets. Events are capped at 400 and
  trimmed from the front, so the dashboard cannot grow unbounded.
  **Bump `version` and extend `migrate` when the persisted shape changes**,
  otherwise returning visitors hydrate a stale object.
- [`useCommandPalette`](./src/store/useCommandpalette.ts) is ephemeral open/close
  state only, intentionally not persisted.

Analytics are entirely local. Nothing is sent anywhere; `/dashboard` visualizes
the current browser's own `localStorage`, which is also why it is kept out of
search with a `noindex` (see SEO).

## Local Development

### Prerequisites

- Node.js 18+ (developed on 22.x; there is no `engines` field, so this is not enforced)
- npm

### Install

```bash
npm install
```

### Start

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Preview

```bash
npm run preview
```

### Test

```bash
npm run test
```

## Available Scripts

- `npm run dev` start the Vite dev server
- `npm run build` create a production build
- `npm run preview` preview the production build locally
- `npm run test` run the Vitest suite once
- `npm run test:watch` run Vitest in watch mode
- `npm run typecheck` type-check the app (`tsconfig.app.json`) and the Node
  side: config, scripts, API (`tsconfig.node.json`)
- `npm run assistant:knowledge` regenerate the assistant's fact allowlist after
  content changes

There is no `lint` script, and the build itself does not type-check, so run
`npm run typecheck` before deploying.

## Testing

The suite is deliberately narrow, covering logic and behaviour contracts rather
than markup:

- [`src/lib/recommendations.test.ts`](./src/lib/recommendations.test.ts) (2 tests)
  covers the recommendation scoring that drives recruiter mode.
- [`src/lib/sectionLoaders.test.ts`](./src/lib/sectionLoaders.test.ts) (4 tests)
  covers the lazy-section loader map and that prefetching ignores unknown ids
  and swallows failed imports.
- [`src/components/layout/Navbar.test.tsx`](./src/components/layout/Navbar.test.tsx)
  (6 tests) covers the mobile menu contract: open, Escape-to-close,
  outside-tap-to-close, rapid toggling, and the close-then-scroll ordering.
  It asserts behaviour, not animation timings.
- [`src/lib/assistant/knowledgeSnapshot.test.ts`](./src/lib/assistant/knowledgeSnapshot.test.ts)
  (2 tests) fails when the assistant allowlist is stale.
- [`src/lib/assistant/assistantApi.test.ts`](./src/lib/assistant/assistantApi.test.ts)
  (3 tests) covers the API handler, including that invented context is dropped.
- [`scripts/seo.test.ts`](./scripts/seo.test.ts) (15 tests) covers the homepage
  JSON-LD and crawler copy (including the education date's en dash), the
  case-study prerender, route modulepreloads, the sitemap, full project
  coverage, TejViral/Voteniti attribution and college details, and case-study
  content quality: no repeated TL;DR facts, GitHub links that point at GitHub,
  a method for every self-reported figure, complete flagship studies, and no
  pair of case-study pages sharing a quarter or more of their crawler text.

**Run tests through `npm test`, not `npx vitest` directly.** On Windows, a
folder opened as `d:\...` (lowercase drive, as VS Code often does) makes Vitest
load two copies of its runner, and every suite fails before running with
`Cannot read properties of undefined (reading 'config')` or `No test suite
found`. [`scripts/vitest.mjs`](./scripts/vitest.mjs) starts Vitest from the
uppercase path. It cannot live in `vite.config.ts`, because Vitest reads the
working directory before it loads any config.

Note that `matchMedia` is stubbed to report no reduced-motion preference, so a
real Lenis instance is constructed under test and `scrollTo` routes through it
rather than the native fallback. Tests asserting navigation should spy on
`Lenis.prototype.scrollTo`.

[`src/setupTests.ts`](./src/setupTests.ts) stubs `matchMedia` and
`ResizeObserver`, which jsdom does not implement and which Lenis and
`useReducedMotion` both call on init. Any component test added later will need
those stubs, so keep them in place.

Vitest is configured inside [`vite.config.ts`](./vite.config.ts) via
`vitest/config`, not in a separate config file.

## Project Structure

```text
portfolio/
  api/
    assistant.ts           Vercel function: optional Groq fallback for the assistant
    _portfolio-knowledge.ts  generated fact allowlist (npm run assistant:knowledge)
  assets/                  source art, kept out of the shipped bundle
    brand/                 logo source + regeneration notes
    profile/               full-resolution portrait source
    projects/              full-resolution project cover sources
    resume/                resume.html (legacy; resume.pdf is now supplied directly)
  public/
    images/                project assets, certificates, and resume PDF
    manifest.webmanifest   PWA manifest
    robots.txt             crawl rules, points at the sitemap
    sw.js                  service worker
    fonts/                 self-hosted Inter + Bebas Neue (Latin woff2)
    favicon.ico, icon-*    generated app icons
  scripts/
    sitemap.ts                       build-time sitemap generation
    prerender.ts                     build-time case-study HTML
    seo.test.ts                      SEO regression tests
    assistant-dev-api.ts             dev-server /api/assistant middleware
    generate-assistant-knowledge.mjs assistant allowlist generator
    vitest.mjs                       Windows-safe Vitest launcher
    optimize-project-images.js       cover derivative pipeline
    optimize-above-fold-images.js    hero portrait + navbar logo derivatives
  src/
    assets/                imported build-time assets
    components/
      common/              reusable UI, motion helpers, and modals
      layout/              navbar, footer, and banner components
      sections/            homepage sections
      system/              error boundaries
    constants/             shared UI maps and configuration
    data/                  project and case-study content
    hooks/                 reusable hooks
    lib/                   search, recommendations, motion, SEO helpers, and the assistant
    pages/                 route-level pages
    providers/             smooth scroll provider
    store/                 Zustand stores
    App.tsx                homepage composition
    main.tsx               app entry and routing
  index.html
  tailwind.config.js
  vercel.json
  vite.config.ts
```

Each directory under `assets/` carries its own README explaining the source
geometry and how to regenerate the shipped derivative. Read those before
replacing any image.

## Content

Project and case-study content is data, not markup. Adding work means editing
[`src/data/projects.ts`](./src/data/projects.ts) and, if it warrants a long-form
write-up, [`src/data/caseStudies.ts`](./src/data/caseStudies.ts). Then run
`npm run assistant:knowledge` so the assistant's server-side allowlist matches.

There are currently 18 projects and 18 case studies. Each project carries two
classifications:

- `type` - the primary filter in the projects section: `Frontend` (4),
  `Full Stack` (7), or `Software` (7). Labels live in `projectTypeLabels` /
  `projectTypeFilterLabels`, and the chip order is `projectTypes`, all in
  `projects.ts`. The chip counts come from `useProjectDiscovery` and respect the
  domain, featured, and search filters, so a count always matches what clicking
  the chip shows.
- `category` - the secondary "Domain" filter: `Web`, `AI`, `Mobile`, `Realtime`.

### Layout

The Projects section is a header, the filter panel, and one grid. The header
links the TejViral and Voteniti case studies by name. The grid shows six
cards, then "N more projects available" with a View More / View Less toggle.
Each card shows the cover, type, role, description, the first four
technologies, and Preview / Case study / Live actions. The `impact` line
appears on cards only in recruiter mode, as "Recruiter Highlight".

`flagshipSlugs` in `projects.ts` (TejViral, Voteniti, Oneisok) is not a
separate strip on the page; it marks the studies `seo.test.ts` requires to
be complete. Every project also has a `group` (`Production`, `Personal` or
`Practice`), shown as a label on its case-study page. The grid has no group
headings.

### Project order

The grid is sorted by `recruiterPriority` (highest first), not by array
position or by the drag order saved in `localStorage`. Drag order only breaks
ties between equal priorities. A search ranks by relevance first. The current
order is TejViral (20), Voteniti (19), the Oneisok website (18), Satyanarayan
Travel (17), Avatar Ink (16), Darjeeling Hair Company (15.5), Sonam's Clothing
(15), OneisOk Legal (14) and ResumeIQ (12), followed by earlier work at 9 and
below (where some ties exist and fall back to drag order). The priorities
already keep production work ahead of personal builds and practice projects.
To promote a project, raise its `recruiterPriority`; keep the top values unique
so ties do not fall back to per-visitor drag order.

### Case study routes and attribution

Every project has a `/case-studies/<slug>` route, covering Frontend, Full Stack,
and Software work. The route uses `caseStudySlug` when supplied, otherwise the
project's own slug.

Long-form studies (TejViral, Voteniti, Oneisok, ResumeIQ, Foodooza, PollRoom,
EstatePerks, VerifyAI, Quiz App, Employee Management) live in `detailedCaseStudies`. The page renders them in this
order: one-line outcome (`summary`), role, timeline and ownership, the TL;DR,
problem and constraints, a data-driven architecture diagram (`diagram`),
architecture detail, key decisions, results and methodology, lessons and
trade-offs, questions, a confidentiality note for closed-source work, and an
"About the developer" bio.
Empty sections are skipped. Title, role, stack, live URL and group always come from
the project record, so a study cannot drift from its card.

The remaining studies are derived from `projects.ts` and state each fact once:
the TL;DR carries problem, approach and result, and the contributions list
carries the detail. `seo.test.ts` fails if a TL;DR sentence is repeated
elsewhere on the page.

Derived studies deliberately omit the "About the developer" bio (`longForm`
is false). On a 150-word page that fixed paragraph was a third of the text,
so a duplicate-content crawl reported every derived page as a partial copy of
the others. Keep shared, fixed copy off case-study pages; `seo.test.ts` fails
if any two pages share 25% or more of their crawler-visible text.

**Metrics:** set `basis: 'self-reported'` on any measured figure, with a
`method` explaining how it was obtained (a test enforces this). The page
labels those figures and notes that they are not independently verified.
Questions are only for genuinely new information; do not restate the page.
`github` must point at github.com (also enforced), so a "Source code" button
never opens a demo.

TejViral (`/case-studies/tejviral`) and Voteniti (`/case-studies/voteniti`)
attribute the work through a visible "Who built ...?" question whose answer is
the developer credit (the standalone attribution paragraph was removed).
TejViral credits Sourav for building the full platform at Oneisok Digital
Solution; do not describe it as a rebuild or conversion. Voteniti credits his
full-stack work at Oneisok Digital Solution.
Team projects retain their narrower contribution roles. Do not add unsupported
ownership claims, client testimonials, traffic figures, or performance metrics.

Both sitemap and prerender load the actual case-study collection through Vite's
SSR loader, including derived studies. There is no separate URL list to update.
Project cards and modals expose real links to the case studies.
The prerender plugin also maps extensionless case-study URLs to their generated
HTML in `npm run preview`, matching the explicit Vercel rewrite.

College details live in `src/constants/education.ts` and appear in Education,
the case-study author biography, and the assistant. The homepage's two Person
JSON-LD copies also include the college's address; keep them in sync. The campus
location was checked against [GKCEM's contact page](https://www.gkcem.ac.in/contact-us/).

### Closed-source work

Professional and client work (Voteniti, the oneisok.co website, OneisOk Legal,
TejViral, Satyanarayan Travel, Avatar Ink, Darjeeling Hair Company, and Sonam's
Clothing) is listed in
`projects.ts` and now has public case studies describing the published engineering
contributions. Private repositories and unpublished implementation details remain private.

Two type fields are optional so closed-source work renders honestly rather than
linking somewhere dead:

- `ProjectRecord.github` - omitted for all closed-source work, whose cards show
  live-demo and case-study links. The GitHub action is skipped when there is no repo.
- `ExperienceEntry.credential` - the current role has no completion
  certificate, so its card renders a single "View Details" action.

`liveUrl` points at each product's canonical host: `voteniti.in` serves 200
directly, while `oneisok.co` 307-redirects to `www.oneisok.co`, so the `www`
form is linked to save visitors a redirect. Sonam's Clothing lives at
`sonamsclothing.com` (no hyphen); `sonams-clothing.com` does not resolve.

### Project cover images

Covers are optimized derivatives, not the originals. Full-resolution sources
live in [`assets/projects/`](./assets/projects/) (out of the bundle); the site
serves 1200x675 WebP with a JPEG twin from `public/images/`. This turns roughly
3.4 MB of PNG into about 190 KB. `handleCoverError` in `Projects.tsx` falls
back WebP -> JPEG -> generic preview.

`sharp` is intentionally not a dependency. The pipeline runs by hand when a
cover changes:

```bash
npm install --no-save sharp
node scripts/optimize-project-images.js
```

### Brand assets

Icons are generated from `assets/brand/logo-source.png`. See
[`assets/brand/README.md`](./assets/brand/README.md) for the crop geometry, why
two files stay opaque, and how to regenerate them.

## SEO

- `sitemap.xml` is generated during `npm run build` from the case-study data in
  [`src/data/caseStudies.ts`](./src/data/caseStudies.ts), so it cannot drift out
  of sync when a case study is added. The plugin loads the collection through
  Vite, which resolves its image imports, and rejects empty, duplicate, or
  invalid slugs before emitting the sitemap.
- Each URL's `<lastmod>` is the last **git commit** date of the files behind
  it, not the build date. Stamping every URL on every deploy teaches Google to
  ignore the field. Uncommitted edits therefore do not move `lastmod` until
  they are committed; without git, the build date is used.
- **Case studies are prerendered.** [`scripts/prerender.ts`](./scripts/prerender.ts)
  emits `case-studies/<slug>/index.html` with that page's own title,
  description, canonical URL, Open Graph tags, `Article`, project `CreativeWork`,
  and `BreadcrumbList` JSON-LD. Full contributions, outcomes, questions, author
  attribution, and college details are present before JavaScript runs. Without it, every case-study URL served the
  homepage HTML and canonical until JavaScript ran, which risks Google folding
  those pages into the homepage. The metadata comes from
  [`src/lib/caseStudySeo.ts`](./src/lib/caseStudySeo.ts), the same builder
  `CaseStudyPage` uses, so raw and rendered HTML agree. It also adds links to
  every case study inside the homepage's `#seo-fallback` block. The build
  throws if `index.html` no longer has the tags it rewrites.
- [`public/robots.txt`](./public/robots.txt) allows everything except `/api/`,
  explicitly welcomes AI search crawlers, and points at the sitemap.
  `/dashboard` is **not** disallowed on purpose. It is kept out of the index
  by an `X-Robots-Tag: noindex` header in `vercel.json` plus a `noindex` meta
  tag, and a robots `Disallow` would stop Google from ever seeing either.
- [`index.html`](./index.html) carries the canonical URL and Person / WebSite /
  ProfilePage / BreadcrumbList JSON-LD. The `Person` node is written inline
  under `ProfilePage.mainEntity` rather than as an `@id` reference, because
  Google's ProfilePage validator does not resolve cross-node references; both
  copies share one `@id`, so JSON-LD merges them into a single node.
  **Edit both copies together**: `scripts/seo.test.ts` fails if they differ.
  Bump `ProfilePage.dateModified` when profile facts change.
- [`vercel.json`](./vercel.json) 301-redirects the Vercel deployment host to the
  canonical domain so ranking signals are not split across duplicates.
- Client-rendered routes set their own metadata via `usePageMetadata`.

## Performance

The notes below each fix a specific Lighthouse finding. Keep them in mind when
editing the hero or `index.html`.

### Fonts

Inter (variable, weights 400-800) and Bebas Neue are **self-hosted** in
`public/fonts/` (Latin subsets from `@fontsource`, OFL-1.1). They are
preloaded, and their `@font-face` rules are inline in `index.html`, so they
download alongside the JS instead of waiting for the CSS bundle. Google Fonts
was a three-hop third-party chain (HTML -> fonts.googleapis.com CSS ->
fonts.gstatic.com file). `vercel.json` caches `/fonts/*` for a year as
immutable, so **give a changed font file a new name**.

`Inter Fallback` is Arial with Inter's metrics (`size-adjust` and the overrides),
so text that paints before Inter arrives takes nearly the same space and does
not rewrap when the font swaps.

To update a font: `npm install --no-save @fontsource-variable/inter
@fontsource/bebas-neue`, copy the `*-latin-*` `.woff2` files into
`public/fonts/`, and keep the filenames in the preloads and `@font-face`
rules in step.

### Images on first paint

- The hero portrait ships 400w / 600w / 800w WebP via `srcset`. The preload in
  `index.html` uses the **same** `imagesrcset` and `imagesizes`; if the two
  disagree, the browser downloads the portrait twice.
- The navbar logo is `logo-96.webp` (about 5 KB) rather than `icon-192.png`
  (44 KB), which renders at 32 CSS px. `icon-192.png` stays for the manifest.
- Regenerate both with `npm install --no-save sharp` then
  `node scripts/optimize-above-fold-images.js`.

### Route chunks

Routes are lazy, so the browser would only discover the homepage `App` chunk
after the entry script ran. `scripts/prerender.ts` adds `modulepreload` links
for `App` and its imports to the homepage HTML, and for `CaseStudyPage` to the
case-study pages, removing a round trip before the hero can render.

### Layout stability (CLS)

- `OpenToWorkBanner` reads its dismissed state **synchronously** and sets
  `--banner-offset` in a layout effect. Showing it from a normal effect
  inserted a 44px bar after first paint and pushed the page down.
- `WordCycle` and the hero's typing badge **reserve the width of their longest
  phrase** with invisible copies in the same grid cell. Growing text used to
  rewrap the hero row and shift everything below it on every cycle. If you add
  a longer phrase, nothing else needs changing.
- Avoid reading layout (`getBoundingClientRect`, `offsetWidth`) synchronously
  in mount effects; the navbar's first section measurement runs in
  `requestAnimationFrame` for this reason (Lighthouse's "forced reflow").

## Service Worker

[`public/sw.js`](./public/sw.js) precaches the shell and is registered only in
production. In development, `main.tsx` actively unregisters any existing worker
and clears caches prefixed `sourav-portfolio-`, so a stale production worker
cannot shadow the dev server.

**Bump `CACHE_NAME` (currently `sourav-portfolio-v19`) whenever a cached asset
such as an icon changes**, or returning visitors keep the old copy.

## Deployment

Deployed on Vercel. [`vercel.json`](./vercel.json) handles:

- the canonical-host 301 redirect
- SPA rewrites, scoped to extension-less paths so real files still resolve.
  An explicit case-study rewrite serves `/case-studies/<slug>/index.html`
  before the generic SPA rewrite, so crawlers receive the page's own HTML
- `X-Robots-Tag: noindex, follow` on `/dashboard`
- immutable year-long caching for `/assets/*`, whose filenames are hashed
- `must-revalidate` plus explicit content types for `robots.txt`, `sitemap.xml`,
  and `sw.js`, which must never be served stale

### Search rollout after deployment

After deploying, inspect `/case-studies/tejviral` and `/case-studies/voteniti`
in Google Search Console, confirm Google sees their own canonical URLs, and
submit `https://sourav.is-a.dev/sitemap.xml`. Request indexing of the two priority
pages. Monitor impressions and queries rather than assuming a fixed ranking.
Where authorized, an accurate developer credit on the TejViral and Voteniti
websites linking to these case studies can corroborate the portfolio's attribution.
Changes to those external sites are not part of this repository.

Structured data describes visible facts; it does not guarantee indexing,
rich results, a particular answer snippet, or first place. See
[Google's SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
