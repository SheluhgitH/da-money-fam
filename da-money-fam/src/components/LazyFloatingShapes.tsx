'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { useSiteSettings } from '@/contexts/SiteSettingsProvider'
import { useIdleReady, usePrefersReducedMotion } from '@/hooks/useMotionPolicy'

const FloatingShapes = dynamic(() => import('./FloatingShapes'), { ssr: false })

export default function LazyFloatingShapes() {
  const { showAnimations } = useSiteSettings()
  const reducedMotion = usePrefersReducedMotion()
  const idleReady = useIdleReady({ timeoutMs: 4000 })
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 769px)')
    const onChange = () => setIsDesktop(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const canMount3d = showAnimations && !reducedMotion && isDesktop && idleReady

  return (
    <>
      <div className="fixed inset-0 pointer-events-none z-0" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(212,175,55,0.08),transparent_42%),radial-gradient(circle_at_82%_70%,rgba(184,150,46,0.06),transparent_38%)]" />
      </div>
      {canMount3d ? <FloatingShapes /> : null}
    </>
  )
}
