import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { addCaseStudyLinks, addModulePreloads, renderCaseStudyHtml } from './prerender'
import { renderSitemap } from './sitemap'
import { caseStudies } from '../src/data/caseStudies'
import { projects } from '../src/data/projects'
import { getCaseStudySeo } from '../src/lib/caseStudySeo'

const root = resolve(__dirname, '..')
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8')

const readJsonLd = (html: string) => {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
  if (!match) throw new Error('no JSON-LD block in index.html')
  return JSON.parse(match[1]) as { '@graph': Array<Record<string, unknown>> }
}

const study = {
  slug: 'demo',
  title: 'Demo $& App',
  summary: 'Saves users $5 & <time>.',
  role: 'Full Stack Developer',
  duration: '2026',
  tech: ['React', 'Node.js'],
  tldr: { problem: 'p', built: 'b', result: 'r' },
  image: '/demo.png',
}

const seo = {
  title: 'Demo $& App - Case Study by Sourav Chowdhury',
  description: 'Saves users $5 & <time>.',
  canonicalUrl: 'https://sourav.is-a.dev/case-studies/demo',
  structuredData: { '@context': 'https://schema.org', headline: '</script>' },
}

describe('homepage structured data', () => {
  it('is valid JSON with one Person entity described identically in both places', () => {
    const graph = readJsonLd(indexHtml)['@graph']
    const person = graph.find((node) => node['@type'] === 'Person')
    const profile = graph.find((node) => node['@type'] === 'ProfilePage')
    const { mainEntityOfPage: _a, ...personFacts } = person ?? {}
    const { mainEntityOfPage: _b, ...profileFacts } = (profile?.mainEntity ?? {}) as Record<string, unknown>
    expect(person?.name).toBe('Sourav Chowdhury')
    expect(profileFacts).toEqual(personFacts)
  })
})

describe('case-study prerender', () => {
  const html = renderCaseStudyHtml(indexHtml, study, seo)

  it('replaces the homepage canonical, title and description', () => {
    expect(html).toContain('<link rel="canonical" href="https://sourav.is-a.dev/case-studies/demo" />')
    expect(html).not.toContain('<link rel="canonical" href="https://sourav.is-a.dev/" />')
    expect(html).toContain('<title>Demo $&amp; App - Case Study by Sourav Chowdhury</title>')
    expect(html).toContain('content="Saves users $5 &amp; &lt;time&gt;."')
    expect(html).toContain('<meta property="og:type" content="article" />')
  })

  it('keeps one canonical and cannot be broken out of the JSON-LD script', () => {
    expect(html.match(/rel="canonical"/g)).toHaveLength(1)
    expect(html).toContain('"headline":"\\u003c/script>"')
  })

  it('adds modulepreload links once, skipping chunks the HTML already loads', () => {
    const base = '<head>\n    <script type="module" src="/assets/index-a.js"></script>\n  </head>'
    const out = addModulePreloads(base, ['assets/index-a.js', 'assets/App-b.js'])
    expect(out).toContain('<link rel="modulepreload" crossorigin href="/assets/App-b.js">')
    expect(out).not.toContain('modulepreload" crossorigin href="/assets/index-a.js"')
    expect(out.match(/<\/head>/g)).toHaveLength(1)
  })

  it('puts case-study links in the homepage crawler block', () => {
    const home = addCaseStudyLinks(indexHtml, [study])
    expect(home).toContain('<a href="https://sourav.is-a.dev/case-studies/demo">Demo $&amp; App case study</a>')
  })
})

describe('sitemap', () => {
  it('lists the homepage and every case study with a valid lastmod', () => {
    const xml = renderSitemap(root, '2026-01-01', caseStudies.map((item) => item.slug))
    expect(xml).toContain('<loc>https://sourav.is-a.dev/</loc>')
    expect(xml).toContain('<loc>https://sourav.is-a.dev/case-studies/resumeiq</loc>')
    expect(xml).not.toContain('/dashboard')
    for (const item of caseStudies) expect(xml).toContain(`<loc>https://sourav.is-a.dev/case-studies/${item.slug}</loc>`)
    for (const [, date] of xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })
})

describe('project attribution and discovery', () => {
  it('provides one case study for every project and preserves contribution scope', () => {
    expect(new Set(caseStudies.map((item) => item.slug)).size).toBe(projects.length)
    for (const project of projects) {
      const item = caseStudies.find((entry) => entry.slug === (project.caseStudySlug ?? project.slug))
      expect(item?.role).toBe(project.role)
      expect(item?.attribution).toContain('Sourav Chowdhury')
    }
    expect(caseStudies.find((item) => item.slug === 'verifyai')?.attribution).toContain('Team Member & Frontend Lead')
  })

  it.each(['tejviral', 'voteniti'])('serves %s attribution, full contributions and college details before JavaScript', (slug) => {
    const item = caseStudies.find((entry) => entry.slug === slug)!
    const metadata = getCaseStudySeo(item, item.image)
    const html = renderCaseStudyHtml(indexHtml, item, metadata)
    expect(html).toContain('Sourav Chowdhury built')
    expect(html).toContain('Oneisok Digital Solution')
    expect(html).toContain('Who built')
    expect(html).toContain('Baruipur')
    expect(html).toContain('Greater Kolkata College of Engineering &amp; Management')
    expect(html).toContain('Implementation and engineering contributions')
    expect(metadata.structuredData).toMatchObject({ '@graph': expect.arrayContaining([
      expect.objectContaining({ '@type': 'CreativeWork', contributor: expect.objectContaining({ name: 'Sourav Chowdhury' }) }),
    ]) })
  })
})
