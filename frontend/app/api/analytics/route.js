import { ANALYTICS_COOKIE, getAnalyticsPage, parseAnalyticsConsent } from '../../../lib/analytics-consent.js'

export async function POST(request) {
  if (request.headers.get('x-kinetic-request') !== '1') return new Response(null, { status: 403 })
  const consent = parseAnalyticsConsent(request.cookies.get(ANALYTICS_COOKIE)?.value)
  const measurementId = process.env.GOOGLE_ANALYTICS_MEASUREMENT_ID
  const apiSecret = process.env.GOOGLE_ANALYTICS_API_SECRET
  if (consent.status !== 'accepted' || !measurementId || !apiSecret) return new Response(null, { status: 204 })

  const body = await request.json().catch(() => null)
  const page = getAnalyticsPage(body?.pathname)
  if (!page) return new Response(null, { status: 400 })

  const collector = new URL('https://www.google-analytics.com/mp/collect')
  collector.search = new URLSearchParams({ measurement_id: measurementId, api_secret: apiSecret })
  const origin = process.env.RENDER_EXTERNAL_URL || request.nextUrl.origin
  const result = await fetch(collector, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: consent.clientId,
      consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
      events: [{
        name: 'page_view',
        params: { page_title: page.title, page_location: new URL(page.pathname, origin).href },
      }],
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(4000),
  }).catch(() => null)
  return new Response(null, { status: result?.ok ? 204 : 503 })
}
