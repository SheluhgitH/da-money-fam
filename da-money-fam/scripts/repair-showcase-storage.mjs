/**
 * One-time showcase repair. DO NOT RUN against production until reviewed.
 *
 * Usage (local, with existing Supabase env already in .env.local):
 *   node scripts/repair-showcase-storage.mjs
 *
 * Finds featured generations whose video URL is not a durable storage URL.
 * If the provider URL still resolves, re-persist via the app's storage helper
 * by calling this script's notes — this file only lists candidates and prints
 * SQL-shaped ids. It does not call OpenRouter or write the database.
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(url, key)
const { data, error } = await supabase
  .from('ad_studio_generations')
  .select('id,user_id,video_urls,featured,status')
  .eq('featured', true)
  .eq('status', 'completed')

if (error) {
  console.error(error.message)
  process.exit(1)
}

const missing = (data || []).filter((row) => {
  const urls = Array.isArray(row.video_urls) ? row.video_urls : []
  return !urls.some((u) => typeof u === 'string' && u.includes('/storage/v1/object/'))
})

console.log(`Candidates missing durable storage: ${missing.length}`)
for (const row of missing) {
  console.log(row.id)
}
console.log('Unpublish manually or re-run generation persist in the app. This script does not write.')
