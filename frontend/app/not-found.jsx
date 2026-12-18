'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DEFAULT_PATH } from '@/lib/routes.js'

export default function NotFound() {
  const router = useRouter()

  return (
    <div
      style={{
        minHeight: '100vh',
        minHeight: '100dvh',
        background: 'var(--bg-base)',
        color: 'var(--text-primary)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        fontFamily: 'var(--font-sans)',
        position: 'relative',
        overflow: 'hidden',
        textAlign: 'center',
      }}
    >
      <div
        className="stark-grid"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: '520px',
          width: '100%',
          padding: '2.5rem 2rem',
          borderRadius: 'var(--radius-xl)',
          background: 'var(--bg-surface-2)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.1rem',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            aria-hidden="true"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'var(--text-primary)',
              color: 'var(--bg-base)',
              fontFamily: 'var(--font-sans)',
              fontWeight: 700,
              fontSize: '1.15rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            K
          </div>
          <div style={{ textAlign: 'left' }}>
            <div
              style={{
                fontFamily: 'var(--font-sans)',
                fontWeight: 600,
                fontSize: '0.98rem',
                letterSpacing: '0.01em',
                color: 'var(--text-primary)',
              }}
            >
              Kinetic EduControl
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              Portal académico UNAMBA
            </div>
          </div>
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-sans)',
            fontWeight: 500,
            fontSize: 'clamp(3.5rem, 10vw, 4.5rem)',
            lineHeight: 1,
            color: 'var(--text-primary)',
            margin: '0.25rem 0 0',
          }}
        >
          404
        </h1>

        <p
          style={{
            fontSize: '1.05rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.45,
            maxWidth: '400px',
            margin: 0,
          }}
        >
          Esta página no existe o fue movida. Te llevamos de vuelta.
        </p>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.25rem' }}>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                router.back()
              } else {
                router.push(DEFAULT_PATH)
              }
            }}
            className="btn-kinetic-primary"
            style={{
              width: '100%',
              padding: '0.8rem 1.5rem',
              boxSizing: 'border-box',
            }}
          >
            Volver atrás
          </button>

          <Link
            href={DEFAULT_PATH}
            className="btn-kinetic-secondary"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.7rem 1.25rem',
              width: '100%',
              textDecoration: 'none',
              boxSizing: 'border-box',
            }}
          >
            Ir al panel principal
          </Link>
        </div>
      </div>

      <p
        style={{
          marginTop: '1.75rem',
          fontSize: '0.72rem',
          color: 'var(--text-tertiary)',
          letterSpacing: '0.02em',
        }}
      >
        Kinetic EduControl © 2026 · UNAMBA
      </p>
    </div>
  )
}
