import sharp from 'sharp'

/** Keep in sync with src/components/rack/layout.ts */
export const PLATE = {
  shirt: { width: 1100, height: 1100, hookY: 42, bodyH: 1100, bodyTop: 0, maxWRatio: 1, canvasW: 1100, canvasH: 1100 },
  pants: { width: 820, height: 1180, hookY: 42, bodyH: 1180, bodyTop: 0, maxWRatio: 0.7, canvasW: 820, canvasH: 1180 },
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

/**
 * Remove a studio backdrop.
 *
 * Samples the opaque part of the border ring to learn the true backdrop colour
 * (transparent corners must not drag the estimate toward black), then grows a
 * region inward. Each step compares against the *local* neighbour as well as the
 * backdrop median, so a soft light-to-white gradient is cleared instead of being
 * left behind as an opaque box around the garment.
 */
export function knockStudio(data, width, height) {
  const out = Buffer.from(data)
  const ring = []
  const sampleRing = (x, y) => {
    const o = (y * width + x) * 4
    if (out[o + 3] > 200) ring.push(out[o], out[o + 1], out[o + 2])
  }
  for (let x = 0; x < width; x++) {
    sampleRing(x, 0)
    sampleRing(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    sampleRing(0, y)
    sampleRing(width - 1, y)
  }
  const samples = ring.length / 3
  // Mostly transparent border: already a cutout, nothing to knock.
  if (samples < Math.max(8, Math.round((width + height) * 0.25))) return out

  const median = [0, 1, 2].map((channel) => {
    const values = new Array(samples)
    for (let i = 0; i < samples; i++) values[i] = ring[i * 3 + channel]
    values.sort((a, b) => a - b)
    return values[values.length >> 1]
  })
  const luma = (median[0] + median[1] + median[2]) / 3
  const nearWhite = luma > 200
  // A busy border means the garment itself reaches the edge — leave it alone.
  const uniformLimit = nearWhite ? 46 : 78
  let uniformCount = 0
  for (let i = 0; i < samples; i++) {
    if (colorDist(ring[i * 3], ring[i * 3 + 1], ring[i * 3 + 2], median[0], median[1], median[2]) < uniformLimit) {
      uniformCount++
    }
  }
  if (uniformCount / samples < 0.7) return out

  const localTol = nearWhite ? 18 : 36
  const globalTol = nearWhite ? 38 : 96
  const seen = new Uint8Array(width * height)
  const stack = []
  const nearMedian = (o) =>
    colorDist(out[o], out[o + 1], out[o + 2], median[0], median[1], median[2]) < globalTol
  const isBackdrop = (o) => {
    if (!nearMedian(o)) return false
    if (!nearWhite) return true
    const l = (out[o] + out[o + 1] + out[o + 2]) / 3
    return l >= Math.max(220, luma - 8)
  }
  if (nearWhite) {
    const paper = (o) => out[o + 3] > 24 && (out[o] + out[o + 1] + out[o + 2]) / 3 >= 248
    const seenW = new Uint8Array(width * height)
    const queue = []
    const seed = (x, y) => {
      const i = y * width + x
      if (seenW[i]) return
      const o = i * 4
      if (out[o + 3] <= 24) {
        seenW[i] = 1
        return
      }
      if (!paper(o)) return
      seenW[i] = 1
      out[o + 3] = 0
      queue.push(x, y)
    }
    for (let x = 0; x < width; x++) {
      seed(x, 0)
      seed(x, height - 1)
    }
    for (let y = 0; y < height; y++) {
      seed(0, y)
      seed(width - 1, y)
    }
    while (queue.length) {
      const y = queue.pop()
      const x = queue.pop()
      for (const [nx, ny] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ]) {
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
        const ni = ny * width + nx
        if (seenW[ni]) continue
        const no = ni * 4
        if (out[no + 3] <= 24) {
          seenW[ni] = 1
          continue
        }
        if (!paper(no)) continue
        seenW[ni] = 1
        out[no + 3] = 0
        queue.push(nx, ny)
      }
    }
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const o = (y * width + x) * 4
        if (out[o + 3] === 0) continue
        const l = (out[o] + out[o + 1] + out[o + 2]) / 3
        if (l < 240) continue
        const touch =
          out[o - 1] === 0 ||
          out[o + 7] === 0 ||
          out[o - width * 4 + 3] === 0 ||
          out[o + width * 4 + 3] === 0
        if (touch) out[o + 3] = 0
      }
    }
    return out
  }
  const clear = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const i = y * width + x
    if (seen[i]) return
    const o = i * 4
    if (out[o + 3] <= 24) {
      seen[i] = 1
      return
    }
    if (!isBackdrop(o)) return
    seen[i] = 1
    out[o + 3] = 0
    stack.push(x, y)
  }
  const grow = (x, y) => {
    const from = (y * width + x) * 4
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const ni = ny * width + nx
      if (seen[ni]) continue
      const no = ni * 4
      if (out[no + 3] <= 24) {
        seen[ni] = 1
        continue
      }
      const local = colorDist(out[no], out[no + 1], out[no + 2], out[from], out[from + 1], out[from + 2])
      if (local < localTol && isBackdrop(no)) {
        seen[ni] = 1
        out[no + 3] = 0
        stack.push(nx, ny)
      }
    }
  }
  for (let x = 0; x < width; x++) {
    clear(x, 0)
    clear(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    clear(0, y)
    clear(width - 1, y)
  }
  while (stack.length) {
    const y = stack.pop()
    const x = stack.pop()
    grow(x, y)
  }
  return out
}

