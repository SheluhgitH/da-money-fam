'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { RackProduct } from '@/lib/rack-products'
import { rackCutoutUrl } from '@/lib/rack-products'
import { garmentKind } from '@/components/rack/layout'
import { useSiteSettings } from '@/contexts/SiteSettingsProvider'
import { usePrefersReducedMotion } from '@/hooks/useMotionPolicy'
import RackItem from '@/components/rack/RackItem'
import FocusView from '@/components/rack/FocusView'
import Marquee from '@/components/rack/Marquee'
import {
  indexFromScroll,
  MARQUEE_HEIGHT,
  PAGE_BG,
  rackInitialIndex,
  rackMetrics,
  ROD_INSET,
  ROD_THICKNESS,
  ROD_Y_RATIO,
} from '@/components/rack/layout'

function RackScene() {
  return (
    <div className="rack-scene pointer-events-none absolute inset-0 z-[1]" aria-hidden="true">
      <div className="rack-scene-spot" />
      <div className="rack-scene-floor" />
    </div>
  )
}

function MetalRod() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-[8]"
      style={{ top: `${ROD_Y_RATIO * 100}%`, height: ROD_THICKNESS }}
    >
      <div
        className="absolute top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-[3px]"
        style={{
          left: ROD_INSET,
          background:
            'linear-gradient(135deg, #9a9a9a 0%, #f0f0f0 38%, #6a6a6a 72%, #d4d4d4 100%)',
          boxShadow: '0 2px 5px rgba(0,0,0,0.28)',
        }}
      />
      <div
        className="absolute top-0 z-20 overflow-hidden rounded-full"
        style={{
          left: ROD_INSET + 22,
          right: ROD_INSET + 22,
          height: ROD_THICKNESS,
          background:
            'linear-gradient(180deg, #ffffff 0%, #d8d8d8 40%, #8d8d8d 68%, #cfcfcf 100%)',
          boxShadow: '0 3px 6px rgba(0,0,0,0.2)',
        }}
      >
        <div className="h-[2px] w-full bg-white/80" />
      </div>
      <div
        className="absolute top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-[3px]"
        style={{
          right: ROD_INSET,
          background:
            'linear-gradient(225deg, #9a9a9a 0%, #f0f0f0 38%, #6a6a6a 72%, #d4d4d4 100%)',
          boxShadow: '0 2px 5px rgba(0,0,0,0.28)',
        }}
      />
    </div>
  )
}

