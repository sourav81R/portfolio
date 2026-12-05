import type { CaseStudy } from '../data/caseStudies'
import { SITE_URL } from '../constants/site'

export { SITE_URL }

export type CaseStudySeo = {
  title: string
  description: string
  path: string
  canonicalUrl: string
  structuredData: Record<string, unknown>
}

/**
 * Single source for a case study's search metadata.
 *
 * Used by CaseStudyPage at runtime and by the build-time prerender in
 * scripts/sitemap.ts, so the HTML a crawler downloads and the page React
 * renders always agree on title, description, canonical URL and schema. When
 * those disagree, Google may pick the homepage canonical baked into the raw
 * HTML and fold the case study into it.
 *
 * `imageUrl` is passed in because a bundled image only has its final hashed
 * URL after the build; the page resolves it from the imported asset instead.
 */
export const getCaseStudySeo = (study: CaseStudy, imageUrl: string): CaseStudySeo => {
  const path = `/case-studies/${study.slug}`
  const canonicalUrl = `${SITE_URL}${path}`

  return {
    title: `${study.title} - Case Study by Sourav Chowdhury`,
    description: `${study.summary} Built with ${study.tech.slice(0, 4).join(', ')}.`,
    path,
    canonicalUrl,
    structuredData: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          '@id': `${canonicalUrl}#article`,
          headline: `${study.title} - Case Study`,
          description: study.summary,
          image: new URL(imageUrl, SITE_URL).toString(),
          // Every case study names the same Person node as the homepage, so
          // these pages reinforce one "Sourav Chowdhury" entity in search.
          author: {
            '@type': 'Person',
            '@id': `${SITE_URL}/#person`,
            name: 'Sourav Chowdhury',
            url: `${SITE_URL}/`,
          },
          creator: { '@id': `${SITE_URL}/#person` },
          publisher: { '@id': `${SITE_URL}/#person` },
          mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
          about: study.tech,
          keywords: study.tech.join(', '),
          inLanguage: 'en',
          isPartOf: { '@id': `${SITE_URL}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${canonicalUrl}#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Sourav Chowdhury', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: `${study.title} case study`, item: canonicalUrl },
          ],
        },
      ],
    },
  }
}
