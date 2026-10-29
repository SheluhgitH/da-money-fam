import Link from 'next/link'
import { shopLink } from '@/lib/links.mjs'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-matte-black text-white px-4 py-28">
      <div className="max-w-xl mx-auto text-center">
        <h1 className="font-serif text-4xl mb-4">This page left the set</h1>
        <p className="text-gray-300 mb-8">That URL is not on damoneyfam.com.</p>
        <div className="flex flex-col gap-3">
          <Link href="/" className="text-gold underline">Home</Link>
          <Link href="/#store" className="text-gold underline">Music</Link>
          <a href={shopLink('not_found_shop')} className="text-gold underline" rel="noopener">Shop</a>
          <Link href="/fan-club" className="text-gold underline">Fan Club</Link>
        </div>
      </div>
    </main>
  )
}
