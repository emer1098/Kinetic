'use client'

import { GoogleOAuthProvider } from '@react-oauth/google'
import { ThemeToggle } from '@/components/ThemeToggle.jsx'
import { LoginForm } from './LoginForm.jsx'
import { RecoveryForm } from './RecoveryForm.jsx'
import { RegisterForm } from './RegisterForm.jsx'
import { MagicLinkForm } from './MagicLinkForm.jsx'
import { useKineticAuth } from './use-kinetic-auth.js'

const AUTH_FORMS = { login: LoginForm, forgot: RecoveryForm, register: RegisterForm, magic: MagicLinkForm }

export function KineticLogin({ onLoginSuccess }) {
  const auth = useKineticAuth(onLoginSuccess)
  const { mounted, mode, errorMsg, successMsg, googleClientId } = auth
  const Form = AUTH_FORMS[mode]
  if (!mounted) return null

  /* ──────────────────────────────────────────────────────────────────────────
     Renderizado
     ────────────────────────────────────────────────────────────────────────── */

  const pageTitle =
    mode === 'login'
      ? 'Iniciar sesión'
      : mode === 'register'
        ? 'Crear cuenta'
        : mode === 'forgot'
          ? 'Recuperar contraseña'
          : 'Acceso directo'

  const authCard = (
    <div
      className="kinetic-auth-stage"
      style={{
        minHeight: '100dvh',
        width: '100%',
        boxSizing: 'border-box',
        color: 'var(--text-primary)',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: 'var(--font-sans)',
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

      <div className="kinetic-auth-panel-wrap">
      {/* Panel del formulario */}
      <main
        className="aura-card kinetic-auth-panel"
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '420px',
          borderRadius: 'var(--radius-xl)',
          background: 'var(--bg-surface-2)',
          padding: '1.15rem 1.1rem',
          boxSizing: 'border-box',
          overflow: 'hidden',
          WebkitBackdropFilter: 'blur(28px)',
          backdropFilter: 'blur(28px)',
        }}
      >
        {/* Marca + título */}
        <header style={{ marginBottom: '0.75rem', textAlign: 'left' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                aria-hidden="true"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  background: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-sans)',
                  fontWeight: 700,
                  fontSize: '1rem',
                  color: 'var(--bg-base)',
                }}
              >
                U
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.1 }}>
                  EduControl
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  Portal académico
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ThemeToggle />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0.3rem 0.65rem',
                  borderRadius: '999px',
                  background: 'var(--bg-surface-3)',
                  fontSize: '0.75rem',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                }}
              >
                2026-II
              </div>
            </div>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.35rem, 3vw, 1.6rem)',
              fontWeight: 500,
              fontFamily: 'var(--font-sans)',
              color: 'var(--text-primary)',
              margin: '0',
              letterSpacing: '-0.01em',
            }}
          >
            {pageTitle}
          </h1>
        </header>

        {/* Banner de error */}
        {errorMsg && (
          <div
            role="alert"
            className="aura-shake"
            style={{
              padding: '0.7rem 0.95rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--danger-muted)',
              color: 'var(--danger)',
              fontSize: '0.9rem',
              lineHeight: 1.45,
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
            }}
          >
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Banner de éxito */}
        {successMsg && (
          <div
            role="status"
            style={{
              padding: '0.7rem 0.95rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-muted)',
              color: 'var(--accent)',
              fontSize: '0.9rem',
              lineHeight: 1.45,
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
            }}
          >
            <span aria-hidden="true">✓</span>
            <span>{successMsg}</span>
          </div>
        )}

        <Form auth={auth} />
      </main>

      {/* Pie institucional */}
      <footer
        style={{
          marginTop: '0.9rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          fontSize: '0.78rem',
          color: 'var(--text-tertiary)',
          width: '100%',
          zIndex: 10,
        }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <span>© 2026 UNAMBA · EduControl</span>
      </footer>
      </div>
    </div>
  )

  return googleClientId ? (
    <GoogleOAuthProvider clientId={googleClientId}>{authCard}</GoogleOAuthProvider>
  ) : (
    authCard
  )
}

export default KineticLogin
