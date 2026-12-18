'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/services/api.js'

import { ResetPasswordForm } from './ResetPasswordForm.jsx'

export function ResetPasswordView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = (searchParams?.get('token') || '').trim()

  const [mounted, setMounted] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)
  const [redirectIn, setRedirectIn] = useState(4)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!done) return
    if (redirectIn <= 0) {
      router.replace('/')
      return
    }
    const timer = setTimeout(() => setRedirectIn((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [done, redirectIn, router])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!token) {
      setError('El enlace de recuperación no es válido. Pide uno nuevo desde el inicio de sesión.')
      return
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await api.auth.resetPassword({ token, password })
      setDone(true)
    } catch (err) {
      setError(
        err?.message ||
        'No se pudo restablecer la contraseña. Pide un enlace nuevo.'
      )
    } finally {
      setSubmitting(false)
    }
  }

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

      {/* Card */}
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

        {done ? (
          /* ── Success state ── */
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1.25rem',
              textAlign: 'center',
              padding: '0.5rem 0',
            }}
          >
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
                ¡Contraseña restablecida!
              </p>
              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  margin: 0,
                }}
              >
                Tu contraseña fue actualizada.
                <br />
                Volverás al inicio en {redirectIn}s…
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.replace('/')}
              className="btn-kinetic-emerald"
              style={{ width: '100%', padding: '0.85rem', boxSizing: 'border-box' }}
            >
              Ir al inicio de sesión
            </button>
          </div>
        ) : (
          /* ── Reset form ── */
          <>
            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-sans)',
                fontWeight: 500,
                fontSize: '1.5rem',
                color: 'var(--text-primary)',
                letterSpacing: '-0.01em',
              }}
            >
              Restablecer contraseña
            </h1>
            <p
              style={{
                margin: '0.4rem 0 1.5rem',
                fontSize: '0.9rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              Define una nueva contraseña para tu cuenta.
            </p>

            {!token && (
              <div
                role="alert"
                style={{
                  padding: '0.75rem 0.95rem',
                  borderRadius: '1rem',
                  background: 'var(--danger-muted)',
                  color: 'var(--danger)',
                  fontSize: '0.9rem',
                  marginBottom: '1.25rem',
                  lineHeight: 1.55,
                }}
              >
                Enlace inválido o incompleto. Pide uno nuevo desde el inicio de sesión.
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  padding: '0.75rem 0.95rem',
                  borderRadius: '1rem',
                  background: 'var(--danger-muted)',
                  color: 'var(--danger)',
                  fontSize: '0.9rem',
                  marginBottom: '1.25rem',
                  animation: 'spring-shake 380ms var(--ease-out-soft) both',
                  lineHeight: 1.55,
                }}
              >
                {error}
              </div>
            )}

            <ResetPasswordForm handleSubmit={handleSubmit} password={password} setPassword={setPassword}
              confirm={confirm} setConfirm={setConfirm} showPwd={showPwd} setShowPwd={setShowPwd}
              submitting={submitting} token={token} />
          </>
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

export default ResetPasswordView
