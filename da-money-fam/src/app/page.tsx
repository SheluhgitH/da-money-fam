import type { Metadata } from 'next'
import { getSongById } from '@/lib/store'
import HomePage from '@/components/HomePage'
import { SOCIAL_SAME_AS } from '@/lib/socials'

export const revalidate = 60

type PageProps = {
  searchParams: Promise<{ song?: string }>
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams
  const songId = params.song
  if (!songId) return {}

  const song = await getSongById(songId)
  if (!song) return {}

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://damoneyfam.com'
  const imageUrl = song.album_cover_path.startsWith('http')
    ? song.album_cover_path
    : `${siteUrl}${song.album_cover_path}`

  const title = `${song.title} — ${song.artist}`
  const description = song.description || `Listen and buy ${song.title} by ${song.artist} on Da Money Fam`

  return {
    title: `${title} | Da Money Fam`,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: song.title }],
      url: `${siteUrl}/?song=${songId}#store`,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  }
}

export default function Page() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MusicGroup',
    name: 'Da Money Fam',
    url: 'https://damoneyfam.com',
    sameAs: SOCIAL_SAME_AS,
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HomePage />
    </>
  )
}
