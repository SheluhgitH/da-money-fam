import { writeFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { packGeneratedPlate } from './rack-compose.mjs'

const root = path.dirname(fileURLToPath(import.meta.url)) + '/..'
const frontDir = path.join(root, 'public', 'rack', 'front')
const API = process.env.RACK_CUTOUT_API || 'http://localhost:3005/api/rack-cutout'
/** Bump whenever the knockout/pack pipeline changes so the API cache cannot serve old plates. */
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

async function fetchCutout(src, kind) {
  const url = `${API}?${CUTOUT_VERSION}&src=${encodeURIComponent(src)}&t=${kind}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(String(res.status))
  return Buffer.from(await res.arrayBuffer())
}

const only = process.argv[2]
for (const [slug, src] of items) {
  if (only && slug !== only) continue
  const kind = slug.includes('pants') ? 'pants' : 'shirt'
  try {
    const cutout = await fetchCutout(src, kind)
    const meta = await sharp(cutout).metadata()
    console.log('cutout', slug, meta.width, meta.height, cutout.length)
    const png = await packGeneratedPlate(cutout, kind, 'front', 'cutout')
    await writeFile(path.join(frontDir, `${slug}.png`), png)
    console.log('front', slug)
  } catch (e) {
    console.error('fail', slug, e.message)
  }
}
