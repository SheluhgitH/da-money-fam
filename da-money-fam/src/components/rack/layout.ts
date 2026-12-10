/** Normalized shirt body height in cutout pixels (all shirts share this). */
export const SHIRT_TARGET_BODY_HEIGHT = 980
/** Frame height / slot width. Matches the shared plate canvas so contain does not letterbox or stretch. */
export const SHIRT_FRAME_RATIO = 1100 / 1100
/** Frame height / slot width for the pants canvas (820×1180). */
export const PANTS_FRAME_RATIO = 1180 / 820

/**
 * SVG hanger geometry, in viewBox units.
 *
 * `neckY` is where the garment collar sits (the hanger's apex); `barY` is the
 * bottom bar; `apexY` is the top of the hook that touches the rod. `RackItem`
 * derives every offset from these, so the hanger art and the garment placement
 * cannot drift apart.
 */
export const HANGER_VB = { width: 80, height: 46, apexY: 1, neckY: 16, barY: 38 } as const
/** Hanger width as a fraction of the slot width. */
export const HANGER_WIDTH_RATIO = 0.9
/** Shirt collar tucks under the hanger neck so the bar holds the shoulders. */
export const HANGER_SHOULDER_TUCK = 20
/** Pants waistband clips onto the hanger bar. */
export const HANGER_PANTS_WAIST_GAP = 2

/** Max plate width / body height — keeps rack silhouettes comparable (flat lays get center-cropped). */
export const PLATE_SHIRT_MAX_W_RATIO = 1.12
export const PLATE_PANTS_MAX_W_RATIO = 0.7
/** Pack target height for shirt plates (width is natural aspect after trim). */
export const PLATE_SHIRT = {
  width: 1100,
  height: 1100,
  hookY: 42,
  bodyH: 1100,
  maxWRatio: 1,
  canvasW: 1100,
  canvasH: 1100,
} as const
/** Pack target canvas for pants plates. */
export const PLATE_PANTS = {
  width: 820,
  height: 1180,
  hookY: 42,
  bodyH: 1180,
  maxWRatio: 0.7,
  canvasW: 820,
  canvasH: 1180,
} as const
/** Legacy spacing constant (baked-plate era); UI hanger uses SVG + cutout math. */
export const PLATE_BODY_TOP = 150

export function garmentKind(title: string): 'shirt' | 'pants' {
  return /\b(pants?|jeans|shorts|sweatpants|trousers)\b/i.test(title) ? 'pants' : 'shirt'
}

export const MARQUEE_HEIGHT = 44
export const ROD_Y_RATIO = 0.22
export const ROD_THICKNESS = 6
export const ROD_INSET = 24
/** Pull the hanger SVG up so the hook apex meets the metal rod center. */
export const HOOK_OVERLAP = 14
export const PAGE_BG = '#f4f1ea'

export function rackMetrics(viewportW: number) {
  const mobile = viewportW < 768
  /** Compact slots so a real closet row of neighbors stays in frame. */
  const itemWidth = mobile
    ? Math.round(viewportW * 0.3)
    : Math.round(Math.min(188, Math.max(142, viewportW * 0.102)))
  const gap = mobile ? 2 : viewportW < 1024 ? 4 : 6
  const pad = viewportW / 2 - itemWidth / 2
  const step = itemWidth + gap
  return { mobile, itemWidth, gap, pad, step }
}

export function snapXForIndex(index: number, step: number) {
  return -index * step
}

export function indexFromX(x: number, step: number, count: number) {
  if (step <= 0 || count <= 0) return 0
  return Math.max(0, Math.min(count - 1, Math.round(-x / step)))
}

export function indexFromScroll(scrollLeft: number, step: number, count: number) {
  if (step <= 0 || count <= 0) return 0
  return Math.max(0, Math.min(count - 1, Math.round(scrollLeft / step)))
}

/** Default snap index so the rack opens with neighbors on both sides. */
export function rackInitialIndex(count: number) {
  if (count <= 1) return 0
  if (count <= 3) return 1
  return Math.floor(count / 2)
}
