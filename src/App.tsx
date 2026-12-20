import {
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import OpenToWorkBanner from './components/layout/OpenToWorkBanner'
import Hero from './components/sections/Hero'
import CommandPalette from './components/common/CommandPalette'
import PwaInstallPrompt from './components/common/PwaInstallPrompt'
import AmbientBackground from './components/common/AmbientBackground'
import CursorSpiderEffect from './components/common/CursorSpiderEffect'
import FloatingActions from './components/common/FloatingActions'
import PortfolioAssistant from './components/common/PortfolioAssistant'
import SectionErrorBoundary from './components/system/SectionErrorBoundary'
import { useAppStore } from './store/useAppStore'
import { useSmoothScroll } from './providers/SmoothScrollProvider'
import { usePageMetadata } from './hooks/usePageMetadata'
import useCoarsePointer from './hooks/useCoarsePointer'
import useConstrainedNetwork from './hooks/useConstrainedNetwork'
import { prefetchSection, sectionLoaders } from './lib/sectionLoaders'

const About = lazy(sectionLoaders.about)
const Experience = lazy(sectionLoaders.experience)
const Skills = lazy(sectionLoaders.skills)
const Projects = lazy(sectionLoaders.projects)
const GitHubActivity = lazy(sectionLoaders.github)
const Education = lazy(sectionLoaders.education)
const Certifications = lazy(sectionLoaders.certifications)
const Contact = lazy(sectionLoaders.contact)

const sectionOrder = [
  'about',
  'experience',
  'skills',
  'projects',
  'github',
  'education',
  'certifications',
  'contact',
] as const

/**
 * Approximate rendered height of each lazy section, in px.
 *
 * The placeholder has to stand in for the real thing closely enough that
 * mounting does not move the content below it. A flat 96px card meant a
 * section could grow by more than 1600px the moment it mounted, shoving
 * everything after it down the page; on a phone that reads as the page
 * scrolling itself back towards the top.
 *
 * These are measured at a 412px-wide viewport, which is the worst case - the
 * same content is shorter on a desktop layout, and a placeholder that is
 * slightly too tall collapses harmlessly below the fold instead of displacing
 * what you are reading.
 */
const SECTION_MIN_HEIGHTS: Record<string, number> = {
  about: 1600,
  experience: 1900,
  // +350px for the Testing & Quality category.
  skills: 3650,
  // Header, filter rows and the first six cards. The three "Recommended"
  // cards appear only after a search, so they are not reserved here.
  projects: 3400,
  github: 1150,
  education: 2350,
  certifications: 1850,
  contact: 1500,
}

const SectionFallback = ({ minHeight }: { minHeight?: number }) => {
  const reduceMotion = useReducedMotion()
  const isConstrainedNetwork = useConstrainedNetwork()
  const useStaticPlaceholder = reduceMotion || isConstrainedNetwork

  return (
    <div
      className="px-4 py-20 sm:px-6 sm:py-24 lg:py-28"
      style={minHeight ? { minHeight } : undefined}
    >
      <motion.div
        className="mx-auto h-24 max-w-6xl rounded-2xl border border-gray-200/70 bg-gray-100/60 dark:border-gray-800/70 dark:bg-gray-900/40"
        animate={useStaticPlaceholder ? undefined : { opacity: [0.55, 0.95, 0.55] }}
        transition={
          useStaticPlaceholder
            ? undefined
            : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
        }
      />
    </div>
  )
}

const SectionDivider = () => (
  <div className="pointer-events-none absolute inset-x-0 bottom-0">
    <div className="h-[2px] w-screen bg-emerald-300/75 shadow-[0_0_20px_rgba(52,211,153,0.34)] dark:bg-emerald-200/70" />
    <div className="h-[4px] w-screen bg-gradient-to-r from-emerald-400/28 via-emerald-300/78 to-emerald-400/28 shadow-[0_0_28px_rgba(52,211,153,0.3)] dark:from-emerald-300/22 dark:via-emerald-200/68 dark:to-emerald-300/22" />
  </div>
)

function App() {
  const location = useLocation()
  const recordPageView = useAppStore((state) => state.recordPageView)
  const activeHash = location.hash.replace('#', '')
  const { scrollTo } = useSmoothScroll()
  const isCoarsePointer = useCoarsePointer()
  const isConstrainedNetwork = useConstrainedNetwork()

  // Restores the homepage title and canonical URL when returning from a
  // case study, which sets its own.
  usePageMetadata({
    title: 'Sourav Chowdhury | Full Stack Developer in Kolkata',
    description:
      'Sourav Chowdhury, Full Stack Developer in Kolkata, built the TejViral platform and Voteniti at Oneisok Digital Solution. Explore projects and case studies.',
    path: '/',
  })

  useEffect(() => {
    recordPageView(location.pathname || '/')
  }, [location.pathname, recordPageView])

  /*
   * Warm every section's chunk once the browser is idle on an unconstrained
   * connection. On slow/data-saver connections, wait until the section is
   * approaching or the visitor explicitly navigates to it.
   *
   * Mounting still happens on intersection, so this changes nothing about
   * when a section renders - it only means the code is already in memory
   * when that moment arrives, instead of a network round-trip starting then.
   * Scrolling quickly, or jumping straight to Contact, no longer waits on
   * eight separate fetches.
   *
   * Sequential rather than parallel: firing eight imports at once would
   * contend with images and fonts still loading, which is the opposite of
   * the goal. requestIdleCallback yields between each, so this only ever
   * uses time the browser has spare.
   */
  useEffect(() => {
    // Section imports are requested on approach instead, so optional prefetch
    // traffic cannot compete with the initial page on 3G or data-saver plans.
    if (isConstrainedNetwork || isCoarsePointer) return

    const idle =
      window.requestIdleCallback?.bind(window) ??
      ((cb: IdleRequestCallback) =>
        window.setTimeout(
          () => cb({ didTimeout: false, timeRemaining: () => 0 } as IdleDeadline),
          300
        ))
    const cancelIdle =
      window.cancelIdleCallback?.bind(window) ??
      ((id: number) => window.clearTimeout(id))

    const queue = [...sectionOrder]
    let handle = 0
    let cancelled = false

    const pump = () => {
      if (cancelled) return
      const next = queue.shift()
      if (!next) return
      prefetchSection(next)
      handle = idle(pump, { timeout: 2000 }) as number
    }

    handle = idle(pump, { timeout: 2000 }) as number

    return () => {
      cancelled = true
      cancelIdle(handle)
    }
  }, [isCoarsePointer, isConstrainedNetwork])

  useEffect(() => {
    if (!location.hash) return

    const targetId = location.hash.replace('#', '')
    if (!targetId) return

    // Every section wrapper is present immediately, and lazy sections reserve
    // their layout space below. Align once on initial deep-link navigation;
    // repeatedly forcing scrollTo here fights the visitor's own scroll input.
    const timeoutId = window.setTimeout(() => {
      const target = document.getElementById(targetId)
      if (target) scrollTo(target, { immediate: true })
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [location.hash, scrollTo])

  return (
    <div className="relative min-h-screen bg-transparent text-gray-900 dark:text-gray-300">
      {/* First focusable element: lets keyboard users skip the navbar. */}
      <a
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          const main = document.getElementById('main-content')
          main?.focus({ preventScroll: true })
          if (main) scrollTo(main, { immediate: true })
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-gray-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400 dark:focus:bg-white dark:focus:text-black"
      >
        Skip to main content
      </a>
      <CommandPalette />
      <PwaInstallPrompt />
      <AmbientBackground />
      <CursorSpiderEffect />
      <FloatingActions />
      <PortfolioAssistant />
      <div className="relative z-10">
        <OpenToWorkBanner />
        <Navbar />

        <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <LazySection id="about" title="About" activeHash={activeHash} sectionIndex={0}><About /></LazySection>
        <LazySection id="experience" title="Experience" activeHash={activeHash} sectionIndex={1}><Experience /></LazySection>
        <LazySection id="skills" title="Skills" activeHash={activeHash} sectionIndex={2}><Skills /></LazySection>
        <LazySection id="projects" title="Projects" activeHash={activeHash} sectionIndex={3}><Projects /></LazySection>
        <LazySection id="github" title="GitHub Activity" activeHash={activeHash} sectionIndex={4}><GitHubActivity /></LazySection>
        <LazySection id="education" title="Education" activeHash={activeHash} sectionIndex={5}><Education /></LazySection>
        <LazySection id="certifications" title="Certifications" activeHash={activeHash} sectionIndex={6}><Certifications /></LazySection>
        <LazySection id="contact" title="Contact" activeHash={activeHash} sectionIndex={7}><Contact /></LazySection>
        </main>
        <Footer />
      </div>
    </div>
  )
}

function LazySection({
  children,
  id,
  title,
  activeHash,
  sectionIndex,
}: {
  children: ReactNode
  id: string
  title: string
  activeHash: string
  sectionIndex: number
}) {
  const sectionRef = useRef<HTMLElement>(null)
  const activeHashIndex = sectionOrder.indexOf(activeHash as (typeof sectionOrder)[number])
  const shouldPreloadForHash = activeHashIndex >= 0 && sectionIndex <= activeHashIndex
  const [shouldRender, setShouldRender] = useState(activeHash === id || shouldPreloadForHash)

  useEffect(() => {
    if (activeHash === id || shouldPreloadForHash) {
      setShouldRender(true)
    }
  }, [activeHash, id, shouldPreloadForHash])

  useEffect(() => {
    if (shouldRender) return
    if (!sectionRef.current) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setShouldRender(true)
        observer.disconnect()
      },
      {
        /*
         * Mount well before the section is reached. Combined with the
         * reserved placeholder height, the swap happens off-screen and never
         * displaces what is currently being read.
         *
         * Scaled to the viewport rather than a flat 1200px. On a 667px phone
         * that constant reached nearly two screens ahead, so several sections
         * mounted and hydrated at once during the first scroll - which is
         * where the long tasks and main-thread time came from. 1.2 viewports
         * keeps the same "always ready before you arrive" behaviour on every
         * screen size while mounting far fewer sections at once on a phone.
         */
        rootMargin: `${Math.round(window.innerHeight * 1.2)}px 0px`,
        threshold: 0,
      }
    )

    observer.observe(sectionRef.current)
    return () => observer.disconnect()
  }, [shouldRender])

  const reservedHeight = SECTION_MIN_HEIGHTS[id]

  return (
    <section
      id={id}
      ref={sectionRef}
      className="relative"
    >
      {shouldRender ? (
        <SectionErrorBoundary title={title}>
          <Suspense fallback={<SectionFallback minHeight={reservedHeight} />}>
            {children}
          </Suspense>
        </SectionErrorBoundary>
      ) : (
        <SectionFallback minHeight={reservedHeight} />
      )}
      <SectionDivider />
    </section>
  )
}

export default App
