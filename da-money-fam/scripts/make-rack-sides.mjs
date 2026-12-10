import { mkdir, writeFile } from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import { packGeneratedPlate } from './rack-compose.mjs'

const root = process.cwd()
const outDir = path.join(root, 'public', 'rack', 'side')
const API = 'http://localhost:3005/api/rack-cutout'
/** Bump whenever the knockout/pack pipeline changes so the API cache cannot serve old cutouts. */
const CUTOUT_VERSION = 'v=19'

const items = [
  ['miracles-signs-wonders-oversized-cotton-t-shirt', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/4a9406d017c943c18b927bf4625ea7d5.png?v=1789622133'],
  ['oasis-church-msw-essential-cotton-t-shirt', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/68da5a748f18483ca8e38ab4b00241cf.png?v=1789302501'],
  ['unisex-heavyweight-ruched-sleeves-hoodie-3', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/ab0821f94c1d4d4dae88c91d75af3ada.png?v=1785803004'],
  ['unisex-vintage-wash-layered-t-shirt', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/824757d825324c17b5bb97f1164eaf25.png?v=1785802992'],
  ['unisex-vintage-wash-distressed-layer-t-shirt', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/b954748b0cf14d7698e0d91be469170a.png?v=1786732702'],
  ['plaid-contrast-waist-pants', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/1e36645e5a3a4b64acfb8785586b756c.png?v=1785803013'],
  ['unisex-vintage-wash-wide-leg-mesh-sweatpants', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/1ae071da2bab42b9b3c4e9a98dbc9406.png?v=1786732733'],
  ['sunfaded-edge-fleece-sweatpants', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/ebc2a48cf26c43058f43bb45cfe332f1.png?v=1785802977'],
  ['snow-wash-drawstring-cotton-pants', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/fd68b6e2ce1148b89bd3442061ed8ae5.png?v=1785863766'],
  ['luxury-dmf-essential-cotton-t-shirt', 'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/d826081dab32404090335d004287d88e.png?v=1785514341'],
  ['1of1-1', '/store/merch/custom-dmf-t-shirt.png'],
  ['1of1-2', '/store/merch/dmf-sweater-1.png'],
  ['1of1-3', '/store/merch/dmf-sweater-2.png'],
]

const isPants = (slug) => slug.includes('pants')

await mkdir(outDir, { recursive: true })

for (const [slug, src] of items) {
  // Pull the exact normalized cutout the rack renders, so the side plate
  // shares the front's body height and scale.
  const kind = isPants(slug) ? 'pants' : 'shirt'
  const url = `${API}?${CUTOUT_VERSION}&src=${encodeURIComponent(src)}&t=${kind}`
  const res = await fetch(url)
  if (!res.ok) {
    console.error('cutout failed', slug, res.status)
    continue
  }
  const normalized = Buffer.from(await res.arrayBuffer())

  const meta = await sharp(normalized).metadata()
  const w = meta.width
  const h = meta.height
  // Profile squeeze: shrink the garment width only, then paste it centered on a
  // canvas identical to the front cutout so both layers scale identically in
  // the rack frame (object-fit contain agrees for both).
  const squeezed = await sharp(normalized)
    .resize({ width: Math.max(60, Math.round(w * 0.38)), height: h, fit: 'fill' })
    .png()
    .toBuffer()
  const squared = await sharp({
    create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: squeezed, gravity: 'centre' }])
    .modulate({ brightness: 0.62 })
    .png()
    .toBuffer()
  // Normalize through the same packer as the fronts: uniform body height, tight
  // trim, no padding — otherwise the side plate renders at a different scale.
  const png = await packGeneratedPlate(squared, kind, 'side', 'cutout')
  await writeFile(path.join(outDir, `${slug}.png`), png)
  console.log('side', slug, `${w}x${h}`)
}
