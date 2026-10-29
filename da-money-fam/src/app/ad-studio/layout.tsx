import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Ad Studio',
  description: 'Generate videos and images with DMF Coinz.',
  alternates: { canonical: '/ad-studio' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