function isLikelyPreCutAlpha(data, width, height) {
  const pixels = width * height
  if (pixels <= 0) return false
  let transparent = 0
  let borderTransparent = 0
  let borderTotal = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3]
      const edge = x === 0 || y === 0 || x === width - 1 || y === height - 1
      if (a < 40) {
        transparent++
        if (edge) borderTransparent++
      }
      if (edge) borderTotal++
    }
  }
  if (transparent / pixels > 0.12) return true
  if (borderTotal > 0 && borderTransparent / borderTotal > 0.35) return true
  return false
}

export function knockStudioSafe(data, width, height) {
  if (isLikelyPreCutAlpha(data, width, height)) return Buffer.from(data)
  return knockStudio(data, width, height)
}

export function alphaBBox(data, width, height, alphaMin = 18) {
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

/**
 * Garment sits under the wire bar. Scan the center column for the lowest opaque
 * pixel in the upper third (hook + neck + bar), then start the body just below it.
 */
function rowOpaque(data, width, y) {
  let n = 0
  const o = y * width * 4
  for (let x = 0; x < width; x++) if (data[o + x * 4 + 3] > 24) n++
  return n
}

/**
 * The wire bar is the widest opaque row in the top of the plate. Start the
 * garment a few pixels under it so the hanger is not scaled with the body.
 */
export function garmentCropBox(data, width, height, bbox) {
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

export async function hangerSvgBuffer(width) {
  const h = Math.round(width * (46 / 80))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 46" width="${width}" height="${h}">
    <path d="M40 16 V9 a6 6 0 1 1 8 0" fill="none" stroke="#8a8a8a" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M8 16 L40 12 L72 16" fill="none" stroke="#8a8a8a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M9 16h62" stroke="#7a7a7a" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

/** Widest opaque span in the top 40% of the garment (shoulders / chest). */
export function chestSpan(data, width, height) {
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
export function scaleGarmentDims(contentW, contentH, plate, _chestW) {
  const canvasW = plate.canvasW ?? plate.width
  const canvasH = plate.canvasH ?? plate.bodyH
  // Leave a few pixels of air so sleeve tips don't look clipped by the frame.
  const scale = Math.min(canvasW / Math.max(1, contentW), canvasH / Math.max(1, contentH)) * 0.97
  return {
    outW: Math.max(1, Math.round(contentW * scale)),
    outH: Math.max(1, Math.round(contentH * scale)),
  }
}

async function pasteOnCanvas(body, plate) {
  const canvasW = plate.canvasW ?? plate.width
  const canvasH = plate.canvasH ?? plate.bodyH
  const meta = await sharp(body).metadata()
  const w = meta.width ?? canvasW
  const h = meta.height ?? canvasH
  const left = Math.max(0, Math.round((canvasW - w) / 2))
  return sharp({
    create: { width: canvasW, height: canvasH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: body, left, top: 0 }])
    .png()
    .toBuffer()
}

/**
 * Knock studio, strip hanger zone, scale garment to plate.bodyH, return tight transparent PNG.
 * The rack UI draws the SVG hanger — do not bake it into assets.
 * @param {'cutout'|'plate'} mode cutout = full alpha is garment; plate = drop top of bbox (AI hanger)
 */
export async function packGeneratedPlate(generated, kind, role, mode = 'plate') {
  const plate = PLATE[kind]
  const { data, info } = await sharp(generated).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const knocked = knockStudioSafe(data, info.width, info.height)
  const bbox = alphaBBox(knocked, info.width, info.height)
  if (!bbox) throw new Error('empty plate')
  const crop = mode === 'cutout' ? bbox : garmentCropBox(knocked, info.width, info.height, bbox)
  let bodyRaw = await sharp(knocked, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .extract(crop)
    .png()
    .toBuffer()
  try {
    bodyRaw = await sharp(bodyRaw).trim({ threshold: 12 }).png().toBuffer()
  } catch {
    /* already tight */
  }

  const tightMeta = await sharp(bodyRaw).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const tightBox = alphaBBox(tightMeta.data, tightMeta.info.width, tightMeta.info.height) ?? {
    left: 0,
    top: 0,
    width: tightMeta.info.width,
    height: tightMeta.info.height,
  }
  const span = plate.chestW ? chestSpan(tightMeta.data, tightMeta.info.width, tightMeta.info.height) : tightBox.width
  const { outW, outH } = scaleGarmentDims(tightBox.width, tightBox.height, plate, span)
  let body = await sharp(bodyRaw)
    .extract(tightBox)
    .resize({ width: outW, height: outH, fit: 'fill' })
    .png()
    .toBuffer()
  if (role === 'side') body = await sharp(body).modulate({ brightness: 0.92 }).png().toBuffer()
  return pasteOnCanvas(body, plate)
}

/** Measure trimmed garment alpha bbox (uniform height target = plate.bodyH). */
export async function measurePlate(buf, kind) {
  const plate = PLATE[kind]
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const bbox = alphaBBox(data, info.width, info.height)
  const bodyHeight = bbox?.height ?? 0
  return {
    width: info.width,
    height: info.height,
    hookRow: -1,
    bodyHeight,
    bodyTop: bbox?.top ?? null,
    specBodyH: plate.bodyH,
    specHookY: plate.hookY,
  }
}
