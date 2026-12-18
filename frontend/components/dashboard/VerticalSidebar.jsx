'use client'

import Link from 'next/link'
import { COURSE_SECTIONS, getSectionPath, getSectionsForRole } from '@/lib/routes.js'

export function VerticalSidebar({ activeSection, courseId, role }) {
  const sections = getSectionsForRole(role)
  if (sections.length < 2) return null

  return (
    <nav className="workspace-navigation" aria-label="Secciones académicas">
      {sections.map(({ id, label }) => (
        <Link key={id} href={getSectionPath(id, COURSE_SECTIONS.includes(id) ? { curso: courseId } : {})}
          aria-current={id === activeSection ? 'page' : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  )
}
