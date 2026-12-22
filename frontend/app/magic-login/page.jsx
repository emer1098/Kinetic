import { Suspense } from 'react'
import { MagicLoginView } from './MagicLoginView.jsx'

export const metadata = {
  title: 'Acceso por correo — EduControl',
  description: 'Entra a EduControl con un enlace de un solo uso enviado a tu correo.',
  robots: { index: false, follow: false },
}

export default function MagicLoginPage() {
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
            Abriendo tu acceso…
          </span>
        </main>
      }
    >
      <MagicLoginView />
    </Suspense>
  )
}
