'use client'

import type { RackProduct } from '@/lib/rack-products'
import { rackCutoutUrl, rackDisplaySrc } from '@/lib/rack-products'
import {
  garmentKind,
  HANGER_PANTS_WAIST_GAP,
  HANGER_SHOULDER_TUCK,
  HANGER_VB,
  HANGER_WIDTH_RATIO,
  HOOK_OVERLAP,
  PANTS_FRAME_RATIO,
  ROD_THICKNESS,
  ROD_Y_RATIO,
  SHIRT_FRAME_RATIO,
} from '@/components/rack/layout'

/** Shared at-rest angle so every hanger swings on the same basis. */
const REST_ROTATION_DEG = 0

function Hanger({ width }: { width: number }) {
  const { width: vbW, height: vbH, barY } = HANGER_VB
  const h = Math.round(width * (vbH / vbW))
  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      width={width}
      height={h}
      className="relative block text-neutral-600"
      aria-hidden="true"
    >
      <path
        d="M40 16 V6 a6 6 0 1 1 8 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d={`M8 ${barY} L40 16 L72 ${barY}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={`M9 ${barY}h62`}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function RackItem({
  product,
  index,
  itemWidth,
  reducedMotion,
  onOpen,
  yawRef,
  swingRef,
}: {
  product: RackProduct
  index: number
  itemWidth: number
  reducedMotion?: boolean
  onOpen: (index: number) => void
  yawRef: (el: HTMLDivElement | null) => void
  swingRef: (el: HTMLDivElement | null) => void
}) {
  const rest = REST_ROTATION_DEG
  const kind = garmentKind(product.title)
  const isPants = kind === 'pants'
  const plates = Boolean(product.useRackPlates && product.frontPlate)
  const raw = plates && product.frontPlate ? product.frontPlate : rackDisplaySrc(product)
  const src = plates ? raw : rackCutoutUrl(raw, kind)

  // Plates are garment-only PNGs; the SVG hanger is drawn on top. Collar meets
  // the hanger neck so shoulders sit on the bar instead of floating below the rod.
  const frameH = Math.round(itemWidth * (isPants ? PANTS_FRAME_RATIO : SHIRT_FRAME_RATIO))
  const hangerW = Math.round(itemWidth * HANGER_WIDTH_RATIO)
  const hangerH = Math.round(hangerW * (HANGER_VB.height / HANGER_VB.width))
  const hookCenter = Math.round(hangerH * (HANGER_VB.apexY / HANGER_VB.height))
  const neckFromTop = Math.round(hangerH * (HANGER_VB.neckY / HANGER_VB.height))
  const barFromTop = Math.round(hangerH * (HANGER_VB.barY / HANGER_VB.height))
  const garmentPull = isPants
    ? hangerH - barFromTop + HANGER_PANTS_WAIST_GAP
    : hangerH - neckFromTop + HANGER_SHOULDER_TUCK
  return (
    <button
      type="button"
      onClick={() => onOpen(index)}
      aria-label={`${product.title}, ${product.price}`}
      className="rack-piece relative shrink-0 snap-center border-0 bg-transparent p-0 shadow-none outline-none"
      style={{ width: itemWidth, height: '100%' }}
    >
      <div
        ref={(el) => {
          swingRef(el)
          yawRef(el)
        }}
        className={`rack-swing absolute left-1/2${plates ? ' is-plates' : ''}`}
        style={{
          top: `calc(${ROD_Y_RATIO * 100}% + ${ROD_THICKNESS / 2}px - ${hookCenter + HOOK_OVERLAP}px)`,
          width: itemWidth,
          marginLeft: -itemWidth / 2,
          ['--rack-rest' as string]: `${reducedMotion ? 0 : rest}deg`,
          ['--rack-swing' as string]: '0deg',
          ['--rack-yaw' as string]: '0deg',
          ['--rack-scale' as string]: '1',
          ['--rack-opacity' as string]: '1',
          ['--rack-z' as string]: '0px',
          ['--rack-sway-dur' as string]: `${3.4 + (index % 3) * 0.35}s`,
          ['--rack-sway-delay' as string]: `${-((index % 5) * 0.45)}s`,
        }}
      >
        <div className="rack-front-rig">
          {/* Hanger sits above the collar so the bar reads as holding the garment. */}
          <div className="rack-hanger relative z-[12] flex justify-center">
            <Hanger width={hangerW} />
          </div>
          <div
            className="relative z-[2] mx-auto"
            style={{
              width: itemWidth,
              height: frameH,
              marginTop: -garmentPull,
            }}
          >
            <div className={`rack-slab relative z-[2] h-full w-full ${isPants ? 'is-pants' : 'is-shirt'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="rack-slab-front" draggable={false} />
            </div>
          </div>
        </div>
      </div>
    </button>
  )
}
