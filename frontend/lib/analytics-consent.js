import { SECTIONS } from './routes.js'

export const ANALYTICS_COOKIE = 'kinetic_analytics'
export const CONSENT_CHANGE_EVENT = 'kinetic:analytics-consent-change'
const SIX_MONTHS = 180 * 24 * 60 * 60

const pages = new Map(SECTIONS.map(({ slug, label }) => ['/' + slug, label]))

export function parseAnalyticsConsent(value) {
  if (value === 'rejected') return { status: 'rejected' }
  const match = /^accepted\.(\d{1,10}\.\d{1,10})$/.exec(value ?? '')
  return match ? { status: 'accepted', clientId: match[1] } : { status: 'pending' }
}

export function readAnalyticsConsent() {
  const cookie = document.cookie.split(';').map((part) => part.trimStart())
    .find((part) => part.startsWith(ANALYTICS_COOKIE + '='))
  return parseAnalyticsConsent(cookie?.slice(ANALYTICS_COOKIE.length + 1))
}

export function saveAnalyticsConsent(status) {
  const current = readAnalyticsConsent()
  let value = 'rejected'
  if (status === 'accepted') {
    const clientId = current.clientId || crypto.getRandomValues(new Uint32Array(2)).join('.')
    value = 'accepted.' + clientId
  }
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${ANALYTICS_COOKIE}=${value}; Path=/; Max-Age=${SIX_MONTHS}; SameSite=Lax${secure}`
  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT))
  return readAnalyticsConsent().status === status
}

export function getAnalyticsPage(pathname) {
  const title = pages.get(pathname)
  return title ? { pathname, title } : null
}
