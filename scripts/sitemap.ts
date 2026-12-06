import { createServer, type Plugin } from 'vite'
import { execFileSync } from 'node:child_process'

export const SITE_URL = 'https://sourav.is-a.dev'

type SitemapEntry = {
  path: string
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly'
  priority: string
  /** Files whose last commit date becomes this URL's <lastmod>. */
  sources: string[]
  /** Declared so the portrait is eligible for image results on the name query. */
  image?: { loc: string; title: string; caption: string }
}

/**
 * Last commit date (YYYY-MM-DD) touching any of `sources`, or `fallback` when
 * git is unavailable (e.g. a build from an exported archive).
 *
 * Google only trusts <lastmod> when it tracks real content changes. Stamping
 * every URL with the build date on each deploy teaches it to ignore the
 * field, which slows down re-crawling of pages that genuinely changed.
 */
const gitLastModified = (root: string, sources: string[], fallback: string): string => {
  try {
    const output = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...sources], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    return /^\d{4}-\d{2}-\d{2}$/.test(output) ? output : fallback
  } catch {
    return fallback
  }
}

const buildEntries = (slugs: string[]): SitemapEntry[] => [
  // The single-page site is the primary ranking target, so it carries top
  // priority. /dashboard is deliberately absent: it is noindex.
  {
    path: '/',
    changefreq: 'weekly',
    priority: '1.0',
    sources: ['index.html', 'src'],
    image: {
      // Versioned filename: Google caches image results by URL, so the photo
      // must change path to be re-crawled rather than served from its cache.
      loc: `${SITE_URL}/profile-2026.jpg`,
      title: 'Sourav Chowdhury - Full Stack Developer',
      caption:
        'Portrait of Sourav Chowdhury, a full stack developer based in Kolkata, India.',
    },
  },
  ...slugs.map(
    (slug): SitemapEntry => ({
      path: `/case-studies/${slug}`,
      changefreq: 'monthly',
      priority: '0.8',
      sources: ['src/data/projects.ts', 'src/data/caseStudies.ts', 'src/constants/education.ts', 'src/pages/CaseStudyPage.tsx', 'src/lib/caseStudySeo.ts'],
    })
  ),
]

export const renderSitemap = (root: string, lastmod: string, slugs: string[]): string => {
  if (!slugs.length || new Set(slugs).size !== slugs.length || slugs.some((slug) => !/^[a-z0-9-]+$/.test(slug))) {
    throw new Error('sitemap: case-study slugs must be nonempty, unique and URL-safe')
  }
  const escapeXml = (value: string) =>
    value.replace(/[&<>"']/g, (char) => {
      switch (char) {
        case '&':
          return '&amp;'
        case '<':
          return '&lt;'
        case '>':
          return '&gt;'
        case '"':
          return '&quot;'
        default:
          return '&apos;'
      }
    })

  const urls = buildEntries(slugs)
    .map(({ path, changefreq, priority, image, sources }) =>
      [
        '  <url>',
        `    <loc>${SITE_URL}${path}</loc>`,
        `    <lastmod>${gitLastModified(root, sources, lastmod)}</lastmod>`,
        `    <changefreq>${changefreq}</changefreq>`,
        `    <priority>${priority}</priority>`,
        ...(image
          ? [
              '    <image:image>',
              `      <image:loc>${escapeXml(image.loc)}</image:loc>`,
              `      <image:title>${escapeXml(image.title)}</image:title>`,
              `      <image:caption>${escapeXml(image.caption)}</image:caption>`,
              '    </image:image>',
            ]
          : []),
        '  </url>',
      ].join('\n')
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
${urls}
</urlset>
`
}

/**
 * Emits sitemap.xml at build time so the URL list is generated from the real
 * case-study data instead of a hand-maintained file that silently goes stale
 * whenever a case study is added.
 */
export default function sitemapPlugin(): Plugin {
  let root = process.cwd()

  return {
    name: 'emit-sitemap',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    async generateBundle() {
      const lastmod = new Date().toISOString().slice(0, 10)
      const loader = await createServer({
        root,
        configFile: false,
        logLevel: 'error',
        optimizeDeps: { noDiscovery: true, include: [] },
        server: { middlewareMode: true, hmr: false },
        appType: 'custom',
      })
      try {
        const { caseStudies } = await loader.ssrLoadModule('/src/data/caseStudies.ts') as { caseStudies: { slug: string }[] }
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: renderSitemap(root, lastmod, caseStudies.map((study) => study.slug)),
        })
      } finally {
        await loader.close()
      }
    },
  }
}
