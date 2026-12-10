/** Live DMFWORLD storefront catalog (handles from dmfworld.myshopify.com/products.json). */

export type ShopifyProduct = {
  id: string
  name: string
  handle: string
  price: string
  image: string
  imageBack?: string
  category: string
}

export const SHOPIFY_COLLECTION_JSON =
  'https://dmfworld.myshopify.com/collections/all/products.json'

export function mapShopifyStorefrontProducts(payload: unknown): ShopifyProduct[] {
  const products = (payload as { products?: unknown[] })?.products
  if (!Array.isArray(products)) return []

  return products
    .map((raw, i) => {
      const p = raw as {
        id?: number
        title?: string
        handle?: string
        product_type?: string
        variants?: { price?: string }[]
        images?: { src?: string }[]
        image?: { src?: string }
      }
      const priceNum = Number(p.variants?.[0]?.price)
      const front = p.images?.[0]?.src || p.image?.src || ''
      const back = p.images?.[1]?.src
      return {
        id: `sh-${p.id ?? i}`,
        name: p.title || 'DMFWORLD product',
        handle: String(p.handle || ''),
        price: Number.isFinite(priceNum) ? `$${priceNum.toFixed(2)}` : '',
        image: front,
        imageBack: back && back !== front ? back : undefined,
        category: (p.product_type || 'apparel').toUpperCase(),
      }
    })
    .filter((p) => p.handle)
}

export const SHOPIFY_PRODUCTS: ShopifyProduct[] = [
  {
    id: 'sh-1',
    name: 'Miracles Signs & Wonders - Oversized Cotton T-Shirt',
    handle: 'miracles-signs-wonders-oversized-cotton-t-shirt',
    price: '$37.99',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/4a9406d017c943c18b927bf4625ea7d5.png?v=1789622133',
    category: 'T-SHIRT',
  },
  {
    id: 'sh-2',
    name: 'Oasis Church MSW Essential Cotton T-Shirt',
    handle: 'oasis-church-msw-essential-cotton-t-shirt',
    price: '$17.96',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/68da5a748f18483ca8e38ab4b00241cf.png?v=1789302501',
    category: 'T-SHIRT',
  },
  {
    id: 'sh-3',
    name: 'Unisex Heavyweight Ruched Sleeves Hoodie',
    handle: 'unisex-heavyweight-ruched-sleeves-hoodie-3',
    price: '$67.92',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/ab0821f94c1d4d4dae88c91d75af3ada.png?v=1785803004',
    category: 'HOODIE',
  },
  {
    id: 'sh-4',
    name: 'Unisex Vintage Wash Layered T-Shirt',
    handle: 'unisex-vintage-wash-layered-t-shirt',
    price: '$47.92',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/824757d825324c17b5bb97f1164eaf25.png?v=1785802992',
    category: 'T-SHIRT',
  },
  {
    id: 'sh-5',
    name: 'Vintage Wash Distressed Layer T-Shirt',
    handle: 'unisex-vintage-wash-distressed-layer-t-shirt',
    price: '$47.92',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/b954748b0cf14d7698e0d91be469170a.png?v=1786732702',
    category: 'T-SHIRT',
  },
  {
    id: 'sh-6',
    name: 'Plaid Contrast Waist Pants',
    handle: 'plaid-contrast-waist-pants',
    price: '$71.86',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/1e36645e5a3a4b64acfb8785586b756c.png?v=1785803013',
    category: 'PANTS',
  },
  {
    id: 'sh-7',
    name: 'Vintage Wash Wide Leg Mesh Sweatpants',
    handle: 'unisex-vintage-wash-wide-leg-mesh-sweatpants',
    price: '$95.84',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/1ae071da2bab42b9b3c4e9a98dbc9406.png?v=1786732733',
    category: 'PANTS',
  },
  {
    id: 'sh-8',
    name: 'Sunfaded Edge Fleece Sweatpants',
    handle: 'sunfaded-edge-fleece-sweatpants',
    price: '$67.86',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/ebc2a48cf26c43058f43bb45cfe332f1.png?v=1785802977',
    category: 'PANTS',
  },
  {
    id: 'sh-9',
    name: 'Snow Wash Drawstring Cotton Pants',
    handle: 'snow-wash-drawstring-cotton-pants',
    price: '$70.53',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/fd68b6e2ce1148b89bd3442061ed8ae5.png?v=1785863766',
    category: 'PANTS',
  },
  {
    id: 'sh-10',
    name: 'LUXURY DMF Essential Cotton T-Shirt',
    handle: 'luxury-dmf-essential-cotton-t-shirt',
    price: '$30.99',
    image:
      'https://cdn.shopify.com/s/files/1/0798/7468/7076/files/d826081dab32404090335d004287d88e.png?v=1785514341',
    category: 'T-SHIRT',
  },
]
