'use client'

import React from 'react'

export function EmptyState({
  title = 'No hay registros',
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div style={{
      padding: '3rem 2rem',
      textAlign: 'center',
      borderRadius: 'var(--radius-lg, 14px)',
      background: 'var(--bg-surface-1)',
      border: '1px solid var(--border-subtle)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.75rem',
      margin: '1.5rem 0',
    }}>
      <div style={{
        width: '46px',
        height: '46px',
        borderRadius: '50%',
        background: 'var(--bg-surface-2)',
        border: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '1.25rem',
        color: 'var(--text-tertiary)',
      }}>
        ❧
      </div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
        {title}
      </h3>
      {description && (
        <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', margin: 0, maxWidth: '380px', lineHeight: 1.5 }}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          style={{
            marginTop: '0.5rem',
            height: '44px',
            padding: '0 1.3rem',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.06)',
            WebkitBackdropFilter: 'blur(50px)',
            backdropFilter: 'blur(50px)',
            boxShadow: '4px 6px 14px rgba(0, 0, 0, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.28), inset 0 -2px 3px rgba(0, 0, 0, 0.35)',
            color: 'var(--text-primary)',
            border: 'none',
            fontSize: '0.9rem',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'transform 160ms ease',
          }}
          onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.98)' }}
          onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)' }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export function Skeleton({ width = '100%', height = '20px', borderRadius = '6px' }) {
  return (
    <div
      className="skeleton"
      style={{
        width,
        height,
        borderRadius,
      }}
    />
  )
}
