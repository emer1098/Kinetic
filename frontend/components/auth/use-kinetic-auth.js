'use client'

import { useEffect, useState } from 'react'
import { api } from '@/services/api.js'

export function useKineticAuth(onLoginSuccess) {
  const [mode, setMode] = useState('login') // 'login' | 'register' | 'forgot' | 'magic'
  const [recoveryMethod, setRecoveryMethod] = useState(process.env.NODE_ENV === 'production' ? 'email' : 'identity')
  const [mounted, setMounted] = useState(false)

  // Login
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showLoginPwd, setShowLoginPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  // Direct recovery by Identity (Email + Phone)
  const [recEmail, setRecEmail] = useState('')
  const [recPhone, setRecPhone] = useState('')
  const [recNewPwd, setRecNewPwd] = useState('')
  const [recConfirmPwd, setRecConfirmPwd] = useState('')
  const [showRecPwd, setShowRecPwd] = useState(false)
  const [recLoading, setRecLoading] = useState(false)
  const [recSuccess, setRecSuccess] = useState(false)

  // Traditional email token recovery
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)

  // Magic link
  const [magicEmail, setMagicEmail] = useState('')
  const [magicLoading, setMagicLoading] = useState(false)
  const [magicSent, setMagicSent] = useState(false)

  // Register
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regPwd, setRegPwd] = useState('')
  const [regConfirm, setRegConfirm] = useState('')
  const [showRegPwd, setShowRegPwd] = useState(false)
  const [regSuccess, setRegSuccess] = useState(false)

  // Inline validation errors
  const [phoneError, setPhoneError] = useState('')
  const [emailError, setEmailError] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    setErrorMsg(null)
    setSuccessMsg(null)
    setForgotSent(false)
    setMagicSent(false)
    setRecSuccess(false)
    setPhoneError('')
    setEmailError('')
  }, [mode, recoveryMethod])

  /* ─── Validaciones ─── */
  const validatePhone = (val) => {
    if (!val) return ''
    if (val.length !== 9) return 'El celular debe tener 9 dígitos'
    if (!/^9\d{8}$/.test(val)) return 'El celular empieza con 9 y tiene 9 dígitos'
    return ''
  }

  const validateInstitutionalEmail = (val) => {
    if (!val) return ''
    const clean = val.trim().toLowerCase()
    if (!clean.endsWith('@unamba.edu.pe')) {
      return 'Usa tu correo @unamba.edu.pe'
    }
    if (!/^[a-zA-Z0-9._%+-]+@unamba\.edu\.pe$/.test(clean)) {
      return 'Ese correo no parece válido'
    }
    return ''
  }

  /* ─── Handlers ─── */
  const showAuthError = (error, fallback) => {
    if (!error?.connectionStatus) setErrorMsg(error?.message || fallback)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg(null)
    const cleanEmail = email.trim().toLowerCase()

    try {
      const res = await api.auth.login({ email: cleanEmail, password })
      if (res?.token && res?.user) {
        localStorage.setItem('auth_token', res.token)
        localStorage.setItem('auth_user', JSON.stringify(res.user))
        setSuccessMsg('Listo. Entrando…')
        setTimeout(() => onLoginSuccess?.(res.user), 300)
        return
      }
      setErrorMsg('Ese correo o contraseña no coinciden. Intenta otra vez.')
    } catch (err) {
      showAuthError(err, 'No pudimos ingresar. Intenta otra vez.')
    } finally {
      setLoading(false)
    }
  }

  // Recuperación Directa por Identidad Académica (Sin SMTP)
  const handleRecoverByIdentity = async (e) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    const cleanEmail = recEmail.trim().toLowerCase()
    const cleanPhone = recPhone.trim()

    if (!cleanEmail.endsWith('@unamba.edu.pe')) {
      setErrorMsg('Usa tu correo @unamba.edu.pe.')
      return
    }

    if (cleanPhone.length !== 9) {
      setErrorMsg('El celular debe tener 9 dígitos.')
      return
    }

    if (recNewPwd !== recConfirmPwd) {
      setErrorMsg('Las contraseñas no coinciden.')
      return
    }

    if (recNewPwd.length < 6) {
      setErrorMsg('Mínimo 6 caracteres para la contraseña.')
      return
    }

    setRecLoading(true)
    try {
      const res = await api.auth.recoverByIdentity({
        email: cleanEmail,
        phone: cleanPhone,
        newPassword: recNewPwd,
      })
      setRecSuccess(true)
      setSuccessMsg(res?.message || 'Contraseña actualizada exitosamente.')
    } catch (err) {
      showAuthError(err, 'Los datos no coinciden con tu expediente.')
    } finally {
      setRecLoading(false)
    }
  }

  // Recuperación clásica por Token a Correo
  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    const clean = forgotEmail.trim().toLowerCase()
    if (!clean) {
      setErrorMsg('Ingresa tu correo institucional.')
      return
    }
    setForgotLoading(true)
    setErrorMsg(null)
    try {
      await api.auth.forgotPassword({ email: clean })
      setForgotSent(true)
    } catch (err) {
      showAuthError(err, 'No pudimos procesar la solicitud. Intenta otra vez.')
    } finally {
      setForgotLoading(false)
    }
  }

  // Magic link
  const handleMagicRequest = async (e) => {
    e.preventDefault()
    const clean = magicEmail.trim().toLowerCase()
    if (!clean) {
      setErrorMsg('Ingresa tu correo institucional.')
      return
    }
    setMagicLoading(true)
    setErrorMsg(null)
    try {
      await api.auth.magicRequest({ email: clean })
      setMagicSent(true)
    } catch (err) {
      showAuthError(err, 'No pudimos enviar el enlace. Intenta otra vez.')
    } finally {
      setMagicLoading(false)
    }
  }

  // Registro de estudiante
  const handleRegister = async (e) => {
    e.preventDefault()
    setErrorMsg(null)

    const cleanEmail = regEmail.trim().toLowerCase()
    if (!cleanEmail.endsWith('@unamba.edu.pe')) {
      setErrorMsg('El registro es solo con correo @unamba.edu.pe.')
      return
    }

    const cleanPhone = regPhone.trim()
    if (cleanPhone.length !== 9 || !/^\d{9}$/.test(cleanPhone)) {
      setErrorMsg('El celular debe tener 9 dígitos.')
      return
    }

    if (regPwd !== regConfirm) {
      setErrorMsg('Las contraseñas no coinciden.')
      return
    }

    if (regPwd.length < 6) {
      setErrorMsg('Mínimo 6 caracteres para la contraseña.')
      return
    }

    setLoading(true)
    try {
      await api.auth.register({
        name: regName.trim(),
        email: cleanEmail,
        password: regPwd,
        phone: cleanPhone,
      })
      const res = await api.auth.login({ email: cleanEmail, password: regPwd })
      setRegSuccess(true)
      if (res?.token && res?.user) {
        localStorage.setItem('auth_token', res.token)
        localStorage.setItem('auth_user', JSON.stringify(res.user))
        setTimeout(() => onLoginSuccess?.(res.user), 1200)
      }
    } catch (err) {
      showAuthError(err, 'No pudimos crear la cuenta. Intenta otra vez.')
    } finally {
      setLoading(false)
    }
  }

  // Google OAuth
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''

  const handleGoogleSuccess = async (credentialResponse) => {
    const credential = credentialResponse?.credential
    if (!credential) {
      setErrorMsg('Google no devolvió tus credenciales.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await api.auth.google({ credential })
      if (res?.token && res?.user) {
        localStorage.setItem('auth_token', res.token)
        localStorage.setItem('auth_user', JSON.stringify(res.user))
        setTimeout(() => onLoginSuccess?.(res.user), 300)
        return
      }
      setErrorMsg('No pudimos conectar con Google.')
    } catch (err) {
      showAuthError(err, 'No se pudo iniciar sesión con Google.')
    } finally {
      setLoading(false)
    }
  }

  return {
    mounted, mode, errorMsg, successMsg, googleClientId, email, handleGoogleSuccess, handleLogin, loading,
    password, setEmail, setErrorMsg, setMode, setPassword, setShowLoginPwd, showLoginPwd, forgotEmail,
    forgotLoading, forgotSent, handleForgotSubmit, handleRecoverByIdentity, recConfirmPwd, recEmail,
    recLoading, recNewPwd, recPhone, recSuccess, recoveryMethod, setForgotEmail, setRecConfirmPwd,
    setRecEmail, setRecNewPwd, setRecPhone, setRecoveryMethod, setShowRecPwd, showRecPwd, emailError,
    handleRegister, phoneError, regConfirm, regEmail, regName, regPhone, regPwd, regSuccess,
    setEmailError, setPhoneError, setRegConfirm, setRegEmail, setRegName, setRegPhone, setRegPwd,
    setShowRegPwd, showRegPwd, validateInstitutionalEmail, validatePhone, handleMagicRequest, magicEmail,
    magicLoading, magicSent, setMagicEmail,
  }
}
