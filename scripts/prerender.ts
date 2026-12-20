import { createServer, type Plugin, type Rollup } from 'vite'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { SITE_URL } from './sitemap'
import { COLLEGE } from '../src/constants/education'

type OutputAsset = Rollup.OutputAsset
type OutputBundle = Rollup.OutputBundle

type CaseStudyLike = {
  slug: string
  title: string
  summary: string
  role: string
  duration?: string
  tech: string[]
  tldr: { problem: string; built: string; result: string }
  image: string
  attribution?: string
  ownership?: string
  problem?: string[]
  constraints?: string[]
  diagram?: { layer: string; nodes: { name: string; detail: string }[] }[]
  architecture?: { title: string; items: string[] }[]
  impactMetrics?: { label: string; value: string; detail: string; basis?: string; method?: string }[]
  keyDecisions?: string[]
  learnings?: string[]
  confidentiality?: string
  questions?: { question: string; answer: string }[]
  longForm?: boolean
}

type SeoLike = {
  title: string
  description: string
  canonicalUrl: string
  structuredData: Record<string, unknown>
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

/** Stops a `</script>` inside a string from closing the JSON-LD block early. */
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

/**
 * Replaces exactly one match or fails the build. If index.html changes shape,
 * shipping a case-study page that still claims the homepage canonical would
 * be worse than no prerender, so a silent miss is not acceptable here.
 */
const replaceOnce = (
  html: string,
  pattern: RegExp,
  replacement: string | ((match: string, ...groups: string[]) => string),
  label: string
) => {
  const matches = html.match(new RegExp(pattern.source, `${pattern.flags.replace('g', '')}g`))
  if (matches?.length !== 1) {
    throw new Error(`prerender: expected one ${label} in index.html, found ${matches?.length ?? 0}`)
  }
  // A function replacement keeps `$` in content (e.g. a price in a summary)
  // literal instead of being read as a back-reference.
  return html.replace(pattern, typeof replacement === 'string' ? () => replacement : replacement)
}

const setMeta = (html: string, attr: 'name' | 'property', key: string, value: string) =>
  replaceOnce(
    html,
    new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`),
    `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`,
    `${attr}="${key}" meta tag`
  )

/**
 * The bundled ResumeIQ cover only has its hashed /assets/... name after the
 * build, so map the source path the SSR loader reports onto the emitted file.
 */
const resolveImageUrl = (image: string, bundle: OutputBundle): string => {
  if (!image.startsWith('/src/')) return image
  const source = image.slice(1)
  const asset = Object.values(bundle).find(
    (output): output is OutputAsset =>
      output.type === 'asset' &&
      (output.originalFileNames ?? []).some((name) => name.replace(/\\/g, '/').endsWith(source))
  )
  return asset ? `/${asset.fileName}` : '/og-preview-2026.png'
}

export const renderCaseStudyHtml = (template: string, study: CaseStudyLike, seo: SeoLike): string => {
  let html = template
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeHtml(seo.title)}</title>`, '<title>')
  html = setMeta(html, 'name', 'description', seo.description)
  html = setMeta(html, 'property', 'og:title', seo.title)
  html = setMeta(html, 'property', 'og:description', seo.description)
  html = setMeta(html, 'property', 'og:url', seo.canonicalUrl)
  html = setMeta(html, 'property', 'og:type', 'article')
  html = setMeta(html, 'name', 'twitter:title', seo.title)
  html = setMeta(html, 'name', 'twitter:description', seo.description)
  html = replaceOnce(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${seo.canonicalUrl}" />`,
    'canonical link'
  )

  // Same id usePageMetadata manages, so React updates this node in place
  // rather than adding a second copy of the schema after hydration.
  html = replaceOnce(
    html,
    /<\/head>/,
    `  <script type="application/ld+json" id="page-schema">${safeJson(seo.structuredData)}</script>\n  </head>`,
    '</head>'
  )

  html = replaceOnce(
    html,
    /<div id="seo-fallback">[\s\S]*?<\/div>/,
    [
      '<div id="seo-fallback">',
      `      <h1>${escapeHtml(study.title)} - Case Study by Sourav Chowdhury</h1>`,
      `      <p>${escapeHtml(study.summary)}</p>`,
      `      <p>By <a href="${SITE_URL}/">Sourav Chowdhury</a></p>`,
      `      <p>Role: ${escapeHtml(study.role)}${study.duration ? ` (${escapeHtml(study.duration)})` : ''}. Technologies: ${escapeHtml(study.tech.join(', '))}.</p>`,
      ...(study.ownership ? [`      <p>What I owned: ${escapeHtml(study.ownership)}</p>`] : []),
      `      <p>Problem: ${escapeHtml(study.tldr.problem)}</p>`,
      `      <p>What was built: ${escapeHtml(study.tldr.built)}</p>`,
      `      <p>Result: ${escapeHtml(study.tldr.result)}</p>`,
      ...renderStudyDetails(study),
      // Same rule as CaseStudyPage: the fixed bio only on long-form studies,
      // so short pages are not mostly shared boilerplate. The "By" link above
      // and the JSON-LD author already tie every page to the Person entity.
      ...(study.longForm
        ? [
            `      <h2>About the developer</h2><p>Sourav Chowdhury is a Full Stack Developer in Kolkata and a Computer Science &amp; Engineering graduate (2022&ndash;2026) of <a href="${COLLEGE.url}">${escapeHtml(COLLEGE.name)} (${COLLEGE.shortName})</a>, ${escapeHtml(COLLEGE.location)}.</p>`,
          ]
        : []),
      '    </div>',
    ].join('\n'),
    'seo-fallback block'
  )

  return html
}

