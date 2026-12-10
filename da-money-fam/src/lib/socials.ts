export type SocialLink = {
  name: string
  href: string
}

export const SOCIALS = {
  instagram: 'https://www.instagram.com/damoneyfam',
  tiktok: 'https://www.tiktok.com/@damoneyfam',
  youtube: 'https://www.youtube.com/@damoneyfam',
  // TODO(owner): replace with correct URL — current ID is 11 chars (likely a YouTube id, not Spotify)
  spotify: 'https://open.spotify.com/artist/3OHv8ZYsVb8',
  // TODO(owner): replace with correct URL — needs a numeric Apple Music artist id
  appleMusic: 'https://music.apple.com/artist/damoneyfam',
  // TODO(owner): replace with correct URL
  soundcloud: 'https://m.soundcloud.com/yvng-lotto/emastered_lotto-devil-inside',
  x: 'https://x.com/damoneyfam',
} as const

export const SOCIAL_SAME_AS: string[] = [
  SOCIALS.instagram,
  SOCIALS.tiktok,
  SOCIALS.youtube,
  SOCIALS.spotify,
  SOCIALS.appleMusic,
  SOCIALS.soundcloud,
  SOCIALS.x,
]
