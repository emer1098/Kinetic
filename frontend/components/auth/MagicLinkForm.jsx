'use client'

export function MagicLinkForm({ auth }) {
  const {
    handleMagicRequest, magicEmail, magicLoading, magicSent, mode, setMagicEmail, setMode,
  } = auth

  return (
    <>
      {/* ────────────────── VISTA: ENLACE MÁGICO ────────────────── */}
      {mode === 'magic' && !magicSent && (
        <form onSubmit={handleMagicRequest} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Escribe tu correo. Te enviamos un enlace de un solo uso.
          </p>

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              Correo institucional
            </label>
            <input
              className="aura-input"
              type="email"
              placeholder=""
              value={magicEmail}
              onChange={(e) => setMagicEmail(e.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={magicLoading} className="aura-btn-primary">
            {magicLoading ? 'Enviando…' : 'Enviar enlace de acceso'}
          </button>

          <div style={{ textAlign: 'center', marginTop: '0.2rem' }}>
            <button
              type="button"
              onClick={() => setMode('login')}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.8125rem', cursor: 'pointer' }}
            >
              ← Volver a iniciar sesión
            </button>
          </div>
        </form>
      )}

      {mode === 'magic' && magicSent && (
        <div style={{ textAlign: 'center', padding: '1.25rem 0' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--accent-muted)', color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
            ✓
          </div>
          <p style={{ margin: '0 0 0.5rem', fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 600 }}>
            Enlace enviado
          </p>
          <p style={{ margin: '0 0 1.25rem', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Hemos enviado un enlace a <strong style={{ color: 'var(--text-primary)' }}>{magicEmail}</strong>.
          </p>
          <button type="button" onClick={() => setMode('login')} className="aura-btn-outline">
            Volver a iniciar sesión
          </button>
        </div>
      )}
    </>
  )
}
