'use client'

export function PageHeader({ title, subtitle, primaryAction, secondaryAction, badge }) {
  return (
    <header className="workspace-page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
        {badge && <span className="workspace-page-badge">{badge}</span>}
      </div>
      {(primaryAction || secondaryAction) && (
        <div className="workspace-actions">
          {secondaryAction && (
            <button type="button" className="workspace-button" onClick={secondaryAction.onClick} disabled={secondaryAction.disabled}>
              {secondaryAction.icon}{secondaryAction.label}
            </button>
          )}
          {primaryAction && (
            <button type="button" className="workspace-button workspace-primary" onClick={primaryAction.onClick} disabled={primaryAction.disabled}>
              {primaryAction.icon}{primaryAction.label}
            </button>
          )}
        </div>
      )}
    </header>
  )
}