export default function Rack({ products }: { products: RackProduct[] }) {
  const { showAnimations } = useSiteSettings()
  const prefersReduced = usePrefersReducedMotion()
  const reducedMotion = !showAnimations || prefersReduced

  const viewportRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const yawEls = useRef<(HTMLDivElement | null)[]>([])
  const swingEls = useRef<(HTMLDivElement | null)[]>([])
  const drag = useRef<{ id: number; x: number; left: number } | null>(null)
  const dragged = useRef(false)
  const dragging = useRef(false)
  const coasting = useRef(false)
  const vx = useRef(0)
  const swingAngle = useRef(0)
  const swingVel = useRef(0)
  const lastMove = useRef({ t: 0, left: 0 })
  const inertiaRaf = useRef(0)
  const scrollRaf = useRef(0)
  const initialIndex = rackInitialIndex(products.length)
  const centeredRef = useRef(initialIndex)
  const stepRef = useRef(1)
  const reducedRef = useRef(reducedMotion)
  const countRef = useRef(products.length)
  const didInitScroll = useRef(false)
  const phaseRef = useRef<'idle' | 'arm' | 'opening' | 'open' | 'closing'>('idle')
  const focusRef = useRef<number | null>(null)

  const [viewportW, setViewportW] = useState(1200)
  const [focused, setFocused] = useState<number | null>(null)
  const [phase, setPhase] = useState<'idle' | 'arm' | 'opening' | 'open' | 'closing'>('idle')
  const [centered, setCentered] = useState(initialIndex)

  const { itemWidth, gap, pad, step } = rackMetrics(viewportW)
  stepRef.current = step
  reducedRef.current = reducedMotion
  countRef.current = products.length
  phaseRef.current = phase
  focusRef.current = focused
  const hideRackChrome = phase === 'open' || phase === 'closing'
  const inFocus = focused !== null
  const current = products[centered]

  const paintSwing = useCallback((angle: number) => {
    const reduced = reducedRef.current
    const n = countRef.current
    const s = stepRef.current
    const scroller = scrollerRef.current
    const scrollLeft = scroller?.scrollLeft ?? 0
    const settled =
      !dragging.current &&
      !coasting.current &&
      Math.abs(angle) < 0.18 &&
      Math.abs(swingVel.current) < 0.18
    for (let i = 0; i < n; i++) {
      const swing = swingEls.current[i]
      if (!swing) continue
      const offset = s > 0 ? (scrollLeft - i * s) / s : 0
      // Neighbors lag the center a little so the whole rod feels like cloth.
      const follow = Math.max(0.28, 1 - Math.min(1.6, Math.abs(offset)) * 0.28)
      const lag = 1 + Math.min(0.35, Math.abs(offset) * 0.12)
      const deg = reduced ? 0 : angle * follow * lag
      swing.style.setProperty('--rack-swing', `${deg}deg`)
      const idle = settled && !reduced && Math.abs(offset) < 1.2
      swing.classList.toggle('is-idle', idle)
    }
  }, [])

  const applyVisuals = useCallback((scrollLeft: number) => {
    const s = stepRef.current
    const n = countRef.current
    const spread = phaseRef.current === 'opening' || phaseRef.current === 'open'
    const focus = focusRef.current
    for (let i = 0; i < n; i++) {
      const el = yawEls.current[i]
      if (!el) continue
      const offset = s > 0 ? (scrollLeft - i * s) / s : 0
      const abs = Math.abs(offset)
      const clamped = Math.max(-1.4, Math.min(1.4, offset))
      const yaw = clamped * 28
      const t = 1 - Math.min(1, abs)
      const ease = t * t * (3 - 2 * t)
      // Keep the closet full — neighbors stay readable, center just lifts a bit.
      let scale = 0.9 + 0.1 * ease
      let opacity = 0.86 + 0.14 * ease
      const depth = Math.min(1, abs / 2.2)
      const z = -48 * depth
      const blur =
        reducedRef.current || abs < 1.1 ? 0 : Math.min(0.7, (abs - 1.1) * 0.9)
      if (spread && focus !== null) {
        if (i === focus) scale = Math.max(scale, 1.05)
        else opacity = Math.min(opacity, 0.42)
      }
      el.style.setProperty('--rack-yaw', `${yaw}deg`)
      el.style.setProperty('--rack-scale', String(scale))
      el.style.setProperty('--rack-opacity', String(opacity))
      el.style.setProperty('--rack-blur', `${blur}px`)
      el.style.setProperty('--rack-z', `${z}px`)
      el.classList.toggle('is-center', abs < 0.45)
      const button = el.parentElement?.closest('button')
      const near = abs < 0.45
      button?.setAttribute('aria-current', near ? 'true' : 'false')
      if (button instanceof HTMLElement) {
        const part =
          spread && focus !== null && i !== focus ? (i < focus ? -28 : 28) : 0
        button.style.setProperty('--rack-part', `${part}px`)
      }
    }
    paintSwing(swingAngle.current)
    const idx = indexFromScroll(scrollLeft, s, n)
    if (idx !== centeredRef.current) {
      centeredRef.current = idx
      setCentered(idx)
    }
  }, [paintSwing])

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const measure = () => setViewportW(el.clientWidth || window.innerWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller || step <= 0) return
    if (!didInitScroll.current) {
      scroller.scrollLeft = centeredRef.current * step
      didInitScroll.current = true
    } else {
      scroller.scrollLeft = centeredRef.current * step
    }
    applyVisuals(scroller.scrollLeft)
  }, [step, applyVisuals])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const onScroll = () => {
      if (scrollRaf.current) return
      scrollRaf.current = requestAnimationFrame(() => {
        scrollRaf.current = 0
        if (!dragging.current && !coasting.current) {
          const now = performance.now()
          const dt = Math.max(1, now - lastMove.current.t)
          const delta = scroller.scrollLeft - lastMove.current.left
          if (Math.abs(delta) > 0.4) {
            const inst = (delta / dt) * 16
            swingVel.current += -inst * 0.35
          }
          lastMove.current = { t: now, left: scroller.scrollLeft }
          const acc = -160 * swingAngle.current - 18 * swingVel.current
          swingVel.current += acc / 60
          swingAngle.current = Math.max(-8, Math.min(8, swingAngle.current + swingVel.current / 60))
        }
        applyVisuals(scroller.scrollLeft)
      })
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    applyVisuals(scroller.scrollLeft)
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      if (scrollRaf.current) cancelAnimationFrame(scrollRaf.current)
    }
  }, [applyVisuals, products.length])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const onWheel = (e: WheelEvent) => {
      if (inFocus) return
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      const max = scroller.scrollWidth - scroller.clientWidth
      const atStart = scroller.scrollLeft <= 0 && e.deltaY < 0
      const atEnd = scroller.scrollLeft >= max - 1 && e.deltaY > 0
      if (atStart || atEnd) return
      e.preventDefault()
      scroller.scrollLeft += e.deltaY
    }
    scroller.addEventListener('wheel', onWheel, { passive: false })
    return () => scroller.removeEventListener('wheel', onWheel)
  }, [inFocus])

  useEffect(() => {
    const neighbors = [products[centered - 1], products[centered], products[centered + 1]]
    neighbors.forEach((product) => {
      if (!product) return
      // Plate products render the pre-packed PNG; only non-plate products need
      // the runtime cutout, so preloading it there would waste a sharp pass.
      const plates = Boolean(product.useRackPlates && product.frontPlate)
      const frontSrc = plates ? product.frontPlate : rackCutoutUrl(product.frontImage, garmentKind(product.title))
      if (frontSrc) {
        const front = new Image()
        front.src = frontSrc
      }
    })
  }, [centered, products])

  const stopInertia = () => {
    if (inertiaRaf.current) cancelAnimationFrame(inertiaRaf.current)
    inertiaRaf.current = 0
  }

  const finishAt = (idx: number) => {
    const scroller = scrollerRef.current
    if (!scroller) return
    scroller.classList.remove('is-coasting')
    dragging.current = false
    coasting.current = false
    swingAngle.current = 0
    swingVel.current = 0
    vx.current = 0
    const left = idx * stepRef.current
    scroller.scrollLeft = left
    lastMove.current = { t: performance.now(), left }
    scroller.style.scrollSnapType = 'x mandatory'
    applyVisuals(left)
  }

  const coast = () => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const step = stepRef.current
    const count = countRef.current
    // Flick projects past the nearest slot — same feel as iOS scroll deceleration.
    const projected = scroller.scrollLeft + vx.current * 10
    const idx = indexFromScroll(projected, step, count)
    if (reducedRef.current) {
      finishAt(idx)
      return
    }
    const target = idx * step
    let pos = scroller.scrollLeft
    let vel = Math.max(-42, Math.min(42, vx.current))
    dragging.current = false
    coasting.current = true
    scroller.style.scrollSnapType = 'none'
    const tick = () => {
      // Soft spring: slight overshoot, then settle (Apple-style bounce).
      const acc = (target - pos) * 0.095 - vel * 0.18
      vel += acc
      pos += vel
      const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth)
      if (pos < 0) {
        pos = 0
        vel *= -0.42
      } else if (pos > max) {
        pos = max
        vel *= -0.42
      }
      scroller.scrollLeft = pos
      const sAcc = -120 * swingAngle.current - 11 * swingVel.current
      swingVel.current += sAcc / 60
      swingAngle.current = Math.max(-10, Math.min(10, swingAngle.current + swingVel.current / 60))
      applyVisuals(pos)
      const settled =
        Math.abs(target - pos) < 0.45 &&
        Math.abs(vel) < 0.28 &&
        Math.abs(swingAngle.current) < 0.1 &&
        Math.abs(swingVel.current) < 0.1
      if (settled) {
        finishAt(idx)
        inertiaRaf.current = 0
        return
      }
      inertiaRaf.current = requestAnimationFrame(tick)
    }
    inertiaRaf.current = requestAnimationFrame(tick)
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (inFocus || e.button !== 0) return
    const scroller = scrollerRef.current
    if (!scroller) return
    stopInertia()
    coasting.current = false
    dragged.current = false
    dragging.current = true
    scroller.classList.add('is-dragging')
    vx.current = 0
    drag.current = { id: e.pointerId, x: e.clientX, left: scroller.scrollLeft }
    lastMove.current = { t: performance.now(), left: scroller.scrollLeft }
    scroller.setPointerCapture(e.pointerId)
    scroller.style.cursor = 'grabbing'
    scroller.style.scrollSnapType = 'none'
    applyVisuals(scroller.scrollLeft)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const scroller = scrollerRef.current
    if (!d || !scroller || e.pointerId !== d.id) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 6) dragged.current = true
    const nextLeft = d.left - dx
    const now = performance.now()
    const dt = Math.max(1, now - lastMove.current.t)
    vx.current = ((nextLeft - lastMove.current.left) / dt) * 16
    lastMove.current = { t: now, left: nextLeft }
    const targetSwing = Math.max(-10, Math.min(10, -vx.current * 1.85))
    swingAngle.current += (targetSwing - swingAngle.current) * 0.42
    swingVel.current = (targetSwing - swingAngle.current) * 0.4
    scroller.scrollLeft = nextLeft
    applyVisuals(scroller.scrollLeft)
  }

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const scroller = scrollerRef.current
    if (!d || !scroller || e.pointerId !== d.id) return
    drag.current = null
    dragging.current = false
    scroller.classList.remove('is-dragging')
    scroller.classList.add('is-coasting')
    scroller.style.cursor = 'grab'
    coast()
  }

  const open = useCallback((index: number) => {
    if (dragged.current) return
    setFocused(index)
    setPhase('arm')
  }, [])
  const close = useCallback(() => setPhase('closing'), [])

  useEffect(() => {
    if (phase !== 'arm') return
    const id = requestAnimationFrame(() => setPhase('opening'))
    return () => cancelAnimationFrame(id)
  }, [phase])

  useEffect(() => {
    if (phase !== 'opening') return
    const t = window.setTimeout(() => setPhase('open'), 320)
    return () => window.clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'closing') return
    const t = window.setTimeout(() => {
      setFocused(null)
      setPhase('idle')
    }, 680)
    return () => window.clearTimeout(t)
  }, [phase])

  useEffect(() => {
    const node = scrollerRef.current
    if (node) applyVisuals(node.scrollLeft)
  }, [phase, focused, applyVisuals])

  return (
    <>
      <div
        ref={viewportRef}
        className="relative overflow-x-hidden overflow-y-visible text-black"
        style={{
          height: `calc(100dvh - ${MARQUEE_HEIGHT}px)`,
          minHeight: 560,
          background: PAGE_BG,
        }}
      >
        <RackScene />
        <div
          aria-hidden={hideRackChrome}
          className={hideRackChrome ? 'pointer-events-none opacity-0 transition-opacity duration-500' : 'opacity-100 transition-opacity duration-500'}
        >
          <MetalRod />
        </div>

        <div
          ref={scrollerRef}
          className="rack-scroller absolute inset-0 z-[15] flex snap-x snap-mandatory items-start overflow-x-auto overflow-y-visible"
          style={{
            paddingLeft: pad,
            paddingRight: pad,
            gap,
            scrollbarWidth: 'none',
            cursor: 'grab',
            perspective: 1100,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {products.map((product, index) => (
            <RackItem
              key={product.id}
              product={product}
              index={index}
              itemWidth={itemWidth}
              reducedMotion={reducedMotion}
              onOpen={open}
              yawRef={(el) => {
                yawEls.current[index] = el
              }}
              swingRef={(el) => {
                swingEls.current[index] = el
              }}
            />
          ))}
        </div>

        <div className="rack-fade rack-fade-left" aria-hidden="true" />
        <div className="rack-fade rack-fade-right" aria-hidden="true" />

        {!hideRackChrome && products.length > 0 && (
          <p
            className="pointer-events-none absolute inset-x-0 z-[12] text-center text-[10px] font-semibold uppercase tracking-[0.28em] text-neutral-500"
            style={{ top: `calc(${ROD_Y_RATIO * 100}% - 28px)` }}
          >
            {products.length} pieces · drag to browse
          </p>
        )}

        {!hideRackChrome && current && (
          <div
            key={current.id}
            className="rack-label pointer-events-none absolute inset-x-0 z-40 flex flex-col items-center px-4"
            style={{ bottom: 16 }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
              {centered + 1} of {products.length}
            </p>
            <p className="mt-1 text-center text-sm text-black md:text-base">
              {current.title} — {current.price}
            </p>
            <button
              type="button"
              onClick={() => open(centered)}
              className="pointer-events-auto mt-3 rounded-full border border-black bg-white px-6 py-2 text-xs font-bold uppercase tracking-[0.16em] text-black"
            >
              See availability
            </button>
          </div>
        )}

        {(phase === 'open' || phase === 'closing') && focused !== null && (
          <FocusView
            products={products}
            index={focused}
            reducedMotion={reducedMotion}
            onClose={close}
            onChange={setFocused}
            exiting={phase === 'closing'}
          />
        )}
      </div>
      <Marquee />
    </>
  )
}
