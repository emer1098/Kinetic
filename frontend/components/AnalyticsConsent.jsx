'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CONSENT_CHANGE_EVENT, getAnalyticsPage, readAnalyticsConsent, saveAnalyticsConsent } from '@/lib/analytics-consent.js'

function subscribe(callback) {
  window.addEventListener(CONSENT_CHANGE_EVENT, callback)
  window.addEventListener('focus', callback)
  window.addEventListener('pageshow', callback)
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, callback)
    window.removeEventListener('focus', callback)
    window.removeEventListener('pageshow', callback)
  }
}

const getConsentStatus = () => readAnalyticsConsent().status
const getServerConsent = () => null

function ConsentActions({ status, showStatus = false }) {
  const [failed, setFailed] = useState(false)

  function choose(value) {
    setFailed(!saveAnalyticsConsent(value))
  }

  return (
    <>
      {showStatus && (
        <p role="status">Medición de visitas {status === 'accepted' ? 'permitida' : status === 'rejected' ? 'rechazada' : 'sin autorizar'}.</p>
      )}
      <div className="cookie-actions">
        <button type="button" aria-pressed={showStatus ? status === 'rejected' : undefined}
          onClick={() => choose('rejected')}>Rechazar</button>
        <button type="button" aria-pressed={showStatus ? status === 'accepted' : undefined}
          onClick={() => choose('accepted')}>Aceptar</button>
      </div>
      {failed && <p className="cookie-error" role="alert">El navegador no guardó tu preferencia. Puedes seguir usando Kinetic.</p>}
    </>
  )
}

export function CookiePreferences() {
  const status = useSyncExternalStore(subscribe, getConsentStatus, getServerConsent)
  return <ConsentActions status={status} showStatus />
}

export function AnalyticsConsent({ enabled, initialStatus }) {
  const pathname = usePathname()
  const status = useSyncExternalStore(subscribe, getConsentStatus, () => initialStatus)
  const lastPage = useRef(null)

  useEffect(() => {
    if (!enabled || status !== 'accepted') {
      lastPage.current = null
      return
    }
    const page = getAnalyticsPage(pathname)
    if (!page) {
      lastPage.current = null
      return
    }
    if (lastPage.current === pathname || getConsentStatus() !== 'accepted') return
    lastPage.current = pathname
    void fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Kinetic-Request': '1' },
      referrerPolicy: 'no-referrer',
      body: JSON.stringify({ pathname: page.pathname }),
    }).catch(() => {})
  }, [enabled, pathname, status])

  if (status !== 'pending' || pathname === '/privacidad') return null

  return (
    <aside className="cookie-banner" aria-label="Cookies de analítica">
      <p>
        ¿Nos permites medir las visitas con Google Analytics? Solo contamos las secciones que visitas.
        {' '}<Link href="/privacidad">Lee la política de privacidad</Link>.
      </p>
      <ConsentActions />
    </aside>
  )
}
