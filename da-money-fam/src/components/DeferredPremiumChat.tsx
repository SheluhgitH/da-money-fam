'use client'

import dynamic from 'next/dynamic'
import { useIdleReady } from '@/hooks/useMotionPolicy'

const PremiumChat = dynamic(() => import('@/components/PremiumChat'), { ssr: false })

export default function DeferredPremiumChat() {
  const ready = useIdleReady({ timeoutMs: 4000 })
  if (!ready) return null
  return <PremiumChat />
}
