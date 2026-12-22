import './globals.css'
import './workspace.css'
import './login.css'
import Script from 'next/script'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { poppins, sourceSerif4 } from './fonts'
import { ConnectionProvider } from '@/components/ConnectionProvider.jsx'
import { AnalyticsConsent } from '@/components/AnalyticsConsent.jsx'
import { ANALYTICS_COOKIE, parseAnalyticsConsent } from '@/lib/analytics-consent.js'

export const metadata = {
  title: 'Kinetic EduControl — Gestión Académica UNAMBA',
  description:
    'Notas, asistencia y expedientes académicos en un solo lugar. Portal académico de la Universidad Nacional Micaela Bastidas de Apurímac.',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  interactiveWidget: 'resizes-content',
  colorScheme: 'dark',
  themeColor: '#1a1a1a',
}

export default async function RootLayout({ children }) {
  const consent = parseAnalyticsConsent((await cookies()).get(ANALYTICS_COOKIE)?.value)
  return (
    <html
      lang="es"
      data-scroll-behavior="smooth"
      data-theme="dark"
      suppressHydrationWarning
      className={`scroll-smooth ${poppins.variable} ${sourceSerif4.variable}`}
    >
      <body>
        <Script id="theme-init" strategy="beforeInteractive">
          {
            "try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t='dark'}document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','dark')}"
          }
        </Script>
        <div className="planet-backdrop" aria-hidden="true" />
        <div className="app-shell">
          <ConnectionProvider noticeContent={
            <AnalyticsConsent initialStatus={consent.status}
              enabled={Boolean(process.env.GOOGLE_ANALYTICS_MEASUREMENT_ID && process.env.GOOGLE_ANALYTICS_API_SECRET)} />
          }>
            {children}
            <footer className="cookie-footer">
              <Link href="/privacidad">Privacidad y cookies</Link>
            </footer>
          </ConnectionProvider>
        </div>
      </body>
    </html>
  )
}
