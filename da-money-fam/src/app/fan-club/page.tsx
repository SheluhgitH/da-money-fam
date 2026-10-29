import type { Metadata } from 'next'
import { FAN_CLUB_PERKS, FAN_CLUB_PRICE_MONTHLY } from '@/lib/fan-perks'
import JoinFanClubButton from '@/components/JoinFanClubButton'

export const metadata: Metadata = {
  title: 'Fan Club',
  description: `Join the Da Money Fam Fan Club for $${FAN_CLUB_PRICE_MONTHLY}/month. Extended previews, early drops, and fam-only perks.`,
  alternates: { canonical: '/fan-club' },
  openGraph: {
    title: 'Fan Club | Da Money Fam',
    description: `Fan Club from $${FAN_CLUB_PRICE_MONTHLY}/mo.`,
  },
}

export default function FanClubPage() {
  return (
    <main className="min-h-screen bg-matte-black text-white px-4 py-28">
      <div className="max-w-3xl mx-auto">
        <p className="text-gold text-[10px] font-bold tracking-[0.35em] uppercase mb-3">Membership</p>
        <h1 className="font-serif text-4xl md:text-6xl mb-4">Fan Club</h1>
        <p className="text-2xl text-gold mb-6">${FAN_CLUB_PRICE_MONTHLY}/mo</p>
        <p className="text-gray-300 mb-8">
          Extended song previews, early access, and fam-only perks. Billing is handled by Stripe.
        </p>
        <ul className="space-y-2 mb-10">
          {FAN_CLUB_PERKS.map((perk) => (
            <li key={perk.label} className="text-gray-200">
              {perk.label}
            </li>
          ))}
        </ul>
        <JoinFanClubButton />
        <section className="mt-14 space-y-6 text-sm text-gray-300">
          <h2 className="font-serif text-2xl text-white">FAQ</h2>
          <div>
            <h3 className="text-white font-semibold">How does billing work?</h3>
            <p>TODO(owner): confirm billing copy. The $9/mo plan is charged through Stripe Checkout.</p>
          </div>
          <div>
            <h3 className="text-white font-semibold">How do I cancel?</h3>
            <p>TODO(owner): cancel steps. Members can manage the subscription from their account billing portal when it is enabled.</p>
          </div>
        </section>
      </div>
    </main>
  )
}
