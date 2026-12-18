import './globals.css'
import './workspace.css'
import './login.css'
import Script from 'next/script'
import { poppins, sourceSerif4 } from './fonts'
import { VideoBackground } from '@/components/VideoBackground.jsx'
import { ConnectionProvider } from '@/components/ConnectionProvider.jsx'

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

export default function RootLayout({ children }) {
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
        <VideoBackground />
        <div className="app-shell"><ConnectionProvider>{children}</ConnectionProvider></div>
      </body>
    </html>
  )
}
