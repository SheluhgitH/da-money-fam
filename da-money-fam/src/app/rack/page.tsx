import type { Metadata } from 'next'
import dynamic from 'next/dynamic'
import Navigation from '@/components/Navigation'
import { getRackProducts } from '@/lib/rack-products'

const RackClient = dynamic(() => import('@/components/rack/RackClient'), {
  ssr: false,
  loading: () => (
    <div
      className="flex min-h-[72vh] items-center justify-center text-sm text-neutral-500"
      aria-busy="true"
    >
      Loading rack…
    </div>
  ),
})

export const revalidate = 300

export const metadata: Metadata = {
  title: 'The Rack',
  description: 'Browse Da Money Fam merch on the clothing rack — hangers, drops, and availability.',
}

export default async function RackPage() {
  const products = await getRackProducts()

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f4f1ea] text-black">
      <Navigation />
      {products.length === 0 ? (
        <p className="px-6 pt-40 text-center text-neutral-600">No products on the rack yet.</p>
      ) : (
        <RackClient products={products} />
      )}
    </main>
  )
}
