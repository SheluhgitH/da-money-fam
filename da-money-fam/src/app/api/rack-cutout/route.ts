import { readFile } from 'fs/promises'
import path from 'path'
import { NextResponse } from 'next/server'
import sharp from 'sharp'
import { knockStudioRgbaSafe } from '@/lib/rack-cutout'
import { normalizeShirtRgba } from '@/lib/rack-cutout-normalize'

const SHOPIFY_HOST = 'cdn.shopify.com'

function allowedSrc(raw: string) {
  if (raw.startsWith('/store/merch/')) {
    const rel = raw.replace(/^\/+/, '')
    if (rel.includes('..')) return null
    return { kind: 'local' as const, rel }
  }
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' || url.hostname !== SHOPIFY_HOST) return null
    return { kind: 'remote' as const, href: url.toString() }
  } catch {
    return null
  }
}

async function loadBytes(target: NonNullable<ReturnType<typeof allowedSrc>>) {
  if (target.kind === 'local') {
    const abs = path.resolve(process.cwd(), 'public', target.rel)
    const root = path.resolve(process.cwd(), 'public', 'store', 'merch')
    if (abs !== root && !abs.startsWith(root + path.sep)) throw new Error('path')
    return readFile(abs)
  }
  const res = await fetch(target.href, {
    headers: { Accept: 'image/*' },
    next: { revalidate: 86400 },
  })
  if (!res.ok) throw new Error(`upstream ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

// In-process cache so repeat visits skip the sharp pipeline entirely.
const cutoutCache = new Map<string, Buffer>()
const CACHE_MAX = 60

export async function GET(req: Request) {
  const url = new URL(req.url)
  const raw = url.searchParams.get('src')
  const pants = url.searchParams.get('t') === 'pants'
  if (!raw) return NextResponse.json({ error: 'src required' }, { status: 400 })
  const target = allowedSrc(raw)
  if (!target) return NextResponse.json({ error: 'src not allowed' }, { status: 400 })
  const ver = url.searchParams.get('v') ?? '1'
  const key = `${ver}:${pants ? 'pants:' : 'shirt:'}${target.kind === 'local' ? target.rel : target.href}`

  const hit = cutoutCache.get(key)
  if (hit) {
    return new NextResponse(new Uint8Array(hit), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    })
  }

  try {
    const input = await loadBytes(target)
    const trimmed = await sharp(input).ensureAlpha().trim({ threshold: 20 }).toBuffer()
    const { data, info } = await sharp(trimmed).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const knocked = knockStudioRgbaSafe(data, info.width, info.height)
    const raw = {
      raw: { width: info.width, height: info.height, channels: 4 as const },
    }
    let png: Buffer
    if (pants) {
      png = await sharp(knocked, raw).resize({ width: 900, withoutEnlargement: false }).png().toBuffer()
    } else {
      // Height-first: scale the garment bbox to a shared body height so all
      // shirts render at the same visual size regardless of aspect ratio.
      png = await normalizeShirtRgba(knocked, info.width, info.height)
    }

    if (cutoutCache.size >= CACHE_MAX) {
      cutoutCache.delete(cutoutCache.keys().next().value as string)
    }
    cutoutCache.set(key, png)

    return new NextResponse(new Uint8Array(png), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    })
  } catch (error) {
    console.error('rack-cutout', error)
    return NextResponse.json({ error: 'cutout failed' }, { status: 502 })
  }
}
