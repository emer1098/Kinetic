import { Suspense } from 'react'
import { ResetPasswordView } from './ResetPasswordView.jsx'

export const metadata = {
  title: 'Restablecer contraseña — EduControl',
  description: 'Define una nueva contraseña para tu cuenta académica UNAMBA.',
  robots: { index: false, follow: false },
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            minHeight: '100dvh',
            background: 'var(--bg-base)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: '0.95rem',
              color: 'var(--text-secondary)',
            }}
          >
            Abriendo el portal…
          </span>
        </main>
      }
    >
      <ResetPasswordView />
    </Suspense>
  )
}
