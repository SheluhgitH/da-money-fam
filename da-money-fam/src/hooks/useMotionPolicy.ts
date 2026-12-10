'use client'

import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

export function usePrefersReducedMotion() {
  const framer = useReducedMotion()
  const [match, setMatch] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setMatch(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return Boolean(framer) || match
}

export function useIsMobileViewport(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`)
    const onChange = () => setIsMobile(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [breakpoint])

  return isMobile
}

export function useIdleReady({ timeoutMs = 2000 }: { timeoutMs?: number } = {}) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const mark = () => {
      if (!cancelled) setReady(true)
    }

    const idle = window.requestIdleCallback
    if (typeof idle === 'function') {
      const id = idle(mark, { timeout: timeoutMs })
      return () => {
        cancelled = true
        window.cancelIdleCallback(id)
      }
    }

    const id = window.setTimeout(mark, timeoutMs)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [timeoutMs])

  return ready
}
