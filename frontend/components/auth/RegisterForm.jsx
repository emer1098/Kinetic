'use client'

export function RegisterForm({ auth }) {
  const {
    emailError, handleRegister, loading, mode, phoneError, regConfirm, regEmail, regName, regPhone,
    regPwd, regSuccess, setEmailError, setMode, setPhoneError, setRegConfirm, setRegEmail, setRegName,
    setRegPhone, setRegPwd, setShowRegPwd, showRegPwd, validateInstitutionalEmail, validatePhone,
  } = auth

  return (
    <>
      {/* ────────────────── VISTA: REGISTRO ────────────────── */}
      {mode === 'register' && !regSuccess && (
        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              Nombre completo
            </label>
            <input
              className="aura-input"
              type="text"
              placeholder=""
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              required
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <label htmlFor="register-email" style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Correo institucional
              </label>
            </div>
            <input
              id="register-email"
              className="aura-input"
              type="email"
              placeholder=""
              value={regEmail}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? 'register-email-error' : undefined}
              onChange={(e) => {
                const val = e.target.value
                setRegEmail(val)
                setEmailError(validateInstitutionalEmail(val))
              }}
              required
            />
            {emailError && (
              <span id="register-email-error" role="alert" style={{ fontSize: '0.85rem', color: 'var(--danger)', display: 'block', marginTop: '0.3rem', fontWeight: 500 }}>
                {emailError}
              </span>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <label htmlFor="register-phone" style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Celular (9 dígitos)
              </label>
              <span style={{ fontSize: '0.75rem', color: regPhone.length === 9 ? 'var(--accent)' : 'var(--text-secondary)' }}>
                {regPhone.length}/9
              </span>
            </div>
            <input
              id="register-phone"
              className="aura-input"
              type="tel"
              inputMode="numeric"
              maxLength={9}
              placeholder=""
              value={regPhone}
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? 'register-phone-error' : undefined}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 9)
                setRegPhone(digits)
                setPhoneError(validatePhone(digits))
              }}
              required
            />
            {phoneError && (
              <span id="register-phone-error" role="alert" style={{ fontSize: '0.85rem', color: 'var(--danger)', display: 'block', marginTop: '0.3rem', fontWeight: 500 }}>
                {phoneError}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Contraseña
                </label>
                <button
                  type="button"
                  onClick={() => setShowRegPwd(!showRegPwd)}
                  style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.72rem', cursor: 'pointer', padding: 0 }}
                >
                  {showRegPwd ? 'Ocultar' : 'Ver'}
                </button>
              </div>
              <input
                className="aura-input"
                type={showRegPwd ? 'text' : 'password'}
                placeholder=""
                value={regPwd}
                onChange={(e) => setRegPwd(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                Confirmar
              </label>
              <input
                className="aura-input"
                type={showRegPwd ? 'text' : 'password'}
                placeholder=""
                value={regConfirm}
                onChange={(e) => setRegConfirm(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" disabled={loading || Boolean(phoneError) || Boolean(emailError)} className="aura-btn-primary" style={{ marginTop: '0.4rem' }}>
            {loading ? 'Creando…' : 'Crear mi cuenta'}
          </button>

          <div style={{ textAlign: 'center', marginTop: '0.2rem' }}>
            <button
              type="button"
              onClick={() => setMode('login')}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.8125rem', cursor: 'pointer' }}
            >
              ¿Ya tienes cuenta? Inicia sesión
            </button>
          </div>
        </form>
      )}

      {/* ── Vista: Registro exitoso ── */}
      {mode === 'register' && regSuccess && (
        <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
          <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'var(--accent-muted)', color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', marginBottom: '1rem' }}>
            ✓
          </div>
          <p style={{ margin: '0 0 0.4rem', fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            ¡Cuenta creada!
          </p>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Entrando a tu panel…
          </p>
        </div>
      )}
    </>
  )
}
