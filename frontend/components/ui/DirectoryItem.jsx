export function DirectoryItem({ title, subtitle, details, children }) {
  return (
    <li className="workspace-directory-row">
      <div className="workspace-directory-identity">
        <strong>{title}</strong>
        {subtitle && <p className="workspace-muted">{subtitle}</p>}
      </div>
      <dl className="workspace-directory-meta">
        {details.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}
      </dl>
      <div className="workspace-actions workspace-directory-actions">{children}</div>
    </li>
  )
}
