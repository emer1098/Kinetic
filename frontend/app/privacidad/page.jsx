import Link from 'next/link'
import { CookiePreferences } from '@/components/AnalyticsConsent.jsx'

export const metadata = { title: 'Privacidad y cookies | Kinetic' }

export default function PrivacyPage() {
  return (
    <div className="workspace-shell">
      <main className="workspace-main privacy-page workspace-stack">
        <Link href="/panel">← Volver a Kinetic</Link>
        <h1>Privacidad y cookies</h1>
        <section className="workspace-panel workspace-pad workspace-stack">
          <h2>Cookies necesarias</h2>
          <p>Kinetic usa una cookie de sesión para mantener el acceso a tu cuenta. Puedes usar Kinetic aunque rechaces la medición de visitas.</p>
        </section>
        <section className="workspace-panel workspace-pad workspace-stack">
          <h2>Medición de visitas</h2>
          <p>Si aceptas y Google Analytics está habilitado, Kinetic envía el nombre y la dirección de la sección visitada junto a un identificador aleatorio del navegador. El envío omite nombres, correos, DNI, notas, registros de asistencia y parámetros de los enlaces.</p>
          <p>Kinetic recuerda tu elección durante 180 días. Puedes cambiarla aquí en cualquier momento.</p>
          <CookiePreferences />
        </section>
      </main>
    </div>
  )
}
