import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { MOTION_TOKENS } from '../../lib/motion'

type WordCycleProps = {
  words: string[]
  interval?: number
}

/**
 * Cycles through `words` in a box that never changes size.
 *
 * Every word is rendered invisibly in the same grid cell, so the cell is
 * exactly as wide as the widest word from the first frame, in whatever font
 * is actually in use. This used to read `offsetWidth` in an effect and then
 * apply a min-width: a forced reflow during startup, and a late width change
 * that could rewrap the hero line and shift the content below it (CLS).
 */
const WordCycle = ({
  words,
  interval = MOTION_TOKENS.durations.wordCycleInterval,
}: WordCycleProps) => {
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (reduceMotion || words.length <= 1) return

    const timeoutId = window.setTimeout(() => {
      setIndex((current) => (current + 1) % words.length)
    }, interval)

    return () => window.clearTimeout(timeoutId)
  }, [index, interval, reduceMotion, words.length])

  if (words.length === 0) {
    return null
  }

  if (reduceMotion) {
    return <span>{words[0]}</span>
  }

  return (
    <span className="relative inline-grid align-baseline">
      {words.map((word) => (
        <span
          key={word}
          aria-hidden="true"
          className="pointer-events-none invisible col-start-1 row-start-1"
        >
          {word}
        </span>
      ))}
      <AnimatePresence mode="wait">
        <motion.span
          key={`${words[index]}-${index}`}
          initial={{ opacity: 0, y: 16, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -16, filter: 'blur(4px)' }}
          transition={{
            duration: MOTION_TOKENS.durations.fast,
            ease: MOTION_TOKENS.easing,
          }}
          className="col-start-1 row-start-1 inline-block"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

export default WordCycle
