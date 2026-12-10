import sharp from 'sharp'
import { PLATE_BODY_TOP, PLATE_PANTS, PLATE_SHIRT } from '@/components/rack/layout'
import { knockStudioRgbaSafe as knockStudio } from '@/lib/rack-knock'

export type RackKind = 'shirt' | 'pants'
export type RackRole = 'front' | 'side'

export { knockStudio }


type PlateSpec = {
  width: number
  height: number
  hookY: number
  bodyH: number
  maxWRatio?: number
  canvasW?: number
  canvasH?: number
  chestW?: number
}

function plateSpec(kind: RackKind): PlateSpec {
  const base = kind === 'pants' ? PLATE_PANTS : PLATE_SHIRT
  return { ...base, bodyTop: PLATE_BODY_TOP } as PlateSpec & { bodyTop: number }
}

export function alphaBBox(data: Buffer, width: number, height: number, alphaMin = 18) {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3]
      if (a < alphaMin) continue
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }
  if (maxX < minX) return null
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
}

/** Start the garment crop just under the wire bar (center-column scan). */
function rowOpaque(data: Buffer, width: number, y: number) {
  let n = 0
  const o = y * width * 4
  for (let x = 0; x < width; x++) if (data[o + x * 4 + 3] > 24) n++
  return n
}

export function garmentCropBox(
  data: Buffer,
  width: number,
  height: number,
  bbox: { left: number; top: number; width: number; height: number }
) {
  const scanEnd = Math.min(height - 1, bbox.top + Math.round(height * 0.22))
  let barY = bbox.top
  let best = 0
  for (let y = bbox.top; y <= scanEnd; y++) {
    const n = rowOpaque(data, width, y)
    if (n > best) {
      best = n
      barY = y
    }
  }
  const top = Math.min(height - 40, barY + 8)
  const bottom = bbox.top + bbox.height
  return { left: 0, top, width, height: Math.max(40, bottom - top) }
}

function chestSpan(data: Buffer, width: number, height: number) {
  const bbox = alphaBBox(data, width, height)
  if (!bbox) return Math.max(1, width)
  const scanEnd = Math.min(height - 1, bbox.top + Math.round(bbox.height * 0.4))
  let best = 1
  for (let y = bbox.top; y <= scanEnd; y++) {
    let left = -1
    let right = -1
    const row = y * width * 4
    for (let x = 0; x < width; x++) {
      if (data[row + x * 4 + 3] > 24) {
        if (left < 0) left = x
        right = x
      }
    }
    if (left >= 0) best = Math.max(best, right - left + 1)
  }
  return best
}

/** Fit the whole alpha box inside the canvas. Never crop sleeves or hem. */
function scaleGarmentDims(contentW: number, contentH: number, plate: PlateSpec, _chestW = contentW) {
  const canvasW = plate.canvasW ?? plate.width
  const canvasH = plate.canvasH ?? plate.bodyH
  // Leave a few pixels of air so sleeve tips don't look clipped by the frame.
  const scale = Math.min(canvasW / Math.max(1, contentW), canvasH / Math.max(1, contentH)) * 0.97
  return {
    outW: Math.max(1, Math.round(contentW * scale)),
    outH: Math.max(1, Math.round(contentH * scale)),
  }
}

async function pasteOnCanvas(body: Buffer, plate: PlateSpec) {
  const canvasW = plate.canvasW ?? plate.width
  const canvasH = plate.canvasH ?? plate.bodyH
  const meta = await sharp(body).metadata()
  const w = meta.width ?? canvasW
  const left = Math.max(0, Math.round((canvasW - w) / 2))
  return sharp({
    create: {
      width: canvasW,
      height: canvasH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: body, left, top: 0 }])
    .png()
    .toBuffer()
}

/**
 * Knock studio, crop garment, scale to uniform bodyH — transparent PNG only (UI draws hanger).
 * mode `cutout` treats the whole alpha bbox as fabric; `plate` drops the top hanger zone.
 */
export async function packRackPlate(
  generated: Buffer,
  kind: RackKind,
  role: RackRole,
  mode: 'plate' | 'cutout' = 'plate'
): Promise<Buffer> {
  const plate = plateSpec(kind)
  const { data, info } = await sharp(generated).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const knocked = knockStudio(data, info.width, info.height)
  const bbox = alphaBBox(knocked, info.width, info.height)
  if (!bbox) throw new Error('empty plate')
  const crop = mode === 'cutout' ? bbox : garmentCropBox(knocked, info.width, info.height, bbox)
  let bodyRaw = await sharp(knocked, {
    raw: { width: info.width, height: info.height, channels: 4 as const },
  })
    .extract(crop)
    .png()
    .toBuffer()
  try {
    bodyRaw = await sharp(bodyRaw).trim({ threshold: 12 }).png().toBuffer()
  } catch {
    /* already tight */
  }

  const tight = await sharp(bodyRaw).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const span = plate.chestW ? chestSpan(tight.data, tight.info.width, tight.info.height) : tight.info.width
  const { outW, outH } = scaleGarmentDims(
    tight.info.width,
    tight.info.height,
    plate,
    span
  )
  let body = await sharp(bodyRaw).resize({ width: outW, height: outH, fit: 'fill' }).png().toBuffer()
  if (role === 'side') body = await sharp(body).modulate({ brightness: 0.92 }).png().toBuffer()
  return pasteOnCanvas(body, plate)
}

/** Re-pack an on-disk asset to uniform garment height (strips baked hangers when mode is plate). */
export async function normalizePlateFile(buf: Buffer, kind: RackKind, role: RackRole) {
  return packRackPlate(buf, kind, role, 'plate')
}
