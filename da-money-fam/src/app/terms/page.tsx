import type { Metadata } from 'next'
import { LegalPage } from '@/components/LegalPage'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms for using Da Money Fam music, merch, Fan Club, and Coinz.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>PLACEHOLDER — owner must replace this text. Do not treat this page as a finished contract.</p>
      <h2 className="text-white font-serif text-xl">Subscriptions</h2>
      <p>PLACEHOLDER: Fan Club is a recurring Stripe subscription. Describe cancel path here.</p>
      <h2 className="text-white font-serif text-xl">Coinz</h2>
      <p>PLACEHOLDER: whether Coinz are refundable, whether they expire, and that they are spent inside Ad Studio.</p>
      <h2 className="text-white font-serif text-xl">Digital downloads</h2>
      <p>PLACEHOLDER: song purchase license and refund rules.</p>
    </LegalPage>
  )
}
