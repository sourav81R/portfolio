import { useEffect, useMemo, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Github,
  Lock,
  Wrench,
} from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { caseStudies, caseStudyBySlug, type CaseStudy } from '../data/caseStudies'
import { projectGroupLabels } from '../data/projects'
import { useAppStore } from '../store/useAppStore'
import { usePageMetadata } from '../hooks/usePageMetadata'
import { getCaseStudySeo } from '../lib/caseStudySeo'
import { COLLEGE } from '../constants/education'

const CaseStudyPage = () => {
  const { slug } = useParams<{ slug: string }>()
  const study = slug ? caseStudyBySlug[slug] : undefined
  const recordPageView = useAppStore((state) => state.recordPageView)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (slug) recordPageView(`/case-studies/${slug}`)
  }, [recordPageView, slug])

  /*
   * Memoised so the object identity is stable across renders - the metadata
   * effect depends on it, and a fresh object each render would re-run it in a
   * loop. Every case study names Sourav Chowdhury as author and points back at
   * the homepage Person node, so these pages reinforce that one entity.
   */
  // study.image is either a root-relative public path or a bundled asset URL;
  // getCaseStudySeo resolves both to the absolute URL Google requires. The
  // same builder produces the prerendered HTML, so the two always agree.
  const seo = useMemo(() => (study ? getCaseStudySeo(study, study.image) : undefined), [study])

  // Called before the early return so the hook order stays stable; the values
  // are placeholders when the slug is unknown and the page redirects anyway.
  usePageMetadata({
    title: seo?.title ?? 'Case Study - Sourav Chowdhury',
    description: seo?.description ?? 'Case study by Sourav Chowdhury, full stack developer.',
    path: seo?.path ?? `/case-studies/${slug ?? ''}`,
    noIndex: !study,
    ogType: 'article',
    structuredData: seo?.structuredData,
  })

  if (!study) {
    return <Navigate to="/" replace />
  }

  const index = caseStudies.findIndex((item) => item.slug === study.slug)
  const previous = index > 0 ? caseStudies[index - 1] : undefined
  const next = index < caseStudies.length - 1 ? caseStudies[index + 1] : undefined
  const hasProblem = study.problem.length > 0 || (study.constraints?.length ?? 0) > 0
  const hasSelfReported = study.impactMetrics.some((metric) => metric.basis === 'self-reported')

  return (
    <main
      id="main-content"
      className="min-h-screen bg-white px-4 py-10 text-gray-900 dark:bg-black dark:text-gray-300 sm:px-6 sm:py-12"
    >
      <div className="mx-auto max-w-5xl">
        <Link
          to="/#projects"
          className="group inline-flex items-center gap-2 rounded-full border-2 border-emerald-300 bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-[0_6px_0_0_rgb(4,120,87),0_18px_40px_-24px_rgba(16,185,129,0.8)] transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black sm:text-base"
        >
          <ArrowLeft
            size={18}
            aria-hidden="true"
            className="transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
          />
          Back to projects
        </Link>

        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-6"
        >
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded-full border border-green-500/40 px-2.5 py-1 text-green-700 dark:text-green-400">
              Case study
            </span>
            {study.group && (
              <span className="rounded-full border border-gray-300 px-2.5 py-1 text-gray-600 dark:border-gray-700 dark:text-gray-400">
                {projectGroupLabels[study.group].title}
              </span>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl md:text-5xl">
            {study.title}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-gray-700 dark:text-gray-200 sm:text-xl">
            {study.summary}
          </p>

          <dl className="mt-6 grid gap-4 rounded-2xl border border-gray-200 bg-gray-50/60 p-5 dark:border-gray-800 dark:bg-gray-900/40 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)]">
            <MetaItem label="Role">
              {study.role}
              <span className="block text-sm text-gray-500 dark:text-gray-400">
                By <Link to="/" className="underline">Sourav Chowdhury</Link>
              </span>
            </MetaItem>
            {study.duration && (
              <MetaItem label="Timeline">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} aria-hidden="true" />
                  {study.duration}
                </span>
              </MetaItem>
            )}
            {study.ownership && (
              <MetaItem label="What I owned" className="sm:col-span-2 md:col-span-1">
                {study.ownership}
              </MetaItem>
            )}
          </dl>

          <ul aria-label="Technologies" className="mt-5 flex flex-wrap gap-2">
            {study.tech.map((tech) => (
              <li
                key={tech}
                className="rounded-full border border-gray-300 px-2.5 py-1 text-xs text-gray-700 dark:border-gray-700 dark:text-gray-300"
              >
                {tech}
              </li>
            ))}
          </ul>

          {(study.demo || study.github) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {study.demo && (
                <a
                  href={study.demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:bg-white dark:text-black"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                  Live site
                </a>
              )}
              {study.github && (
                <a
                  href={study.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold transition-colors hover:border-green-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-gray-700"
                >
                  <Github size={16} aria-hidden="true" />
                  Source code
                </a>
              )}
            </div>
          )}
        </motion.header>

        <figure className="mt-8 overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
          <img
            src={study.image}
            alt={`${study.title} interface screenshot`}
            decoding="async"
            className="h-52 w-full object-cover object-top sm:h-64 md:h-80"
          />
        </figure>

        <section
          aria-labelledby="tldr-heading"
          className="mt-8 overflow-hidden rounded-2xl border border-emerald-500/20 bg-emerald-500/5"
        >
          <div className="border-l-4 border-emerald-500 p-5 sm:p-6">
            <h2
              id="tldr-heading"
              className="mb-4 font-mono text-xs uppercase tracking-[0.24em] text-emerald-700 dark:text-emerald-400"
            >
              At a glance
            </h2>
            <div className="grid gap-3 md:grid-cols-3">
              <TldrRow icon={AlertCircle} label="Problem" value={study.tldr.problem} accent="text-rose-500" />
              <TldrRow icon={Wrench} label="Built" value={study.tldr.built} accent="text-sky-500" />
              <TldrRow icon={CheckCircle2} label="Result" value={study.tldr.result} accent="text-emerald-500" />
            </div>
          </div>
        </section>

        {hasProblem && (
          <section className="mt-8 grid gap-5 lg:grid-cols-2">
            {study.problem.length > 0 && (
              <InfoCard title="Problem">
                <BulletList items={study.problem} />
              </InfoCard>
            )}
            {study.constraints && study.constraints.length > 0 && (
              <InfoCard title="Constraints">
                <BulletList items={study.constraints} />
              </InfoCard>
            )}
          </section>
        )}

        <section className="mt-8">
          <InfoCard title="Architecture">
            {study.diagram && <ArchitectureDiagram study={study} />}
            <div className="space-y-5">
              {study.architecture.map((section) => (
                <div key={section.title}>
                  <h3 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white sm:text-base">
                    {section.title}
                  </h3>
                  <BulletList items={section.items} />
                </div>
              ))}
            </div>
          </InfoCard>
        </section>

        {study.keyDecisions.length > 0 && (
          <section className="mt-8">
            <InfoCard title="Key engineering decisions">
              <BulletList items={study.keyDecisions} />
            </InfoCard>
          </section>
        )}

        {study.impactMetrics.length > 0 && (
          <section className="mt-8">
            <InfoCard title="Results and methodology">
              <div className="grid gap-3 md:grid-cols-3">
                {study.impactMetrics.map((metric) => (
                  <div key={metric.label} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        {metric.label}
                      </p>
                      {metric.basis === 'self-reported' && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          Self-reported
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">{metric.value}</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{metric.detail}</p>
                    {metric.method && (
                      <p className="mt-2 border-t border-gray-200 pt-2 text-xs leading-relaxed text-gray-500 dark:border-gray-800 dark:text-gray-400">
                        <span className="font-semibold">Method: </span>
                        {metric.method}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {hasSelfReported && (
                <p className="mt-4 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                  Figures marked self-reported come from the developer&apos;s own measurements during the project and have
                  not been independently verified.
                </p>
              )}
            </InfoCard>
          </section>
        )}

        {study.learnings.length > 0 && (
          <section className="mt-8">
            <InfoCard title="Lessons and trade-offs">
              <BulletList items={study.learnings} />
            </InfoCard>
          </section>
        )}

        {study.questions && study.questions.length > 0 && (
          <section className="mt-8">
            <InfoCard title="Questions">
              {study.questions.map(({ question, answer }) => (
                <div key={question} className="mb-5 last:mb-0">
                  <h3 className="font-semibold text-gray-900 dark:text-white">{question}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-700 dark:text-gray-300">{answer}</p>
                </div>
              ))}
            </InfoCard>
          </section>
        )}

        {study.confidentiality && (
          <p className="mt-8 flex items-start gap-2 rounded-xl border border-gray-200 p-4 text-sm leading-relaxed text-gray-600 dark:border-gray-800 dark:text-gray-400">
            <Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            {study.confidentiality}
          </p>
        )}

        {/*
          The bio is shown on long-form studies only. On a short derived page
          it made up about a third of the text and turned every such page into
          a partial duplicate of the others; the "By" link in the header and
          the JSON-LD author still attribute the page.
        */}
        {study.longForm ? (
          <section className="mt-8">
            <InfoCard title="About the developer">
              <p className="text-sm leading-relaxed">
                <Link to="/" className="underline">Sourav Chowdhury</Link> is a Full Stack Developer in Kolkata
                and a Computer Science &amp; Engineering graduate (2022–2026) of{' '}
                <a href={COLLEGE.url} className="underline">{COLLEGE.name} ({COLLEGE.shortName})</a>, {COLLEGE.location}.
              </p>
              <ContactLinks />
            </InfoCard>
          </section>
        ) : (
          <ContactLinks className="mt-8" />
        )}

        <nav aria-label="More case studies" className="mt-8 grid gap-3 sm:grid-cols-2">
          {previous ? <CaseStudyLink study={previous} direction="previous" /> : <span />}
          {next && <CaseStudyLink study={next} direction="next" />}
        </nav>
      </div>
    </main>
  )
}

const ContactLinks = ({ className = 'mt-4' }: { className?: string }) => (
  <div className={`${className} flex flex-wrap gap-4 text-sm`}>
    <Link to="/#contact" className="font-semibold text-green-700 underline dark:text-green-400">
      Get in touch
    </Link>
    <Link to="/#projects" className="underline">Explore all case studies</Link>
  </div>
)

const MetaItem = ({
  label,
  children,
  className = '',
}: {
  label: string
  children: ReactNode
  className?: string
}) => (
  <div className={className}>
    <dt className="font-mono text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</dt>
    <dd className="mt-1 text-sm leading-relaxed text-gray-800 dark:text-gray-200 sm:text-base">{children}</dd>
  </div>
)

/**
 * A simplified, anonymised architecture diagram built from data, so it stays
 * in step with the text and contains no screenshots of internal tools.
 * Semantically an ordered list of layers, each listing its components.
 */
const ArchitectureDiagram = ({ study }: { study: CaseStudy }) => (
  <figure className="mb-6">
    <ol className="space-y-2">
      {study.diagram?.map((layer, layerIndex) => (
        <li key={layer.layer}>
          {layerIndex > 0 && (
            <ArrowDown size={16} aria-hidden="true" className="mx-auto mb-2 text-gray-400 dark:text-gray-600" />
          )}
          <div className="grid gap-2 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:items-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
              {layer.layer}
            </p>
            <ul className="grid gap-2 sm:grid-flow-col sm:auto-cols-fr">
              {layer.nodes.map((node) => (
                <li
                  key={node.name}
                  className="rounded-xl border border-sky-500/25 bg-sky-500/5 px-3 py-2.5"
                >
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{node.name}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">{node.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ol>
    <figcaption className="mt-3 text-xs text-gray-500 dark:text-gray-400">
      Simplified architecture of {study.title}.
    </figcaption>
  </figure>
)

const CaseStudyLink = ({ study, direction }: { study: CaseStudy; direction: 'previous' | 'next' }) => (
  <Link
    to={`/case-studies/${study.slug}`}
    className={`group rounded-2xl border border-gray-200 p-4 transition-colors hover:border-green-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-gray-800 ${
      direction === 'next' ? 'sm:text-right' : ''
    }`}
  >
    <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
      {direction === 'previous' && <ArrowLeft size={14} aria-hidden="true" />}
      {direction === 'previous' ? 'Previous case study' : 'Next case study'}
      {direction === 'next' && <ArrowRight size={14} aria-hidden="true" />}
    </span>
    <span className="mt-1 block font-semibold text-gray-900 group-hover:text-green-700 dark:text-white dark:group-hover:text-green-400">
      {study.title}
    </span>
  </Link>
)

const InfoCard = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-5 dark:border-gray-800 dark:bg-gray-900/40 sm:p-6">
    <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-white sm:text-xl">{title}</h2>
    {children}
  </div>
)

const BulletList = ({ items }: { items: string[] }) => (
  <ul className="space-y-2">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-gray-700 dark:text-gray-300 sm:text-base">
        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-green-500" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
)

const TldrRow = ({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof AlertCircle
  label: string
  value: string
  accent: string
}) => (
  <div className="flex items-start gap-3 rounded-xl border border-gray-200/80 bg-white/70 p-3 dark:border-gray-800 dark:bg-gray-950/40">
    <span className={`mt-0.5 ${accent}`}>
      <Icon size={18} aria-hidden="true" />
    </span>
    <div>
      <h3 className="font-mono text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</h3>
      <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{value}</p>
    </div>
  </div>
)

export default CaseStudyPage
