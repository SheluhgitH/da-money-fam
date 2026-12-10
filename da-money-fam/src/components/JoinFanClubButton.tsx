'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthProvider'
import { FAN_CLUB_PRICE_MONTHLY } from '@/lib/fan-perks'

export default function JoinFanClubButton({ className }: { className?: string }) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onClick = async () => {
    if (!user) {
      window.location.href = '/signup?redirect=/fan-club&intent=subscribe'
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/checkout/subscribe', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Checkout failed')
      if (data.url) window.location.href = data.url
      else throw new Error('No checkout URL')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed')
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={loading}
        className={
          className ||
          'px-8 py-3 bg-gold text-black text-xs font-bold uppercase tracking-wider rounded-full hover:bg-white transition-colors disabled:opacity-50'
        }
      >
        {loading ? 'Redirecting…' : `Join Fan Club · $${FAN_CLUB_PRICE_MONTHLY}/mo`}
      </button>
      {error ? <p className="text-red-300 text-xs mt-2">{error}</p> : null}
      <p className="text-gray-400 text-[11px] mt-3">
        By continuing you agree to the <a className="underline" href="/terms">Terms</a> and{' '}
        <a className="underline" href="/privacy">Privacy Policy</a>.
      </p>
    </div>
  )
}
