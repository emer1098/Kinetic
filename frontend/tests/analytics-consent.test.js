import assert from 'node:assert/strict'
import test from 'node:test'
import { POST } from '../app/api/analytics/route.js'
import { ANALYTICS_COOKIE, parseAnalyticsConsent } from '../lib/analytics-consent.js'

test('la analítica exige consentimiento y envía únicamente la sección permitida', async (t) => {
  const env = {
    GOOGLE_ANALYTICS_MEASUREMENT_ID: 'G-TEST',
    GOOGLE_ANALYTICS_API_SECRET: 'solo-prueba',
    RENDER_EXTERNAL_URL: 'https://kinetic.example.test',
  }
  const originals = Object.entries(env).map(([key]) => [key, process.env[key]])
  t.after(() => {
    for (const [key, value] of originals) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
  Object.assign(process.env, env)

  const send = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }))
  const request = (cookie, pathname, sameOrigin = true) => ({
    headers: new Headers(sameOrigin ? { 'X-Kinetic-Request': '1' } : {}),
    cookies: { get: (name) => name === ANALYTICS_COOKIE && cookie ? { value: cookie } : undefined },
    json: async () => ({ pathname, email: 'estudiante@example.test', score: 20 }),
    nextUrl: new URL('https://kinetic.example.test/api/analytics'),
  })

  assert.equal(parseAnalyticsConsent('accepted').status, 'pending')
  assert.equal((await POST(request(undefined, '/panel'))).status, 204)
  assert.equal((await POST(request('rejected', '/panel'))).status, 204)
  assert.equal((await POST(request('accepted.123.456', '/panel', false))).status, 403)
  assert.equal((await POST(request('accepted.123.456', '/reset-password'))).status, 400)
  assert.equal((await POST(request('accepted.123.456', '/panel?curso=66'))).status, 400)
  assert.equal(send.mock.callCount(), 0)

  assert.equal((await POST(request('accepted.123.456', '/panel'))).status, 204)
  const [collector, options] = send.mock.calls[0].arguments
  assert.equal(collector.origin, 'https://www.google-analytics.com')
  assert.deepEqual(JSON.parse(options.body), {
    client_id: '123.456',
    consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
    events: [{
      name: 'page_view',
      params: { page_title: 'Panel', page_location: 'https://kinetic.example.test/panel' },
    }],
  })

  delete process.env.GOOGLE_ANALYTICS_API_SECRET
  assert.equal((await POST(request('accepted.123.456', '/panel'))).status, 204)
  assert.equal(send.mock.callCount(), 1)
})
