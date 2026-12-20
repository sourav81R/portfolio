import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowUpRight,
  Briefcase,
  Code2,
  FileText,
  Mail,
  Rocket,
  Sparkles,
  Terminal as TerminalIcon,
} from 'lucide-react'
import DotGrid from '../common/DotGrid'
import MagneticButton from '../common/MagneticButton'
import WordCycle from '../common/WordCycle'
import { getSectionRevealProps } from '../../lib/motion'
import { useCommandPalette } from '../../store/useCommandpalette'
import { useAppStore } from '../../store/useAppStore'
import { useSmoothScroll } from '../../providers/SmoothScrollProvider'
import { RESUME_URL } from '../../constants/resume'

const ResumePreviewModal = lazy(() => import('../common/ResumePreviewModal'))

type Line = {
  prompt: string
  text: string
}

type SectionCommand = {
  id: string
  label: string
  commands: readonly string[]
}

const terminalLines: Line[] = [
  { prompt: '>> ~', text: 'npx intro --profile sourav' },
  { prompt: '>> ~', text: 'Loading product-minded developer profile...' },
  { prompt: '>> ~', text: 'Role: Full Stack Developer @ Oneisok Digital Solution' },
  { prompt: '>> ~', text: 'Focus: Next.js, TypeScript, Node.js, PostgreSQL' },
  { prompt: '>> ~', text: 'Shipping: TejViral, Voteniti, Sonam\'s Clothing' },
]

const terminalSequence: Line[] = [
  ...terminalLines,
  { prompt: '>> ~', text: 'Try: about | projects | contact' },
]

const TERMINAL_TYPING_SPEED = 34
const TERMINAL_LINE_PAUSE = 220

const sectionCommands: SectionCommand[] = [
  {
    id: 'about',
    label: 'About',
    commands: ['about', 'about section', 'go to about', 'go to about section'],
  },
  {
    id: 'certifications',
    label: 'Certifications',
    commands: [
      'certification',
      'certifications',
      'certification section',
      'certifications section',
      'go to certification',
      'go to certifications',
      'go to certification section',
      'go to certifications section',
    ],
  },
  {
    id: 'contact',
    label: 'Contact',
    commands: [
      'contact',
      'contacts',
      'contact section',
      'contacts section',
      'go to contact',
      'go to contacts',
      'go to contact section',
      'go to contacts section',
    ],
  },
  {
    id: 'education',
    label: 'Education',
    commands: [
      'education',
      'education section',
      'go to education',
      'go to education section',
    ],
  },
  {
    id: 'experience',
    label: 'Experience',
    commands: [
      'experience',
      'experience section',
      'go to experience',
      'go to experience section',
    ],
  },
  {
    id: 'projects',
    label: 'Projects',
    commands: [
      'project',
      'projects',
      'project section',
      'projects section',
      'go to project',
      'go to projects',
      'go to project section',
      'go to projects section',
    ],
  },
  {
    id: 'github',
    label: 'GitHub',
    commands: [
      'github',
      'github section',
      'github activity',
      'contribution graph',
      'go to github',
      'go to github section',
      'go to github activity',
    ],
  },
  {
    id: 'skills',
    label: 'Skills',
    commands: [
      'skill',
      'skills',
      'skill section',
      'skills section',
      'go to skill',
      'go to skills',
      'go to skill section',
      'go to skills section',
    ],
  },
]

const headlineWords = [
  'production systems',
  'election platforms',
  'API-led products',
  'dashboard experiences',
]

/**
 * Hero stats (tablet/desktop). Every project is live; '6' counts client
 * products. TejViral, Voteniti and the Oneisok website are Oneisok
 * in-house products, not client work. The label says 'client' rather than
 * 'live' because every project is live. Keep in step with the About stats.
 */
const heroStats = [
  { value: '1+ yr', label: 'Experience', icon: Briefcase },
  { value: '6', label: 'Client products', icon: Rocket },
  { value: '15+', label: 'Projects built', icon: Code2 },
] as const

