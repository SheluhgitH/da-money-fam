import type { Metadata } from 'next'
import { LegalPage } from '@/components/LegalPage'

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'Refund and return notes for Da Money Fam digital goods, Coinz, and merch.',
  alternates: { canonical: '/refunds' },
}

export default function RefundsPage() {
  return (
    <LegalPage title="Refund Policy">
      <p>PLACEHOLDER — owner must replace this text.</p>
      <h2 className="text-white font-serif text-xl">Digital song downloads</h2>
      <p>PLACEHOLDER: refund window for digital songs.</p>
      <h2 className="text-white font-serif text-xl">Fan Club</h2>
      <p>PLACEHOLDER: how to cancel and whether unused time is refunded.</p>
      <h2 className="text-white font-serif text-xl">Coinz</h2>
      <p>PLACEHOLDER: Coinz refundable or not, and expiry.</p>
      <h2 className="text-white font-serif text-xl">Merch</h2>
      <p>PLACEHOLDER: returns, shipping, and 1-of-1 items sold on this site versus the Shopify store.</p>
    </LegalPage>
  )
}
