import sideMeta from '@/lib/rack-plate-meta.json'
import { MERCH_CATALOG } from '@/lib/merch'
import { shopLink } from '@/lib/links.mjs'
import { SHOPIFY_PRODUCTS, type ShopifyProduct } from '@/lib/shopify-products'

export type RackProduct = {
  id: string
  slug: string
  title: string
  price: string
  frontImage: string
  backImage?: string
  /** Transparent PNG/WebP cutout. Used on the rack when present instead of multiply blend. */
  cutoutImage?: string
  /** Optional profile plate shown as the hanger turns. */
  sideImage?: string
  /** Legacy: the side plate has a baked hanger, so the SVG hook fades while yawing. */
  sideHasHanger?: boolean
  /** Garment-only plate pair (uniform body height; SVG hanger drawn by the UI). */
  useRackPlates?: boolean
  /** Face-on garment plate PNG. */
  frontPlate?: string
  href: string
}

export function rackDisplaySrc(product: RackProduct, side: 'front' | 'back' = 'front') {
  if (side === 'back') {
    return product.backImage || product.cutoutImage || product.frontImage
  }
  return product.cutoutImage || product.frontImage
}

export function usesCutout(product: RackProduct, side: 'front' | 'back' = 'front') {
  return side === 'front' && Boolean(product.cutoutImage)
}

export function rackCutoutUrl(src: string, kind?: 'pants' | 'shirt') {
  if (!src || src.startsWith('/api/rack-cutout')) return src
  const t = kind === 'pants' ? 'pants' : 'shirt'
  return `/api/rack-cutout?v=19&src=${encodeURIComponent(src)}&t=${t}`
}

export function rackSideSrc(slug: string) {
  return `/rack/side/${slug}.png?v=19`
}

export function rackFrontSrc(slug: string) {
  return `/rack/front/${slug}.png?v=19`
}

type PlateMetaRow = { plates?: boolean; hanger?: boolean }

function plateMeta(slug: string) {
  return (sideMeta as Record<string, PlateMetaRow | undefined>)[slug]
}

/** True when a garment plate pack exists for this slug (front + side PNGs). */
function hasRackPlates(slug: string) {
  const row = plateMeta(slug)
  // `plates` is the current flag; `hanger` was the pre-rename name and stays readable.
  return Boolean(row?.plates ?? row?.hanger)
}

/** Legacy flag for assets with a baked-in side hanger; plate packs do not use it. */
function sideHasHanger(slug: string) {
  if (hasRackPlates(slug)) return false
  return Boolean(sideMeta && (sideMeta as Record<string, { hanger?: boolean }>)[slug]?.hanger)
}

const STRIPE_MERCH_IMAGES: Record<string, string> = {
  '1': '/store/merch/custom-dmf-t-shirt.png',
  '2': '/store/merch/dmf-sweater-1.png',
  '3': '/store/merch/dmf-sweater-2.png',
}

export function shopifyToRackProduct(product: ShopifyProduct): RackProduct {
  return {
    id: product.id,
    slug: product.handle,
    title: product.name,
    price: product.price,
    frontImage: product.image,
    backImage: product.imageBack,
    href: shopLink('rack', product.handle),
    useRackPlates: hasRackPlates(product.handle),
    sideHasHanger: false,
    frontPlate: rackFrontSrc(product.handle),
  }
}

export function stripeMerchToRackProducts(): RackProduct[] {
  return (['1', '2', '3'] as const).map((id) => {
    const item = MERCH_CATALOG[id]
    return {
      id: `stripe-${id}`,
      slug: `1of1-${id}`,
      title: item.name,
      price: `$${item.price.toFixed(2)}`,
      frontImage: STRIPE_MERCH_IMAGES[id],
      href: '/#merch',
      useRackPlates: hasRackPlates(`1of1-${id}`),
      sideHasHanger: false,
      frontPlate: rackFrontSrc(`1of1-${id}`),
    }
  })
}

/** Local plate files only. The rack does not fetch the live Shopify catalog. */
export async function getRackProducts(): Promise<RackProduct[]> {
  const byHandle = new Map(SHOPIFY_PRODUCTS.map((p) => [p.handle, p]))
  const shop: RackProduct[] = []
  for (const slug of Object.keys(sideMeta as Record<string, unknown>)) {
    if (slug.startsWith('1of1-') || !hasRackPlates(slug)) continue
    const product = byHandle.get(slug)
    if (!product) continue
    shop.push(shopifyToRackProduct(product))
  }
  return [...shop, ...stripeMerchToRackProducts()]
}
