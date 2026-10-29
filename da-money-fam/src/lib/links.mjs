/** @typedef {string} ShopCampaign */

export const SHOP_URL = 'https://dmfworld.myshopify.com'

/**
 * Shopify storefront URL with damoneyfam referral UTMs.
 * @param {string} campaign snake_case campaign name
 */
export function shopLink(campaign) {
  const safe = String(campaign || 'site').replace(/[^a-z0-9_]/gi, '_')
  const url = new URL(SHOP_URL)
  url.searchParams.set('utm_source', 'damoneyfam')
  url.searchParams.set('utm_medium', 'referral')
  url.searchParams.set('utm_campaign', safe)
  return url.toString()
}
