import { NextResponse } from 'next/server'
import { VERIFIED_KICK_VIDEOS } from '@/data/kick-videos'
import { getStreamVideosForApi } from '@/lib/kick-videos-sync'
import { KICK_CHANNEL_SLUG } from '@/lib/streams'

export const dynamic = 'force-dynamic'

let cached: { at: number; videos: unknown } | null = null
const CACHE_MS = 15 * 60 * 1000

export async function GET() {
  try {
    const videos = await getStreamVideosForApi()
    const list = Array.isArray(videos) ? videos : []
    if (list.length) cached = { at: Date.now(), videos: list }
    return NextResponse.json({ videos: list, channel: KICK_CHANNEL_SLUG })
  } catch (error) {
    console.warn('Kick videos route error:', error)
    if (cached && Date.now() - cached.at < CACHE_MS) {
      return NextResponse.json({ videos: cached.videos, channel: KICK_CHANNEL_SLUG, stale: true })
    }
    return NextResponse.json({ videos: VERIFIED_KICK_VIDEOS, channel: KICK_CHANNEL_SLUG })
  }
}