/** Mirrors CaseStudyPage's section order, and skips empty sections as it does. */
const renderStudyDetails = (study: CaseStudyLike): string[] => {
  const list = (items: string[]) => `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
  const has = <T,>(items?: T[]): items is T[] => Boolean(items && items.length > 0)
  const metric = (item: NonNullable<CaseStudyLike['impactMetrics']>[number]) =>
    `<li>${escapeHtml(item.label)}: ${escapeHtml(item.value)}. ${escapeHtml(item.detail)}${
      item.basis === 'self-reported' ? ' (Self-reported.)' : ''
    }${item.method ? ` Method: ${escapeHtml(item.method)}` : ''}</li>`
  return [
    ...(has(study.problem) ? [`<h2>Problem</h2>${list(study.problem)}`] : []),
    ...(has(study.constraints) ? [`<h2>Constraints</h2>${list(study.constraints)}`] : []),
    '<h2>Architecture</h2>',
    ...(has(study.diagram)
      ? [list(study.diagram.map((layer) => `${layer.layer}: ${layer.nodes.map((node) => `${node.name} (${node.detail})`).join('; ')}`))]
      : []),
    ...(study.architecture ?? []).map((section) => `<h3>${escapeHtml(section.title)}</h3>${list(section.items)}`),
    ...(has(study.keyDecisions) ? [`<h2>Key engineering decisions</h2>${list(study.keyDecisions)}`] : []),
    ...(has(study.impactMetrics) ? [`<h2>Results and methodology</h2><ul>${study.impactMetrics.map(metric).join('')}</ul>`] : []),
    ...(has(study.learnings) ? [`<h2>Lessons and trade-offs</h2>${list(study.learnings)}`] : []),
    ...(study.questions ?? []).map(({ question, answer }) => `<h2>${escapeHtml(question)}</h2><p>${escapeHtml(answer)}</p>`),
    ...(study.confidentiality ? [`<p>${escapeHtml(study.confidentiality)}</p>`] : []),
  ]
}

/**
 * Adds plain links to every case study inside the homepage's crawler-visible
 * block. Links in the served HTML are how a crawler discovers the case-study
 * URLs from the homepage without waiting for a JavaScript render, and they
 * pass the homepage's authority to those pages.
 */
export const addCaseStudyLinks = (html: string, studies: CaseStudyLike[]): string =>
  replaceOnce(
    html,
    /(<div id="seo-fallback">[\s\S]*?)(\s*<\/div>)/,
    (_match, body, closing) =>
      [
        body,
        `      <h2>Case studies by Sourav Chowdhury</h2>`,
        '      <ul>',
        ...studies.map(
          (study) =>
            `        <li><a href="${SITE_URL}/case-studies/${study.slug}">${escapeHtml(study.title)} case study</a></li>`
        ),
        `      </ul>${closing}`,
      ].join('\n'),
    'seo-fallback block'
  )

/**
 * The route component's chunk plus every chunk it statically imports.
 *
 * Routes are lazy in main.tsx, so without help the browser only learns about
 * the homepage's App chunk after the entry script has downloaded and run:
 * HTML -> entry JS -> App JS -> render. Preloading the route's chunks from
 * the HTML removes that extra round trip from the critical path to the hero.
 */
const collectRouteChunks = (bundle: OutputBundle, moduleSuffix: string): string[] => {
  const chunks = Object.values(bundle).filter((output): output is Rollup.OutputChunk => output.type === 'chunk')
  const root = chunks.find((chunk) => chunk.facadeModuleId?.replace(/\\/g, '/').endsWith(moduleSuffix))
  if (!root) throw new Error(`prerender: no chunk found for ${moduleSuffix}`)

  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
  const seen = new Set<string>()
  const visit = (fileName: string) => {
    if (seen.has(fileName)) return
    seen.add(fileName)
    byName.get(fileName)?.imports.forEach(visit)
  }
  visit(root.fileName)
  return [...seen]
}

/** Adds <link rel="modulepreload"> for chunks the HTML does not already reference. */
export const addModulePreloads = (html: string, fileNames: string[]): string => {
  const links = fileNames
    .filter((fileName) => !html.includes(`/${fileName}"`))
    .map((fileName) => `    <link rel="modulepreload" crossorigin href="/${fileName}">`)
  if (links.length === 0) return html
  return replaceOnce(html, /\n[ \t]*<\/head>/, `\n${links.join('\n')}\n  </head>`, '</head>')
}

