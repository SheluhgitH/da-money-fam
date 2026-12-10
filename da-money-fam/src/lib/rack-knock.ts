/**
 * Shared studio-backdrop knockout for rack assets.
 *
 * Both the build-time packer (`rack-pack.ts`) and the runtime cutout API
 * (`api/rack-cutout`) must knock backgrounds the same way, otherwise a plate can
 * render with an opaque box behind it.
 *
 * Why the border ring instead of the four corners: source photos frequently ship
 * with transparent corners. Averaging those gives a near-black "backdrop" and the
 * flood then eats dark garments from the edges inward.
 */

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

/**
 * Returns a new RGBA buffer with the studio backdrop made transparent.
 * Safe to call on an image that is already a cutout (it returns it unchanged).
 */
export function knockStudioRgba(data: Buffer, width: number, height: number) {
  const out = Buffer.from(data)

  // Learn the backdrop from opaque pixels on the border ring only.
  const ring: number[] = []
  const sampleRing = (x: number, y: number) => {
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
  if (samples < Math.max(8, Math.round((width + height) * 0.25))) return out

  const median = [0, 1, 2].map((channel) => {
    const values = new Array<number>(samples)
    for (let i = 0; i < samples; i++) values[i] = ring[i * 3 + channel]
    values.sort((a, b) => a - b)
    return values[values.length >> 1]
  })
  const luma = (median[0] + median[1] + median[2]) / 3
  const nearWhite = luma > 200
  const uniformLimit = nearWhite ? 46 : 78
  let uniformCount = 0
  for (let i = 0; i < samples; i++) {
    const d = colorDist(
      ring[i * 3],
      ring[i * 3 + 1],
      ring[i * 3 + 2],
      median[0],
      median[1],
      median[2]
    )
    if (d < uniformLimit) uniformCount++
  }
  // A busy border means the garment itself reaches the edge — leave it alone.
  // 0.7 tolerates a garment that touches part of the frame on one side (very
  // common on Shopify studio shots) while still refusing photos with busy edges.
  if (uniformCount / samples < 0.7) return out

  // On white/near-white studios, keep the tolerance tight. Loose global matching
  // treats white fabric like backdrop and eats snow-wash/light pants from the inside.
  const localTol = nearWhite ? 18 : 36
  const globalTol = nearWhite ? 38 : 96
  const seen = new Uint8Array(width * height)
  const stack: number[] = []

  const nearMedian = (o: number) =>
    colorDist(out[o], out[o + 1], out[o + 2], median[0], median[1], median[2]) < globalTol
  /** On white studios, only peel true backdrop highlights — not gray garment fabric. */
  const isBackdrop = (o: number) => {
    if (!nearMedian(o)) return false
    if (!nearWhite) return true
    const l = (out[o] + out[o + 1] + out[o + 2]) / 3
    return l >= Math.max(220, luma - 8)
  }

  if (nearWhite) {
    const paper = (o: number) => {
      if (out[o + 3] <= 24) return false
      return (out[o] + out[o + 1] + out[o + 2]) / 3 >= 248
    }
    const seenW = new Uint8Array(width * height)
    const queue: number[] = []
    const seed = (x: number, y: number) => {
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
      const y = queue.pop() as number
      const x = queue.pop() as number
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

  const clear = (x: number, y: number) => {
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

  const grow = (x: number, y: number) => {
    const from = (y * width + x) * 4
    const neighbours = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]
    for (const [nx, ny] of neighbours) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const ni = ny * width + nx
      if (seen[ni]) continue
      const no = ni * 4
      if (out[no + 3] <= 24) {
        seen[ni] = 1
        continue
      }
      const local = colorDist(
        out[no],
        out[no + 1],
        out[no + 2],
        out[from],
        out[from + 1],
        out[from + 2]
      )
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
    const y = stack.pop() as number
    const x = stack.pop() as number
    grow(x, y)
  }

  // Halo soften only on dark backdrops — the same pass thins white garment highlights.
  if (!nearWhite) {
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const o = (y * width + x) * 4
        if (out[o + 3] === 0) continue
        if (!nearMedian(o)) continue
        const touching =
          (out[o - 1] === 0 ? 1 : 0) +
          (out[o + 7] === 0 ? 1 : 0) +
          (out[o - width * 4 + 3] === 0 ? 1 : 0) +
          (out[o + width * 4 + 3] === 0 ? 1 : 0)
        if (touching > 0) out[o + 3] = Math.round(out[o + 3] * (1 - touching * 0.25))
      }
    }
  }

  return out
}

/** Skip knocking when the image is already a cutout (prevents double-eating light garments). */
export function isLikelyPreCutAlpha(data: Buffer, width: number, height: number) {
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

export function knockStudioRgbaSafe(data: Buffer, width: number, height: number) {
  if (isLikelyPreCutAlpha(data, width, height)) return Buffer.from(data)
  return knockStudioRgba(data, width, height)
}
