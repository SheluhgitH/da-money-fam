import { readdir, readFile } from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import { PLATE, alphaBBox } from './rack-compose.mjs'

const root = process.cwd()

function kind(slug) {
  return slug.includes('pants') ? 'pants' : 'shirt'
}

const rows = []
let failed = 0

for (const role of ['front']) {
  const dir = path.join(root, 'public', 'rack', role)
  const names = (await readdir(dir)).filter((n) => n.endsWith('.png'))
  for (const name of names) {
    const slug = name.replace(/\.png$/, '')
    const k = kind(slug)
    const spec = PLATE[k]
    const buf = await readFile(path.join(dir, name))
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const bbox = alphaBBox(data, info.width, info.height)
    const canvasOk = info.width === spec.canvasW && info.height === spec.canvasH
    const topOk = bbox ? bbox.top <= 8 : false
    // Full garment must fit inside the canvas — no sleeve or hem outside the file.
    const insideOk = Boolean(
      bbox &&
        bbox.left >= 0 &&
        bbox.top >= 0 &&
        bbox.left + bbox.width <= info.width &&
        bbox.top + bbox.height <= info.height &&
        bbox.width <= spec.canvasW &&
        bbox.height <= spec.canvasH
    )
    // Contain scale with a small air inset — one edge should nearly fill (~3% pad).
    const fillsEdge =
      bbox &&
      (bbox.width >= spec.canvasW * 0.94 || bbox.height >= spec.canvasH * 0.94)
    let paper = 0
    let opaque = 0
    for (let i = 0; i < info.width * info.height; i++) {
      const o = i * 4
      if (data[o + 3] < 40) continue
      opaque++
      if ((data[o] + data[o + 1] + data[o + 2]) / 3 >= 248) paper++
    }
    const paperPct = opaque ? (100 * paper) / opaque : 0
    const paperOk = paperPct < 12
    const ok = canvasOk && topOk && insideOk && fillsEdge && paperOk
    if (!ok) failed++
    rows.push({
      role,
      slug,
      ok,
      canvasOk,
      top: bbox?.top ?? -1,
      w: bbox?.width ?? 0,
      h: bbox?.height ?? 0,
      paperPct: Math.round(paperPct * 10) / 10,
    })
    const bits = [
      canvasOk ? 'canvas' : 'CANVAS',
      topOk ? 'top' : `TOP ${bbox?.top}`,
      insideOk ? 'inside' : 'OUTSIDE',
      fillsEdge ? 'fit' : `FIT ${bbox?.width}x${bbox?.height}`,
      paperOk ? 'clear' : `WHITE ${paperPct.toFixed(1)}%`,
    ]
    console.log(ok ? 'PASS' : 'FAIL', role, slug, bits.join(' '))
  }
}

console.log(JSON.stringify({ failed, rows }, null, 2))
if (failed) process.exit(1)
console.log('checklist passed')