/*
 * Shared size and shape of the three hero calls to action, which always sit
 * in a 3-column grid. Column width drives each step:
 * - phones (~105-125px columns): compact label, no icon; a label may wrap to
 *   two lines on the narrowest phones instead of overflowing;
 * - sm (~184px): full label and icon;
 * - md (~130px, the stat-card columns): compact again, no icon;
 * - lg+ (~178-184px): full label and icon, taller.
 */
const heroCtaSize =
  'inline-flex h-full min-h-[48px] w-full items-center justify-center gap-1 rounded-[14px] border-[3px] px-1.5 py-2.5 text-center font-mono text-[11px] font-extrabold uppercase leading-tight tracking-[0.04em] transition-all sm:min-h-[52px] sm:gap-2 sm:whitespace-nowrap sm:px-3 sm:text-[13px] sm:tracking-[0.06em] md:min-h-[50px] md:gap-1.5 md:rounded-2xl md:px-2 md:text-[11px] md:tracking-[0.04em] lg:min-h-[56px] lg:gap-2 lg:px-3 lg:text-[13px] lg:tracking-[0.06em]'

/** Icons show only where the column has room for them beside the label. */
const heroCtaIcon = 'hidden shrink-0 sm:block md:hidden lg:block'

const quickCommands = ['about', 'projects', 'contact'] as const

/** One console line. Wrapped text lines up under the text, like a real terminal. */
const TerminalRow = ({ prompt, children }: { prompt: string; children: ReactNode }) => (
  <div className="flex gap-2">
    <span className="shrink-0 font-bold text-emerald-400">{prompt}</span>
    <span className="min-w-0 break-words text-gray-100">{children}</span>
  </div>
)

const BADGE_WORDS = [
  'FULL STACK DEVELOPER',
  'NEXT.JS + NODE.JS',
  'COMPUTER SCIENCE ENGINEER',
]

/** Shared by the live typing pill and its invisible width-reserving copies. */
const BADGE_PILL_CLASS =
  'inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-white/18 bg-transparent px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-700 dark:text-gray-100 sm:max-w-none sm:text-[13px] sm:tracking-[0.24em]'

