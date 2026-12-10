import Link from 'next/link'
import { CONFIG } from '@/config'

export function LegalPage({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <main className="min-h-screen bg-matte-black text-gray-200 px-4 md:px-8 py-28">
      <article className="max-w-3xl mx-auto">
        <h1 className="font-serif text-4xl text-white mb-2">{title}</h1>
        <p className="text-sm text-gray-400 mb-8">Last updated: October 29, 2026</p>
        <div className="space-y-6 text-sm leading-relaxed">{children}</div>
        <p className="mt-10 text-sm">
          Contact:{' '}
          <a className="text-gold underline" href={`mailto:${CONFIG.CONTACT_EMAIL}`}>
            {CONFIG.CONTACT_EMAIL}
          </a>
        </p>
        <p className="mt-6">
          <Link href="/" className="text-gold text-sm underline">
            Back home
          </Link>
        </p>
      </article>
    </main>
  )
}
