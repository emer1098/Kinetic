'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ThemeToggle } from '@/components/ThemeToggle.jsx'
import { ROLE_LABELS } from '@/lib/constants.js'
import { getDefaultPath, getSectionPath } from '@/lib/routes.js'
import { useAcademicPeriod } from '../ConnectionProvider.jsx'

export function Header({ user, onLogout }) {
  const router = useRouter()
  const period = useAcademicPeriod()

  function searchAccounts(event) {
    event.preventDefault()
    const query = String(new FormData(event.currentTarget).get('buscar') || '').trim()
    router.push(getSectionPath('user-management', { buscar: query }))
  }

  return (
    <header className="workspace-header">
      <Link className="workspace-brand" href={getDefaultPath(user.role)}>
        <span aria-hidden="true">K</span>
        <strong translate="no">Kinetic</strong>
      </Link>
      {user.role === 'admin' && (
        <form className="workspace-search workspace-field" role="search" onSubmit={searchAccounts}>
          <input type="search" name="buscar" aria-label="Buscar cuenta" placeholder="Nombre o correo…" autoComplete="off" />
          <button type="submit" className="workspace-button">Buscar</button>
        </form>
      )}
      <div className="workspace-header-actions">
        <span className="workspace-period">Periodo <strong>{period}</strong></span>
        <ThemeToggle />
        <details className="workspace-account">
          <summary>{ROLE_LABELS[user.role] || 'Cuenta'}</summary>
          <div className="workspace-panel">
            <strong>{user.name}</strong>
            <span className="workspace-account-period workspace-muted">Periodo {period}</span>
            <button type="button" className="workspace-button" onClick={onLogout}>Cerrar sesión</button>
          </div>
        </details>
      </div>
    </header>
  )
}
