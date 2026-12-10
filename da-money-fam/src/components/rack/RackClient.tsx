'use client'

import type { RackProduct } from '@/lib/rack-products'
import Rack from '@/components/rack/Rack'

export default function RackClient({ products }: { products: RackProduct[] }) {
  return <Rack products={products} />
}