const TypingBadge = () => {
  const [index, setIndex] = useState(0)
  const [subIndex, setSubIndex] = useState(0)
  const [reverse, setReverse] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (subIndex === BADGE_WORDS[index].length + 1 && !reverse) {
      const timeout = setTimeout(() => setReverse(true), 1000)
      return () => clearTimeout(timeout)
    }

    if (subIndex === 0 && reverse) {
      setReverse(false)
      setIndex((prev) => (prev + 1) % BADGE_WORDS.length)
      return
    }

    const timeout = setTimeout(() => {
      setSubIndex((prev) => prev + (reverse ? -1 : 1))
    }, reverse ? 75 : 150)

    return () => clearTimeout(timeout)
  }, [subIndex, index, reverse])

  return (
    <span className="inline-block max-w-full overflow-hidden text-ellipsis whitespace-nowrap align-bottom sm:max-w-none">
      {BADGE_WORDS[index].substring(0, subIndex)}
      <motion.span
        className="ml-1 inline-block"
        animate={reduceMotion ? undefined : { opacity: [1, 0, 1] }}
        transition={
          reduceMotion
            ? undefined
            : { duration: 1.1, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        |
      </motion.span>
    </span>
  )
}

const Hero = () => {
  const { open } = useCommandPalette()
  const reduceMotion = useReducedMotion()
  const { scrollTo } = useSmoothScroll()
  const sectionRevealProps = getSectionRevealProps(reduceMotion)
  const recordClick = useAppStore((state) => state.recordClick)
  const [showResumePreview, setShowResumePreview] = useState(false)
  const terminalInputRef = useRef<HTMLInputElement>(null)
  const [typedTerminalLines, setTypedTerminalLines] = useState<Line[]>(() =>
    reduceMotion ? terminalSequence : []
  )
  const [activeTerminalLine, setActiveTerminalLine] = useState(
    reduceMotion ? -1 : 0
  )
  const [activeTerminalChar, setActiveTerminalChar] = useState(0)
  const [terminalInput, setTerminalInput] = useState('')
  const [isTerminalReady, setIsTerminalReady] = useState(reduceMotion)

  const startTerminalSequence = useCallback(() => {
    setTerminalInput('')

    if (reduceMotion) {
      setTypedTerminalLines(terminalSequence)
      setActiveTerminalLine(-1)
      setActiveTerminalChar(0)
      setIsTerminalReady(true)
      return
    }

    setTypedTerminalLines([])
    setActiveTerminalLine(0)
    setActiveTerminalChar(0)
    setIsTerminalReady(false)
  }, [reduceMotion])

  useEffect(() => {
    startTerminalSequence()
  }, [startTerminalSequence])

  useEffect(() => {
    if (reduceMotion || isTerminalReady || activeTerminalLine < 0) {
      return
    }

    const currentLine = terminalSequence[activeTerminalLine]

    if (!currentLine) {
      setIsTerminalReady(true)
      setActiveTerminalLine(-1)
      return
    }

    const isLineComplete = activeTerminalChar >= currentLine.text.length
    const timeout = window.setTimeout(() => {
      if (isLineComplete) {
        setTypedTerminalLines((prev) => [...prev, currentLine])

        if (activeTerminalLine === terminalSequence.length - 1) {
          setActiveTerminalLine(-1)
          setActiveTerminalChar(0)
          setIsTerminalReady(true)
          return
        }

        setActiveTerminalLine((prev) => prev + 1)
        setActiveTerminalChar(0)
        return
      }

      setActiveTerminalChar((prev) => prev + 1)
    }, isLineComplete ? TERMINAL_LINE_PAUSE : TERMINAL_TYPING_SPEED)

    return () => window.clearTimeout(timeout)
  }, [activeTerminalChar, activeTerminalLine, isTerminalReady, reduceMotion])

  const handleTerminalCommand = useCallback(
    (value: string) => {
      const trimmedValue = value.trim()
      const command = trimmedValue.toLowerCase().replace(/\s+/g, ' ')

      if (!command) {
        return
      }

      if (command === 'clear') {
        setTypedTerminalLines([])
        setActiveTerminalLine(-1)
        setActiveTerminalChar(0)
        setIsTerminalReady(true)
        return
      }

      if (command === 'start') {
        startTerminalSequence()
        return
      }

      const matchedSection = sectionCommands.find((section) =>
        section.commands.includes(command)
      )

      if (matchedSection) {
        setTypedTerminalLines((prev) => [
          ...prev,
          { prompt: '>> ~', text: trimmedValue },
          { prompt: '>> ~', text: `Opening ${matchedSection.label} section...` },
        ])

        scrollTo(`#${matchedSection.id}`, { immediate: reduceMotion ?? false })
        return
      }

      setTypedTerminalLines((prev) => [
        ...prev,
        { prompt: '>> ~', text: trimmedValue },
        { prompt: '>> ~', text: `command not found: ${trimmedValue}` },
      ])
    },
    [reduceMotion, scrollTo, startTerminalSequence]
  )

  const handleTerminalSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const nextCommand = terminalInput

      setTerminalInput('')
      handleTerminalCommand(nextCommand)
    },
    [handleTerminalCommand, terminalInput]
  )

  const liveTerminalLine =
    activeTerminalLine >= 0
      ? {
          ...terminalSequence[activeTerminalLine],
          text: terminalSequence[activeTerminalLine].text.slice(
            0,
            activeTerminalChar
          ),
        }
      : null

  /*
   * The hero's three actions. Rendered twice: inside the text column from md,
   * and below the portrait on phones. Only one copy is ever displayed.
   */
  const ctaButtons = (
    <>
      <MagneticButton className="block h-full w-full">
        <motion.a
          href="#projects"
          onClick={() => recordClick('hero-view-projects')}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          whileTap={reduceMotion ? undefined : { scale: 0.98 }}
          className={`${heroCtaSize} border-emerald-300 bg-emerald-500 text-slate-950 shadow-[0_10px_0_0_rgb(4,120,87),0_26px_55px_-30px_rgba(16,185,129,0.8)] hover:bg-emerald-400`}
        >
          Featured Work
          <ArrowUpRight size={17} aria-hidden="true" className={heroCtaIcon} />
        </motion.a>
      </MagneticButton>

      <MagneticButton className="block h-full w-full">
        <motion.button
          type="button"
          onClick={() => {
            recordClick('hero-open-resume-preview')
            setShowResumePreview(true)
          }}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          whileTap={reduceMotion ? undefined : { scale: 0.98 }}
          className={`${heroCtaSize} border-sky-300 bg-sky-500 text-slate-950 shadow-[0_10px_0_0_rgb(3,105,161),0_26px_55px_-30px_rgba(14,165,233,0.8)] hover:bg-sky-400`}
        >
          <FileText size={17} aria-hidden="true" className={heroCtaIcon} />
          Resume
        </motion.button>
      </MagneticButton>

      <MagneticButton className="block h-full w-full">
        <motion.a
          href="#contact"
          onClick={() => recordClick('hero-contact')}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          whileTap={reduceMotion ? undefined : { scale: 0.98 }}
          className={`${heroCtaSize} border-fuchsia-300 bg-fuchsia-600 text-white shadow-[0_10px_0_0_rgb(134,25,143),0_24px_52px_-30px_rgba(217,70,239,0.75)] hover:bg-fuchsia-500`}
        >
          <Mail size={17} aria-hidden="true" className={heroCtaIcon} />
          Contact
        </motion.a>
      </MagneticButton>
    </>
  )

  return (
    <motion.section
      id="home"
      animate={{
        scale: open ? 0.96 : 1,
        opacity: open ? 0.9 : 1,
      }}
      transition={{ duration: reduceMotion ? 0.15 : 0.3 }}
      className="relative min-h-[84vh] overflow-hidden px-4 pb-10 pt-28 sm:px-6 sm:pb-10 sm:pt-22 lg:pt-24"
    >
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/20" />
        <div className="absolute inset-x-0 bottom-12 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent dark:via-emerald-300/25" />
        <div className="absolute left-[-8%] top-[12%] h-[360px] w-[360px] rounded-full bg-sky-500/12 blur-[120px]" />
        <div className="absolute right-[-5%] top-[22%] h-[420px] w-[420px] rounded-full bg-emerald-500/12 blur-[140px]" />
        <div className="absolute bottom-[-10%] left-[26%] h-[320px] w-[320px] rounded-full bg-cyan-500/10 blur-[120px]" />
      </div>
      <div className="absolute inset-0 z-0 opacity-40">
        <DotGrid />
      </div>
      <div className="grain-overlay absolute inset-0 z-[1]" />

      <motion.div
        {...sectionRevealProps}
        className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-8 pt-0 sm:gap-9 sm:pt-1 lg:gap-10 lg:pt-2"
      >
        {/* Phones: single column (unchanged). From md the hero is two columns so
            tablets and laptops do not leave the right half empty. */}
        <div className="grid w-full gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:items-center md:gap-8 lg:min-h-[480px] lg:gap-12">
          <div className="relative max-w-[32rem] md:max-w-none">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="flex flex-col items-start gap-2.5 font-mono sm:flex-row sm:flex-wrap sm:items-center"
            >
              <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/12 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-700 shadow-[0_18px_38px_-26px_rgba(16,185,129,0.48)] dark:text-emerald-300 sm:text-[11px] sm:tracking-[0.24em]">
                <span className="relative flex h-2.5 w-2.5">
                  <motion.span
                    className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70"
                    animate={
                      reduceMotion
                        ? undefined
                        : { scale: [1, 1.8], opacity: [0.7, 0] }
                    }
                    transition={
                      reduceMotion
                        ? undefined
                        : { duration: 1.6, repeat: Infinity, ease: 'easeOut' }
                    }
                  />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                Currently @ Oneisok
              </span>
              {/*
                The row reserves room for the badge at its widest: invisible
                full-size copies sit in the same grid cell as the live pill.
                The visible pill still grows letter by letter, but it can no
                longer outgrow its slot, wrap onto a new row, and push the
                hero down (then back up while deleting) - a layout shift on
                every typing cycle.
              */}
              <span className="inline-grid max-w-full grid-cols-[minmax(0,max-content)]">
                {BADGE_WORDS.map((word) => (
                  <span
                    key={word}
                    aria-hidden="true"
                    className={`${BADGE_PILL_CLASS} invisible col-start-1 row-start-1`}
                  >
                    <Sparkles size={14} />
                    <span className="whitespace-nowrap">
                      {word}
                      <span className="ml-1 inline-block">|</span>
                    </span>
                  </span>
                ))}
                <span className={`${BADGE_PILL_CLASS} col-start-1 row-start-1 justify-self-start`}>
                  <Sparkles size={14} />
                  <TypingBadge />
                </span>
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="display-poster poster-shadow mt-4 whitespace-nowrap text-[2.95rem] uppercase leading-[0.9] text-gray-950 dark:text-white sm:text-[4rem] md:text-[3.15rem] lg:text-[4.25rem] xl:text-[4.75rem]"
            >
              <span className="inline-block -skew-x-6">Sourav Chowdhury</span>
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28 }}
              className="mt-4 flex flex-wrap items-center gap-3 font-mono text-[0.92rem] font-semibold uppercase tracking-[0.18em] text-gray-700 dark:text-gray-200 sm:text-base"
            >
              <span className="text-sky-600 dark:text-sky-300">Full stack developer</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-gray-500 dark:text-gray-400">I build</span>
              <span className="text-emerald-600 dark:text-emerald-300">
                <WordCycle words={headlineWords} />
              </span>
            </motion.div>

            {/* The value proposition shows on every screen size: it is the
                one sentence a recruiter needs first. The stats below it are
                tablet/desktop only, to keep the phone hero short. Figures
                match the resume summary and the About stats. */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32 }}
            >
              <p className="mt-5 max-w-xl text-[0.95rem] leading-relaxed text-gray-600 dark:text-gray-300 sm:text-base lg:text-[1.05rem]">
                I build production web applications - from scalable APIs and{' '}
                <span className="font-semibold text-gray-900 dark:text-white">PostgreSQL</span>{' '}
                databases to responsive interfaces and AI-powered features - with{' '}
                <span className="font-semibold text-gray-900 dark:text-white">
                  Next.js, TypeScript and Node.js
                </span>
                .
              </p>
              <dl className="mt-6 hidden max-w-xl grid-cols-3 gap-3 md:grid">
                {heroStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white/70 p-3 shadow-[0_18px_40px_-30px_rgba(15,23,42,0.35)] backdrop-blur-md transition-colors hover:border-sky-300/70 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-sky-400/40 lg:p-4"
                  >
                    {/* Thin accent line along the top edge. */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-500 via-emerald-400 to-transparent opacity-70"
                    />
                    <dt className="order-2 mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-gray-500 dark:text-gray-400">
                      {stat.label}
                    </dt>
                    <dd className="order-1 flex items-center justify-between gap-2">
                      <span className="bg-gradient-to-r from-sky-600 to-emerald-500 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent dark:from-sky-300 dark:to-emerald-300 lg:text-[1.7rem]">
                        {stat.value}
                      </span>
                      <stat.icon
                        size={18}
                        aria-hidden="true"
                        className="shrink-0 text-sky-500/70 transition-colors group-hover:text-emerald-500 dark:text-sky-300/70"
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.38 }}
              className="mt-5 hidden gap-3 md:grid md:max-w-xl md:grid-cols-3"
            >
              {ctaButtons}
            </motion.div>
          </div>

          <div className="relative flex items-start justify-center pt-2 md:items-center md:pt-0">
            <div className="pointer-events-none absolute inset-0 hidden lg:block">
              <motion.div
                className="absolute right-[14%] top-[8%] h-[2px] w-28 origin-left bg-gradient-to-r from-white/10 via-sky-300/90 to-transparent"
                animate={reduceMotion ? undefined : { rotate: [-22, -16, -22] }}
                transition={
                  reduceMotion
                    ? undefined
                    : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
                }
              />
              <motion.div
                className="absolute right-[9%] top-[3%] h-2.5 w-2.5 rounded-full border border-white/30 bg-sky-300"
                animate={reduceMotion ? undefined : { x: [0, 8, 0], y: [0, -4, 0] }}
                transition={
                  reduceMotion
                    ? undefined
                    : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
                }
              />
            </div>

            <motion.div
              initial={{ opacity: 0, x: 24, y: 14 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ delay: 0.32 }}
              className="relative w-full max-w-[18rem] md:max-w-[16.5rem] lg:max-w-[19rem]"
            >
              {/* Floating glass badges (tablet/desktop only). They sit outside
                  the photo frame so they never cover the face, and stay still
                  under reduced motion. */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, x: -12 }}
                animate={reduceMotion ? { opacity: 1, x: 0 } : { opacity: 1, x: 0, y: [0, -6, 0] }}
                transition={
                  reduceMotion
                    ? { delay: 0.6 }
                    : { opacity: { delay: 0.6 }, x: { delay: 0.6 }, y: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 } }
                }
                className="absolute -left-6 -top-5 z-20 hidden items-center gap-2.5 rounded-2xl border border-white/60 bg-white/85 px-3 py-2 shadow-[0_20px_45px_-25px_rgba(15,23,42,0.45)] backdrop-blur-md dark:border-white/10 dark:bg-gray-900/80 md:flex lg:-left-12"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white">
                  <Sparkles size={16} />
                </span>
                <span className="leading-tight">
                  <span className="block text-sm font-bold text-gray-900 dark:text-white">MERN + AI</span>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">Full stack developer</span>
                </span>
              </motion.div>
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, x: 12 }}
                animate={reduceMotion ? { opacity: 1, x: 0 } : { opacity: 1, x: 0, y: [0, 6, 0] }}
                transition={
                  reduceMotion
                    ? { delay: 0.75 }
                    : { opacity: { delay: 0.75 }, x: { delay: 0.75 }, y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.75 } }
                }
                className="absolute -right-3 bottom-8 z-20 hidden items-center gap-2 rounded-2xl border border-white/60 bg-white/85 px-3 py-2 shadow-[0_20px_45px_-25px_rgba(15,23,42,0.45)] backdrop-blur-md dark:border-white/10 dark:bg-gray-900/80 md:flex lg:-right-10"
              >
                <Code2 size={16} className="text-emerald-500" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-700 dark:text-gray-200">
                  React · Node.js · OpenAI
                </span>
              </motion.div>
              <div className="absolute inset-x-[12%] top-[10%] h-[72%] rounded-full bg-gradient-to-br from-sky-500/18 via-emerald-500/16 to-transparent blur-[85px]" />

              <div className="absolute inset-x-8 top-4 h-[calc(100%-1.5rem)] rounded-[26px] border border-white/14 bg-white/8 backdrop-blur-[2px] dark:bg-white/4" />
              <div className="absolute inset-x-5 top-2 h-[calc(100%-1.5rem)] rounded-[26px] border border-sky-400/20 bg-sky-500/6 dark:bg-sky-500/5" />

              <motion.div
                animate={
                  reduceMotion ? undefined : { y: [0, -8, 0], rotate: [0, 0.8, 0] }
                }
                transition={
                  reduceMotion
                    ? undefined
                    : { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
                }
                className="relative"
              >
                {/* Gradient ring (tablet/desktop). It lives inside the floating
                    wrapper so it moves with the photo, and sits behind the
                    frame so only a thin rim shows. */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-[3px] hidden rounded-[29px] bg-gradient-to-br from-sky-400 via-emerald-400 to-cyan-300 opacity-90 shadow-[0_0_40px_-8px_rgba(16,185,129,0.45)] dark:from-sky-500 dark:via-emerald-500 dark:to-cyan-400 dark:opacity-70 md:block"
                />
              <div className="tech-frame relative overflow-hidden rounded-[26px] border border-white/16 bg-white/85 p-2.5 shadow-[0_40px_110px_-52px_rgba(15,23,42,0.6)] dark:bg-[#08111a]/88">
                <div className="overflow-hidden rounded-[20px] border border-white/14 bg-gradient-to-br from-sky-100 via-white to-emerald-50 dark:from-[#0d1724] dark:via-[#0a121b] dark:to-[#0f171f]">
                  <div className="relative aspect-[0.92]">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.18),transparent_58%)] dark:bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.22),transparent_58%)]" />
                    {/*
                      The WebP twin is ~45 KB against ~73 KB for the JPEG and
                      already shipped; serving it first cuts the LCP transfer
                      by roughly a third. The <img> keeps the JPEG as its src
                      so browsers without WebP support are unaffected.
                    */}
                    {/*
                      `sizes` tells the browser the portrait never renders
                      wider than ~304px (the 19rem container), so it decodes
                      to that box instead of the source's full 800px.

                      The filename carries a year suffix on purpose. Google
                      caches image results by URL, so replacing the photo's
                      bytes while keeping `profile.jpg` left the old portrait
                      showing in search results indefinitely. A new path is
                      the only reliable way to invalidate that.
                    */}
                    <picture>
                      {/* Width candidates must match the preload in
                          index.html exactly, or the browser downloads the
                          portrait twice. Regenerate with
                          scripts/optimize-above-fold-images.js. */}
                      <source
                        srcSet="/profile-2026-400.webp 400w, /profile-2026-600.webp 600w, /profile-2026.webp 800w"
                        type="image/webp"
                        sizes="(min-width: 1024px) 304px, (min-width: 640px) 288px, 80vw"
                      />
                      <img
                        src="/profile-2026.jpg"
                        alt="Sourav Chowdhury, Full Stack Developer at Oneisok Digital Solution, Kolkata"
                        loading="eager"
                        fetchPriority="high"
                        sizes="(min-width: 1024px) 304px, (min-width: 640px) 288px, 80vw"
                        width={800}
                        height={965}
                        className="absolute inset-0 h-full w-full object-cover object-top"
                      />
                    </picture>
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#020617]/85 via-[#020617]/25 to-transparent" />
                  </div>
                </div>
              </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Phones: text, then portrait, then the three actions in one row.
              The md+ copy above is display:none here and this one is from md,
              so assistive tech and the tab order only ever meet one set. */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="grid w-full max-w-xl grid-cols-3 gap-2 sm:gap-3 md:hidden"
          >
            {ctaButtons}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="tech-frame soft-panel w-full max-w-5xl self-center overflow-hidden rounded-[24px] bg-[#030712]/94 p-1 font-mono text-gray-300 md:-mt-4 lg:-mt-6"
        >
          <div className="rounded-[20px] border border-white/6 bg-gradient-to-br from-[#040813] via-[#07131c] to-[#08161a] px-3.5 py-3.5 sm:px-5 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-500/80" />
                <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
                <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
              </div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-gray-500">
                <TerminalIcon size={12} />
                Interactive console
              </div>
            </div>

            {/* Focus the terminal only after an explicit tap/click. Autofocus
                when the typing animation finishes makes mobile browsers scroll
                back to this input even while the visitor is reading below. */}
            <div
              className="mt-4 grid overflow-hidden text-[13px] leading-relaxed sm:text-[16px] sm:leading-normal"
              onClick={() => terminalInputRef.current?.focus()}
            >
              {/* Height reservation: the finished intro, invisible, in the same
                  grid cell as the live text. The box is sized for the final
                  output at every width, so typing never pushes the page down
                  (the old fixed min-height only fit unwrapped desktop lines). */}
              <div aria-hidden="true" className="invisible col-start-1 row-start-1 space-y-1.5 sm:space-y-2.5">
                {terminalSequence.map((line, index) => (
                  <TerminalRow key={index} prompt={line.prompt}>
                    {line.text}
                  </TerminalRow>
                ))}
                <div className="text-[16px]">&nbsp;</div>
              </div>

              <div className="col-start-1 row-start-1 space-y-1.5 sm:space-y-2.5">
                {typedTerminalLines.map((line, index) => (
                  <TerminalRow key={`${line.text}-${index}`} prompt={line.prompt}>
                    {line.text}
                  </TerminalRow>
                ))}
                {liveTerminalLine ? (
                  <TerminalRow prompt={liveTerminalLine.prompt}>
                    {liveTerminalLine.text}
                    <motion.span
                      className="ml-1 inline-block h-4 w-2 bg-gray-400 align-middle"
                      animate={reduceMotion ? undefined : { opacity: [1, 0, 1] }}
                      transition={
                        reduceMotion
                          ? undefined
                          : {
                              duration: 1,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }
                      }
                    />
                  </TerminalRow>
                ) : null}
                {isTerminalReady ? (
                  <form onSubmit={handleTerminalSubmit}>
                    <label className="flex items-center gap-2">
                      <span className="shrink-0 font-bold text-emerald-400">
                        &gt;&gt; ~
                      </span>
                      {/* 16px on every screen: iOS Safari zooms the page when
                          an input smaller than 16px is focused. */}
                      <input
                        ref={terminalInputRef}
                        value={terminalInput}
                        onChange={(event) => setTerminalInput(event.target.value)}
                        className="min-w-0 flex-1 bg-transparent text-[16px] text-gray-100 outline-none placeholder:text-gray-500"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="type a section name or clear"
                      />
                    </label>
                  </form>
                ) : null}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              {quickCommands.map((command) => (
                <button
                  key={command}
                  type="button"
                  onClick={() => handleTerminalCommand(command)}
                  className="min-h-[40px] rounded-full border border-emerald-400/20 bg-white/6 px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-emerald-300 transition hover:bg-emerald-400/12 sm:min-h-0 sm:tracking-[0.22em]"
                >
                  {command}
                </button>
              ))}
              <button
                type="button"
                onClick={startTerminalSequence}
                className="min-h-[40px] rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-gray-300 transition hover:bg-white/10 sm:min-h-0 sm:tracking-[0.22em]"
              >
                restart
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {showResumePreview ? (
        <Suspense fallback={null}>
          <ResumePreviewModal
            open={showResumePreview}
            onClose={() => setShowResumePreview(false)}
            pdfUrl={RESUME_URL}
          />
        </Suspense>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0">
        <div className="h-[2px] w-screen bg-emerald-300/75 shadow-[0_0_20px_rgba(52,211,153,0.34)] dark:bg-emerald-200/70" />
        <div className="h-[4px] w-screen bg-gradient-to-r from-emerald-400/28 via-emerald-300/78 to-emerald-400/28 shadow-[0_0_28px_rgba(52,211,153,0.3)] dark:from-emerald-300/22 dark:via-emerald-200/68 dark:to-emerald-300/22" />
      </div>
    </motion.section>
  )
}

export default Hero
