'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { RackProduct } from '@/lib/rack-products'
import { rackCutoutUrl, rackDisplaySrc, usesCutout } from '@/lib/rack-products'
import { PAGE_BG } from '@/components/rack/layout'

export default function FocusView({
  products,
  index,
  reducedMotion,
  onClose,
  onChange,
  exiting,
}: {
  products: RackProduct[]
  index: number
  reducedMotion: boolean
  onClose: () => void
  onChange: (index: number) => void
  exiting?: boolean
}) {
  const product = products[index]
  const closeRef = useRef<HTMLButtonElement>(null)
  const [side, setSide] = useState<'front' | 'back'>('front')
  const [flip, setFlip] = useState(0)
  const pendingSide = useRef<'front' | 'back' | null>(null)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    setSide('front')
    setFlip(0)
    pendingSide.current = null
  }, [product?.id])

  useEffect(() => {
    closeRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onChange((index - 1 + products.length) % products.length)
      if (e.key === 'ArrowRight') onChange((index + 1) % products.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, onChange, onClose, products.length])

  const rawSrc = product
    ? rackDisplaySrc(product, side === 'back' && product.backImage ? 'back' : 'front')
    : ''
  // Plate products are already cut out and height-normalized; sending them through
  // the cutout API would re-run sharp and lose that normalization.
  const plates = Boolean(product?.useRackPlates && product?.frontPlate)
  const plateSrc = plates && side !== 'back' ? product?.frontPlate : rawSrc
  const cutout = product ? usesCutout(product, side) || plates : true
  const src =
    plateSrc && !cutout
      ? rackCutoutUrl(
          plateSrc,
          /\b(pants?|jeans|shorts|sweatpants|trousers)\b/i.test(product?.title ?? '') ? 'pants' : undefined
        )
      : plateSrc
  const showToggle = Boolean(product?.backImage)

  if (!product) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rack-focus-title"
      className={`absolute inset-0 z-30 flex flex-col items-center justify-center transition-opacity duration-500 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      onClick={onClose}
      onTouchStart={(e) => {
        touchX.current = e.changedTouches[0]?.clientX ?? null
      }}
      onTouchEnd={(e) => {
        const start = touchX.current
        const end = e.changedTouches[0]?.clientX
        touchX.current = null
        if (start == null || end == null) return
        const dx = end - start
        if (dx > 60) onChange((index - 1 + products.length) % products.length)
        if (dx < -60) onChange((index + 1) % products.length)
      }}
    >
      <div className="absolute inset-0" style={{ background: PAGE_BG }} />

      <button
        type="button"
        aria-label="Previous item"
        className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-black/80 bg-white/70 text-black md:left-8"
        onClick={(e) => {
          e.stopPropagation()
          onChange((index - 1 + products.length) % products.length)
        }}
      >
        ←
      </button>
      <button
        type="button"
        aria-label="Next item"
        className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-black/80 bg-white/70 text-black md:right-8"
        onClick={(e) => {
          e.stopPropagation()
          onChange((index + 1) % products.length)
        }}
      >
        →
      </button>

      <div
        className="rack-focus-card relative z-10 flex w-full max-w-lg flex-col items-center px-6"
        onClick={(e) => e.stopPropagation()}
        style={{ opacity: reducedMotion ? 1 : 1 }}
      >
        <div
          className="relative flex h-[52vh] w-full max-w-md items-center justify-center"
          style={{ background: PAGE_BG, perspective: 900 }}
        >
          <div
            className="rack-flip flex h-full w-full items-center justify-center"
            style={{ ['--rack-flip' as string]: `${reducedMotion ? 0 : flip}deg` }}
            onTransitionEnd={() => {
              const next = pendingSide.current
              if (!next || flip < 80) return
              pendingSide.current = null
              setSide(next)
              setFlip(0)
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={product.title}
              className="rack-focus-img max-h-full max-w-full bg-transparent object-contain"
            />
          </div>
        </div>

        <h2
          id="rack-focus-title"
          className="mt-6 text-center text-lg font-bold uppercase tracking-[0.18em] text-black md:text-2xl"
        >
          {product.title}
        </h2>
        <p className="mt-1 text-sm text-neutral-600">{product.price}</p>

        {showToggle && (
          <div className="mt-4 inline-flex rounded-full border border-black p-0.5">
            {(['front', 'back'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  if (value === side) return
                  if (reducedMotion) {
                    setSide(value)
                    return
                  }
                  pendingSide.current = value
                  setFlip(90)
                }}
                className={`rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest ${
                  side === value ? 'bg-black text-white' : 'bg-white text-black'
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        )}

        <Link
          href={product.href}
          className="mt-5 inline-flex rounded-full border border-black bg-white px-6 py-2 text-xs font-bold uppercase tracking-[0.18em] text-black"
        >
          See availability →
        </Link>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="mt-3 text-[11px] uppercase tracking-widest text-neutral-500"
        >
          Close
        </button>
      </div>
    </div>
  )
}
