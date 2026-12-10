import sharp from 'sharp'
import { SHIRT_TARGET_BODY_HEIGHT } from '@/components/rack/layout'

/**
 * Normalize a knocked-out shirt RGBA buffer to a uniform body height so every
 * shirt occupies the same vertical size on the rack.
 *
 * Height-first: the content bbox height is scaled to SHIRT_TARGET_BODY_HEIGHT
 * and the width follows proportionally. Wide hoodies therefore grow instead of
 * being letterboxed small inside a fixed 900x980 contain canvas.
 *
 * Returns the final PNG buffer.
 */
export async function normalizeShirtRgba(
  knocked: Buffer,
  width: number,
  height: number,
  maxWidth = 1600
) {
  const tight = await sharp(knocked, {
    raw: { width, height, channels: 4 as const },
  })
    .trim({ threshold: 12 })
    .png()
    .toBuffer()

  const meta = await sharp(tight).metadata()
  const contentH = meta.height ?? SHIRT_TARGET_BODY_HEIGHT
  const contentW = meta.width ?? 900

  // Scale so content height = SHIRT_TARGET_BODY_HEIGHT; keep proportions.
  const scale = SHIRT_TARGET_BODY_HEIGHT / contentH
  let outW = Math.round(contentW * scale)
  let outH = SHIRT_TARGET_BODY_HEIGHT

  // Rare safety cap: extremely wide garments still fit the slot.
  if (outW > maxWidth) {
    outW = maxWidth
    outH = Math.round(contentH * (maxWidth / contentW))
  }

  return sharp(tight)
    .resize({ width: outW, height: outH, withoutEnlargement: false })
    .png()
    .toBuffer()
}
