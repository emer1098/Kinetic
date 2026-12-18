'use client'

export function RecoveryForm({ auth }) {
  const {
    forgotEmail, forgotLoading, forgotSent, handleForgotSubmit, handleRecoverByIdentity, mode,
    recConfirmPwd, recEmail, recLoading, recNewPwd, recPhone, recSuccess, recoveryMethod, setForgotEmail,
    setMode, setRecConfirmPwd, setRecEmail, setRecNewPwd, setRecPhone, setRecoveryMethod, setShowRecPwd,
    showRecPwd,
  } = auth

  return (
    <>
      {/* ────────────────── VISTA: RECUPERAR CONTRASEÑA INNOVADORA ────────────────── */}
      {mode === 'forgot' && !recSuccess && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {process.env.NODE_ENV !== 'production' && <div
            style={{
              display: 'flex',
              background: 'var(--bg-surface-1)',
              borderRadius: '999px',
              padding: '3px',
            }}
            role="group"
            aria-label="Método de recuperación"
          >
            <button
              type="button"
              className={`aura-tab-btn ${recoveryMethod === 'identity' ? 'active' : ''}`}
              onClick={() => setRecoveryMethod('identity')}
            >
              Por celular
            </button>
            <button
              type="button"
              className={`aura-tab-btn ${recoveryMethod === 'email' ? 'active' : ''}`}
              onClick={() => setRecoveryMethod('email')}
            >
              Por correo
            </button>
          </div>}

          {/* Método 1: celular + correo */}
          {recoveryMethod === 'identity' && (
            <form onSubmit={handleRecoverByIdentity} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                Usa el correo y celular de tu expediente.
              </p>

              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Correo institucional
                </label>
                <input
                  className="aura-input"
                  type="email"
                  placeholder=""
                  value={recEmail}
                  onChange={(e) => setRecEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    Número de celular registrado
                  </label>
                  <span style={{ fontSize: '0.75rem', color: recPhone.length === 9 ? 'var(--accent)' : 'var(--text-secondary)' }}>
                    {recPhone.length}/9 dígitos
                  </span>
                </div>
                <input
                  className="aura-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={9}
                  placeholder=""
                  value={recPhone}
                  onChange={(e) => setRecPhone(e.target.value.replace(/\D/g, '').slice(0, 9))}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <label style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                      Nueva clave
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowRecPwd(!showRecPwd)}
                      style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.75rem', cursor: 'pointer', padding: 0 }}
                    >
                      {showRecPwd ? 'Ocultar' : 'Ver'}
                    </button>
                  </div>
                  <input
                    className="aura-input"
                    type={showRecPwd ? 'text' : 'password'}
                    placeholder=""
                    value={recNewPwd}
                    onChange={(e) => setRecNewPwd(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                    Confirmar clave
                  </label>
                  <input
                    className="aura-input"
                    type={showRecPwd ? 'text' : 'password'}
                    placeholder=""
                    value={recConfirmPwd}
                    onChange={(e) => setRecConfirmPwd(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={recLoading} className="aura-btn-primary" style={{ marginTop: '0.4rem' }}>
                {recLoading ? 'Un momento…' : 'Actualizar contraseña'}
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

          {/* Método 2: enlace al correo */}
          {recoveryMethod === 'email' && !forgotSent && (
            <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Te enviamos un enlace de un solo uso. Vence en 15 minutos.
              </p>

              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Correo institucional
                </label>
                <input
                  className="aura-input"
                  type="email"
                  placeholder=""
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                />
              </div>

              <button type="submit" disabled={forgotLoading} className="aura-btn-primary">
                {forgotLoading ? 'Enviando…' : 'Enviar enlace'}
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

          {recoveryMethod === 'email' && forgotSent && (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--accent-muted)', color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                ✓
              </div>
              <p style={{ margin: '0 0 0.5rem', fontSize: '0.9375rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                Solicitud procesada
              </p>
              <p style={{ margin: '0 0 1.25rem', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Si la cuenta está activa, recibirás el enlace en tu correo institucional.
              </p>
              <button type="button" onClick={() => setMode('login')} className="aura-btn-outline">
                Volver a iniciar sesión
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Vista: Éxito en recuperación directa ── */}
      {mode === 'forgot' && recSuccess && (
        <div style={{ textAlign: 'center', padding: '1.25rem 0' }}>
          <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'var(--accent-muted)', color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', marginBottom: '1rem' }}>
            ✓
          </div>
          <p style={{ margin: '0 0 0.4rem', fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            ¡Contraseña restablecida!
          </p>
          <p style={{ margin: '0 0 1.5rem', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Ya puedes ingresar con tu nueva contraseña.
          </p>
          <button type="button" onClick={() => setMode('login')} className="aura-btn-primary">
            Iniciar sesión
          </button>
        </div>
      )}
    </>
  )
}
