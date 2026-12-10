/** @type {import('next').NextConfig} */
const { shopLink } = require('./src/lib/links.mjs')

const supabaseHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host
      : ''
  } catch {
    return ''
  }
})()

// Report-only until a week of clean reports, then switch to Content-Security-Policy.
const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' https://api.stripe.com https://checkout.stripe.com https://*.supabase.co https://va.vercel-scripts.com https://vitals.vercel-insights.com ${supabaseHost ? `https://${supabaseHost}` : ''}`.trim(),
  "frame-src 'self' https://js.stripe.com https://checkout.stripe.com https://www.youtube.com https://open.spotify.com https://player.kick.com",
  "frame-ancestors 'none'",
].join('; ')

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['framer-motion'],
    serverComponentsExternalPackages: [
      'ffmpeg-static',
      'fluent-ffmpeg',
      '@resvg/resvg-js',
      'kokoro-js',
      '@huggingface/transformers',
      'onnxruntime-node',
      'sharp',
    ],
  },
  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      'onnxruntime-node$': false,
      sharp$: false,
    }
    if (!isServer) {
      config.resolve.fallback = {
        ...(config.resolve.fallback || {}),
        fs: false,
        path: false,
        crypto: false,
      }
    }
    return config
  },
  images: {
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      { protocol: 'https', hostname: 'images.kick.com' },
      { protocol: 'https', hostname: 'files.kick.com' },
      { protocol: 'https', hostname: 'ismptoxqzpmgssursgzl.supabase.co' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
    unoptimized: false,
  },
  async headers() {
    return [
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/videos/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/store/covers/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
        ],
      },
      {
        source: '/((?!_next/static|_next/image|favicon.ico|api/|account|admin|library).*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=60, stale-while-revalidate=300',
          },
          {
            key: 'Permissions-Policy',
            value: 'microphone=(self)',
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy-Report-Only', value: cspReportOnly },
        ],
      },
      {
        source: '/account/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, no-store, max-age=0, must-revalidate',
          },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, no-store, max-age=0, must-revalidate',
          },
        ],
      },
      {
        source: '/library',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, no-store, max-age=0, must-revalidate',
          },
        ],
      },
    ]
  },
  async redirects() {
    return [
      { source: '/membership', destination: '/fan-club', permanent: true },
      { source: '/shop', destination: shopLink('shop_redirect'), permanent: true },
      { source: '/store', destination: shopLink('store_redirect'), permanent: true },
      { source: '/merch', destination: shopLink('merch_redirect'), permanent: true },
      { source: '/products', destination: shopLink('products_redirect'), permanent: true },
      { source: '/collections/all', destination: shopLink('products_redirect'), permanent: true },
      {
        source: '/blog/sustainable-fashion-in-hip-hop',
        destination: '/blog/the-rise-of-sustainable-fashion-in-hip-hop',
        permanent: true,
      },
    ]
  },
}

module.exports = nextConfig
