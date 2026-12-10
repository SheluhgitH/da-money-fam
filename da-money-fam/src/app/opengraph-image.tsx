import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: '#0a0a0a',
          color: '#f5f5f5',
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 8, color: '#D4AF37' }}>DA MONEY FAM</div>
        <div style={{ fontSize: 72, marginTop: 16 }}>Luxury Hip-Hop Collective</div>
      </div>
    ),
    size
  )
}
