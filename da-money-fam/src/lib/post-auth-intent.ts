'use client'

/** Resume checkout after signup/login. Does not change checkout API handlers. */
export async function resumeAuthIntent(params: URLSearchParams): Promise<boolean> {
  const intent = params.get('intent')
  if (intent === 'subscribe') {
    const res = await fetch('/api/checkout/subscribe', { method: 'POST' })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.url) {
      window.location.href = data.url
      return true
    }
    return false
  }
  if (intent === 'coinz') {
    const pack = params.get('pack')
    if (!pack) return false
    const res = await fetch('/api/coinz/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ package_id: pack, return_path: '/coin-wallet' }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.url) {
      window.location.href = data.url
      return true
    }
  }
  return false
}
