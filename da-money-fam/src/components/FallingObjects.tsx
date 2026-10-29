'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useSiteSettings } from '@/contexts/SiteSettingsProvider'
import { useIdleReady, useIsMobileViewport, usePrefersReducedMotion } from '@/hooks/useMotionPolicy'
import { infiniteTransition } from '@/lib/motion'

const FALLING_OBJECTS = [
  {
    id: 'coin',
    src: '/animation_assets/dmf_coin.png',
    alt: 'DMF Coin',
    size: 50,
    amount: 5,
    duration: [10, 15],
    delay: [0, 5],
  },
  {
    id: 'notebook',
    src: '/animation_assets/notebook.png',
    alt: 'Notebook',
    size: 80,
    amount: 3,
    duration: [12, 18],
    delay: [2, 7],
  },
]

export default function FallingObjects() {
  const { showAnimations } = useSiteSettings()
  const pathname = usePathname()
  const reducedMotion = usePrefersReducedMotion()
  const isMobile = useIsMobileViewport()
  const [mounted, setMounted] = useState(false)
  const [heroInView, setHeroInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)
  const idleReady = useIdleReady({ timeoutMs: 2500 })

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const onVis = () => setPageVisible(document.visibilityState === 'visible')
    onVis()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    const hero = document.getElementById('home')
    if (!hero) return
    const observer = new IntersectionObserver(
      ([entry]) => setHeroInView(entry.isIntersecting),
      { threshold: 0.15 }
    )
    observer.observe(hero)
    return () => observer.disconnect()
  }, [pathname, mounted])

  if (!mounted || !idleReady || !showAnimations || reducedMotion || isMobile) return null
  if (pathname !== '/') return null
  if (pathname?.startsWith('/ad-studio')) return null

  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const sizeScale = isMobile ? 0.55 : 1
  const countScale = isMobile ? 0.3 : 1
  const animating = heroInView && pageVisible

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-20">
      {FALLING_OBJECTS.map((objectType) =>
        Array.from({ length: Math.max(1, Math.round(objectType.amount * 2 * countScale)) }).map((_, i) => (
          <motion.div
            key={`${objectType.id}-${i}`}
            initial={{
              y: -100,
              x: Math.random() * viewportWidth,
              opacity: 0,
              scale: Math.random() * 0.5 + 0.5,
            }}
            animate={
              animating
                ? {
                    y: [null, viewportHeight + objectType.size * sizeScale],
                    x: [null, Math.random() * viewportWidth],
                    opacity: [0, 1, 1, 0],
                    rotate: Math.random() * 360,
                  }
                : undefined
            }
            transition={infiniteTransition(animating, {
              duration: Math.random() * (objectType.duration[1] - objectType.duration[0]) + objectType.duration[0],
              delay: Math.random() * (objectType.delay[1] - objectType.delay[0]) + objectType.delay[0],
              ease: 'linear',
            })}
            className="absolute"
            style={{
              width: objectType.size * sizeScale,
              height: objectType.size * sizeScale,
            }}
          >
            <Image src={objectType.src} alt={objectType.alt} fill className="object-contain" sizes={`${Math.round(objectType.size * sizeScale)}px`} />
          </motion.div>
        ))
      )}
    </div>
  )
}
