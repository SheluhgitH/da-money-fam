'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useIdleReady } from '@/hooks/useMotionPolicy'

type BackgroundVideoProps = {
  src: string
  mobileSrc?: string
  className?: string
  poster?: string
}

/** Muted background video that loads only when visible and idle (or on tap). */
const BackgroundVideo = forwardRef<HTMLVideoElement, BackgroundVideoProps>(
  function BackgroundVideo({ src, mobileSrc, className = '', poster }, ref) {
    const containerRef = useRef<HTMLDivElement>(null)
    const videoRef = useRef<HTMLVideoElement>(null)
    const idleReady = useIdleReady({ timeoutMs: 2500 })
    const [inView, setInView] = useState(false)
    const [userRequested, setUserRequested] = useState(false)
    const [shouldLoad, setShouldLoad] = useState(false)

    useImperativeHandle(ref, () => videoRef.current as HTMLVideoElement)

    useEffect(() => {
      const container = containerRef.current
      if (!container) return
      const observer = new IntersectionObserver(
        ([entry]) => setInView(entry.isIntersecting),
        { threshold: 0.2 }
      )
      observer.observe(container)
      return () => observer.disconnect()
    }, [])

    useEffect(() => {
      if (inView && (idleReady || userRequested)) setShouldLoad(true)
    }, [inView, idleReady, userRequested])

    useEffect(() => {
      const video = videoRef.current
      if (!video || !shouldLoad) return

      video.muted = true
      video.defaultMuted = true
      video.setAttribute('playsinline', '')
      video.setAttribute('webkit-playsinline', 'true')

      const tryPlay = () => {
        const playPromise = video.play()
        if (playPromise) playPromise.catch(() => {})
      }

      tryPlay()

      const unlockOnGesture = () => {
        setUserRequested(true)
        tryPlay()
      }
      document.addEventListener('touchstart', unlockOnGesture, { once: true, passive: true })
      document.addEventListener('click', unlockOnGesture, { once: true })

      return () => {
        document.removeEventListener('touchstart', unlockOnGesture)
        document.removeEventListener('click', unlockOnGesture)
        video.pause()
      }
    }, [shouldLoad, src, mobileSrc])

    useEffect(() => {
      const video = videoRef.current
      if (!video || !shouldLoad) return
      if (inView) {
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    }, [inView, shouldLoad])

    return (
      <div ref={containerRef} className={`absolute inset-0 overflow-hidden ${className}`}>
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          poster={poster}
          disablePictureInPicture
          disableRemotePlayback
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        >
          {shouldLoad && mobileSrc ? (
            <source src={mobileSrc} type="video/mp4" media="(max-width: 768px)" />
          ) : null}
          {shouldLoad ? <source src={src} type="video/mp4" /> : null}
        </video>
      </div>
    )
  }
)

export default BackgroundVideo
