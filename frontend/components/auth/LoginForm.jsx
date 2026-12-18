'use client'

import { GoogleLogin } from '@react-oauth/google'

export function LoginForm({ auth }) {
  const {
    email, googleClientId, handleGoogleSuccess, handleLogin, loading, mode, password, setEmail,
    setErrorMsg, setMode, setPassword, setShowLoginPwd, showLoginPwd,
  } = auth

  return (
    <>
      {/* ────────────────── VISTA: LOGIN ────────────────── */}
      {mode === 'login' && (
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div>
            <label htmlFor="login-email" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              Correo institucional
            </label>
            <input
              id="login-email"
              className="aura-input"
              type="email"
              placeholder=""
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label htmlFor="login-password" style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Contraseña
              </label>
              <button
                type="button"
                onClick={() => setShowLoginPwd(!showLoginPwd)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  fontWeight: 500,
                  padding: 0,
                }}
              >
                {showLoginPwd ? 'Ocultar' : 'Ver'}
              </button>
            </div>
            <input
              className="aura-input"
              id="login-password"
              type={showLoginPwd ? 'text' : 'password'}
              placeholder=""
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <div style={{ textAlign: 'right', marginTop: '0.45rem' }}>
              <button
                type="button"
                onClick={() => setMode('forgot')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  fontSize: '0.8125rem',
                  cursor: 'pointer',
                  padding: 0,
                  transition: 'color 150ms ease',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent)' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-secondary)' }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="aura-btn-primary" style={{ marginTop: '0.2rem' }}>
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ width: '16px', height: '16px', border: '2px solid rgba(250, 249, 245, 0.4)', borderTopColor: 'var(--bg-base)', borderRadius: '50%', animation: 'spinner 0.65s linear infinite' }} />
                Ingresando…
              </span>
            ) : (
              'Ingresar'
            )}
          </button>

          {/* Separador */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '0.2rem 0' }}>
            <span style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
            <span style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>o</span>
            <span style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
          </div>

          <button type="button" onClick={() => setMode('magic')} className="aura-btn-outline">
            Entrar con enlace
          </button>

          {googleClientId && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.1rem' }}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setErrorMsg('Acceso con Google cancelado.')}
                theme="outline"
                size="medium"
                shape="pill"
                text="continue_with"
                locale="es"
                width="100%"
              />
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '0.4rem' }}>
            <button
              type="button"
              onClick={() => setMode('register')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent)',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              Crear cuenta
            </button>
          </div>
        </form>
      )}
    </>
  )
}
