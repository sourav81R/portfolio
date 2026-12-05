import { createServer, type Plugin, type Rollup } from 'vite'
import { SITE_URL } from './sitemap'

type OutputAsset = Rollup.OutputAsset
type OutputBundle = Rollup.OutputBundle

type CaseStudyLike = {
  slug: string
  title: string
  summary: string
  role: string
  duration: string
  tech: string[]
  tldr: { problem: string; built: string; result: string }
  image: string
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
      `      <p>Role: ${escapeHtml(study.role)} (${escapeHtml(study.duration)}). Technologies: ${escapeHtml(study.tech.join(', '))}.</p>`,
      `      <p>Problem: ${escapeHtml(study.tldr.problem)}</p>`,
      `      <p>What was built: ${escapeHtml(study.tldr.built)}</p>`,
      `      <p>Result: ${escapeHtml(study.tldr.result)}</p>`,
      `      <p><a href="${SITE_URL}/">Sourav Chowdhury - Full Stack Developer portfolio</a></p>`,
      '    </div>',
    ].join('\n'),
    'seo-fallback block'
  )

  return html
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
    apply: 'build',
    enforce: 'post',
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
