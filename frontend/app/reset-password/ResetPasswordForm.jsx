'use client'

import Link from 'next/link'

const inputStyle = {
  width: '100%',
  padding: '0.75rem 1rem',
  borderRadius: '1rem',
  background: 'rgba(255, 255, 255, 0.04)',
  WebkitBackdropFilter: 'blur(4px)',
  backdropFilter: 'blur(4px)',
  border: 'none',
  boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.1)',
  color: 'var(--text-primary)',
  fontSize: '0.95rem',
  fontFamily: 'var(--font-sans)',
  outline: 'none',
  minHeight: '48px',
  transition: 'background 0.2s, box-shadow 0.2s',
  boxSizing: 'border-box',
}

const labelStyle = {
  fontSize: '0.85rem',
  fontWeight: 600,
  color: 'var(--text-secondary)',
  display: 'block',
  marginBottom: '0.4rem',
}

export function ResetPasswordForm(props) {
  const {
    handleSubmit, password, setPassword, confirm, setConfirm, showPwd, setShowPwd, submitting, token,
  } = props
  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', width: '100%' }}>
      <div>
        <div className="kinetic-label-row">
          <label htmlFor="reset-new-password" style={{ ...labelStyle, marginBottom: 0 }}>Nueva contraseña</label>
          <button
            type="button"
            onClick={() => setShowPwd(!showPwd)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--accent)',
              fontSize: '0.85rem',
              cursor: 'pointer',
              fontWeight: 600,
              minHeight: '44px',
              padding: '0 0.5rem',
            }}
          >
            {showPwd ? 'Ocultar' : 'Ver'}
          </button>
        </div>
        <input
          className="login-input"
          id="reset-new-password"
          type={showPwd ? 'text' : 'password'}
          required
          minLength={6}
          placeholder=""
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
          autoComplete="new-password"
        />
      </div>

      <div>
        <label htmlFor="reset-confirm-password" style={labelStyle}>Repite la contraseña</label>
        <input
          id="reset-confirm-password"
          className="login-input"
          type={showPwd ? 'text' : 'password'}
          required
          minLength={6}
          placeholder=""
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          style={inputStyle}
          autoComplete="new-password"
        />
      </div>

      <button
        type="submit"
        disabled={submitting || !token}
        className="btn-kinetic-emerald"
        style={{ padding: '0.85rem', fontSize: '0.85rem', width: '100%', boxSizing: 'border-box', marginTop: '0.15rem' }}
      >
        {submitting ? (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <span
              style={{
                 width: '14px',
                 height: '14px',
                 border: '2px solid rgba(250, 249, 245, 0.4)',
                 borderTopColor: 'transparent',
                borderRadius: '50%',
                display: 'inline-block',
                animation: 'spinner 0.7s linear infinite',
              }}
            />
            Guardando…
          </span>
        ) : (
          'Guardar contraseña'
        )}
      </button>

      <Link
        href="/"
          style={{
            textAlign: 'center',
            fontSize: '0.9rem',
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            padding: '0.35rem 0',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
      >
        ← Volver al inicio de sesión
      </Link>
    </form>
  )
}
