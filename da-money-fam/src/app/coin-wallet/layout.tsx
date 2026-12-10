import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'DMF Coinz',
  description: 'Buy DMF Coinz packs for Ad Studio.',
  alternates: { canonical: '/coin-wallet' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
