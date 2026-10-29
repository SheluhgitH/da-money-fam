import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Sign in to Da Money Fam.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/login' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