/**
 * Emits case-studies/<slug>/index.html with that page's own title,
 * description, canonical URL, schema and crawler-visible text.
 *
 * Without this, every case-study URL is served the homepage HTML and only
 * corrects itself once JavaScript runs. Vercel serves these files before the
 * SPA rewrite in vercel.json, and the app still boots from them normally.
 */
export default function prerenderCaseStudies(): Plugin {
  let root = process.cwd()

  return {
    name: 'prerender-case-studies',
    enforce: 'post',
    configurePreviewServer(server) {
      // Match the production rewrite before Vite's SPA fallback serves index.html.
      server.middlewares.use((request, _response, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost')
        const match = url.pathname.match(/^\/case-studies\/([a-z0-9-]+)\/?$/)
        if (match && existsSync(resolve(server.config.root, server.config.build.outDir, 'case-studies', match[1], 'index.html'))) {
          request.url = `/case-studies/${match[1]}/index.html${url.search}`
        }
        next()
      })
    },
    configResolved(config) {
      root = config.root
    },
    async generateBundle(_options, bundle) {
      const template = bundle['index.html']
      if (!template || template.type !== 'asset') {
        throw new Error('prerender: index.html was not found in the bundle')
      }

      const loader = await createServer({
        root,
        configFile: false,
        optimizeDeps: { noDiscovery: true, include: [] },
        logLevel: 'error',
        server: { middlewareMode: true, hmr: false },
        appType: 'custom',
      })

      try {
        const { caseStudies } = (await loader.ssrLoadModule('/src/data/caseStudies.ts')) as {
          caseStudies: CaseStudyLike[]
        }
        const { getCaseStudySeo } = (await loader.ssrLoadModule('/src/lib/caseStudySeo.ts')) as {
          getCaseStudySeo: (study: CaseStudyLike, imageUrl: string) => SeoLike
        }

        const homepage = String(template.source)
        const caseStudyPreloads = collectRouteChunks(bundle, 'src/pages/CaseStudyPage.tsx')

        for (const study of caseStudies) {
          const seo = getCaseStudySeo(study, resolveImageUrl(study.image, bundle))
          this.emitFile({
            type: 'asset',
            fileName: `case-studies/${study.slug}/index.html`,
            source: addModulePreloads(renderCaseStudyHtml(homepage, study, seo), caseStudyPreloads),
          })
        }

        template.source = addModulePreloads(
          addCaseStudyLinks(homepage, caseStudies),
          collectRouteChunks(bundle, 'src/App.tsx')
        )
      } finally {
        await loader.close()
      }
    },
  }
}
