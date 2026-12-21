'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/services/api.js'
import { DEFAULT_PATH, getDefaultPath } from '@/lib/routes.js'
import { saveTabSessionToken } from '@/lib/tab-session.js'

export function MagicLoginView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = (searchParams?.get('token') || '').trim()

  const [mounted, setMounted] = useState(false)
  const [status, setStatus] = useState('loading') // 'loading' | 'done' | 'error'
  const [error, setError] = useState(null)
  const [connectionFailed, setConnectionFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [redirectIn, setRedirectIn] = useState(2)
  const [destination, setDestination] = useState(DEFAULT_PATH)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!token) {
      setError('El enlace no es válido o está incompleto. Pide uno nuevo desde el inicio de sesión.')
      setStatus('error')
      return
    }

    let cancelled = false

    async function consume() {
      setStatus('loading')
      setError(null)
      setConnectionFailed(false)
      try {
        const res = await api.auth.magicConsume({ token })
        if (cancelled) return
        if (res?.token && res?.user) {
          saveTabSessionToken(res.token)
          setDestination(getDefaultPath(res.user.role))
          setStatus('done')
          return
        }
        setError('El servidor no respondió como esperábamos. Intenta otra vez.')
        setStatus('error')
      } catch (err) {
        if (cancelled) return
        setError(err?.message || 'El enlace no es válido o ya fue utilizado.')
        setConnectionFailed(Boolean(err?.connectionStatus))
        setStatus('error')
      }
    }

    consume()
    return () => {
      cancelled = true
    }
  }, [token, attempt])

  useEffect(() => {
    if (status !== 'done') return
    if (redirectIn <= 0) {
      router.replace(destination)
      return
    }
    const timer = setTimeout(() => setRedirectIn((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [status, redirectIn, router, destination])

  if (!mounted) return null

  return (
    <div className="kinetic-auth-container" style={{ justifyContent: 'center' }}>
      <div
        className="stark-grid"
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div
        className="kinetic-auth-card"
        style={{
          maxWidth: '460px',
          minHeight: 'auto',
          flexDirection: 'column',
          padding: '2.25rem 2rem',
          boxSizing: 'border-box',
        }}
      >
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.5rem' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '8px',
              background: 'var(--text-primary)',
              color: 'var(--bg-base)',
              fontFamily: 'var(--font-sans)',
              fontWeight: 700,
              fontSize: '1.15rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            K
          </div>
          <span
            style={{
              fontFamily: 'var(--font-sans)',
              fontWeight: 600,
              fontSize: '1rem',
              color: 'var(--text-primary)',
            }}
          >
            Kinetic EduControl
          </span>
        </div>

        {status === 'loading' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', textAlign: 'center', padding: '0.5rem 0' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                border: '3px solid var(--bg-surface-3)',
                borderTopColor: 'var(--text-primary)',
                borderRadius: '50%',
                animation: 'spinner 0.8s linear infinite',
              }}
            />
            <div>
              <p
                style={{
                  margin: 0,
                  color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  marginBottom: '0.35rem',
                }}
              >
                Un momento…
              </p>
              <h1
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-sans)',
                  fontWeight: 500,
                  fontSize: '1.35rem',
                  color: 'var(--text-primary)',
                }}
              >
                Verificando tu enlace seguro…
              </h1>
            </div>
          </div>
        )}

        {status === 'done' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', textAlign: 'center', padding: '0.5rem 0' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'var(--accent-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'success-pop 0.5s cubic-bezier(0.22,1,0.36,1) both',
              }}
            >
              <svg width="28" height="28" fill="none" stroke="var(--accent)" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  fontSize: '1.3rem',
                  marginBottom: '0.4rem',
                }}
              >
                ¡Bienvenido!
              </p>
              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  margin: 0,
                }}
              >
                Entrando a tu panel en {redirectIn}s…
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.replace(destination)}
              className="btn-kinetic-emerald"
              style={{ width: '100%', padding: '0.85rem', boxSizing: 'border-box' }}
            >
              Entrar al panel
            </button>
          </div>
        )}

        {status === 'error' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div
              role="alert"
              style={{
                padding: '0.75rem 0.95rem',
                borderRadius: '8px',
                background: 'var(--danger-muted)',
                color: 'var(--danger)',
                fontSize: '0.92rem',
                lineHeight: 1.55,
              }}
            >
              {error}
            </div>
            {connectionFailed && (
              <button type="button" className="btn-kinetic-secondary" onClick={() => setAttempt((value) => value + 1)}>
                Reintentar acceso
              </button>
            )}
            <Link
              href="/"
              className="btn-kinetic-emerald"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0.85rem 1.5rem',
                fontSize: '0.8rem',
                width: '100%',
                textDecoration: 'none',
                boxSizing: 'border-box',
                textAlign: 'center',
              }}
            >
              Volver a iniciar sesión
            </Link>
          </div>
        )}

        <p
          style={{
            marginTop: '1.75rem',
            textAlign: 'center',
            fontSize: '0.72rem',
            color: 'var(--text-tertiary)',
          }}
        >
          Kinetic EduControl · Periodo 2026-II
        </p>
      </div>
    </div>
  )
}

export default MagicLoginView
