import { NextResponse } from 'next/server'
import { getAdStudioGenerationById, updateAdStudioGeneration } from '@/lib/ad-studio-jobs'
import { extractOpenRouterJobId } from '@/lib/seedance-models'
import {
  ensureDurableVideoWithPoster,
  isDurableVideoUrl,
} from '@/lib/ad-studio-video-storage'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params
  if (!id) {
    return NextResponse.json({ error: 'ID is required' }, { status: 400 })
  }

  const gen = await getAdStudioGenerationById(id)
  if (
    !gen ||
    gen.featured === false ||
    gen.admin_hidden ||
    gen.status !== 'completed' ||
    !gen.video_urls?.length
  ) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const durable = gen.video_urls.find(isDurableVideoUrl)
  if (durable) {
    return NextResponse.redirect(durable, 302)
  }

  const jobId = extractOpenRouterJobId(gen.video_urls[0])
  if (!jobId) {
    return NextResponse.json({ error: 'Video unavailable' }, { status: 404 })
  }

  try {
    // Persist once, then redirect to CDN for future requests / Range-friendly playback
    try {
      const persisted = await ensureDurableVideoWithPoster({
        videoUrl: gen.video_urls[0],
        userId: gen.user_id,
        generationId: gen.id,
      })
      if (isDurableVideoUrl(persisted.videoUrl)) {
        const urls = gen.video_urls.map((u) =>
          extractOpenRouterJobId(u) === jobId ? persisted.videoUrl : u
        )
        if (!urls.includes(persisted.videoUrl)) urls.unshift(persisted.videoUrl)
        await updateAdStudioGeneration(gen.user_id, gen.id, {
          video_urls: urls,
          thumbnail_url: persisted.posterUrl || persisted.videoUrl,
        })
        return NextResponse.redirect(persisted.videoUrl, 302)
      }
    } catch (persistErr) {
      console.warn('Showcase persist failed:', persistErr)
    }

    return NextResponse.json(
      { error: 'Video unavailable' },
      { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } }
    )
  } catch (error) {
    console.error('Showcase content proxy error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
