import type { Metadata } from 'next'
import { LegalPage } from '@/components/LegalPage'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Da Money Fam collects and uses account, payment, and analytics data.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>PLACEHOLDER — owner must replace this text before treating it as legal advice.</p>
      <h2 className="text-white font-serif text-xl">Data we collect</h2>
      <p>PLACEHOLDER: account details you submit (name, email, password via Supabase Auth), purchase records processed by Stripe, and site analytics (Vercel Analytics).</p>
      <h2 className="text-white font-serif text-xl">Payments</h2>
      <p>PLACEHOLDER: card data is collected by Stripe, not stored on damoneyfam.com.</p>
    </LegalPage>
  )
}
