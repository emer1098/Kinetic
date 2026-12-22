import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { AcademicDashboard } from '@/components/dashboard/AcademicDashboard.jsx'
import { getSectionBySlug } from '@/lib/routes.js'

export async function generateMetadata({ params }) {
  const { section: slug } = await params
  const section = getSectionBySlug(slug)
  if (!section) return { robots: { index: false, follow: false } }
  if (section.id === 'dashboard') return { title: 'Acceso al portal académico | Kinetic EduControl' }
  return {
    title: section.label + ' | Kinetic EduControl',
    robots: { index: false, follow: false },
  }
}

export default async function SectionPage({ params }) {
  const { section: slug } = await params
  if (!getSectionBySlug(slug)) notFound()

  return (
    <Suspense fallback={<div className="workspace-opening" role="status">Abriendo Kinetic…</div>}>
      <AcademicDashboard routeSlug={slug} />
    </Suspense>
  )
}
