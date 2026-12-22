'use client'

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '@/services/api.js'
import { CONNECTION_EVENT, CONNECTION_NOTICES, healthConnectionStatus } from '@/lib/connection.js'
import { DEFAULT_ACADEMIC_PERIOD } from '@/lib/constants.js'

const ConnectionContext = createContext({ status: 'checking', period: DEFAULT_ACADEMIC_PERIOD })

export function useConnectionStatus() {
  return useContext(ConnectionContext).status
}

export function useAcademicPeriod() {
  return useContext(ConnectionContext).period
}

export function ConnectionProvider({ children, noticeContent }) {
  const [status, setStatus] = useState('checking')
  const [period, setPeriod] = useState(DEFAULT_ACADEMIC_PERIOD)
  const [checking, setChecking] = useState(false)
  const recheck = useRef(null)

  useEffect(() => {
    let active = true
    let probe = null
    let nextCheck

    function observe(disconnectedStatus) {
      probe?.abort()
      probe = null
      setChecking(false)
      setStatus(disconnectedStatus)
      clearTimeout(nextCheck)
      nextCheck = setTimeout(check, 8000)
    }

    async function check() {
      if (!active) return
      if (navigator.onLine === false) {
        observe('offline')
        return
      }

      clearTimeout(nextCheck)
      probe?.abort()
      const controller = new AbortController()
      probe = controller
      setChecking(true)
      const timeout = setTimeout(() => controller.abort('timeout'), 3500)
      try {
        const health = await api.health(controller.signal)
        if (active && probe === controller) {
          setStatus(healthConnectionStatus(health))
          if (health.academicPeriod) setPeriod(health.academicPeriod)
        }
      } catch {
        if (active && probe === controller) setStatus(navigator.onLine === false ? 'offline' : 'backend')
      } finally {
        clearTimeout(timeout)
        if (active && probe === controller) {
          probe = null
          setChecking(false)
          nextCheck = setTimeout(check, 8000)
        }
      }
    }

    function onRequestError(event) {
      observe(event.detail)
    }

    function onVisible() {
      if (document.visibilityState === 'visible') check()
    }

    recheck.current = check
    window.addEventListener('online', check)
    window.addEventListener('offline', check)
    window.addEventListener(CONNECTION_EVENT, onRequestError)
    document.addEventListener('visibilitychange', onVisible)
    check()

    return () => {
      active = false
      recheck.current = null
      probe?.abort()
      clearTimeout(nextCheck)
      window.removeEventListener('online', check)
      window.removeEventListener('offline', check)
      window.removeEventListener(CONNECTION_EVENT, onRequestError)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const notice = CONNECTION_NOTICES[status]
  const connection = useMemo(() => ({ status, period }), [status, period])
  return (
    <ConnectionContext.Provider value={connection}>
      {children}
      <div className="app-notices">
        {notice && (
          <aside className="connection-banner" aria-label="Estado de conexión">
            <div role="status">
              <strong>{notice.title}</strong>
              <p>{notice.description}</p>
            </div>
            <button type="button" className="workspace-button" disabled={checking}
              onClick={() => recheck.current?.()}>
              {checking ? 'Comprobando…' : 'Comprobar conexión'}
            </button>
          </aside>
        )}
        {noticeContent}
      </div>
    </ConnectionContext.Provider>
  )
}
