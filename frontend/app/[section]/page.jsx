'use client'

import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import { getSectionBySlug } from '@/lib/routes.js'
import NotFound from '../not-found.jsx'

const AcademicDashboard = dynamic(
  () => import('@/components/dashboard/AcademicDashboard.jsx').then((mod) => mod.AcademicDashboard),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          minHeight: '100dvh',
          background: 'var(--bg-base)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: '0.95rem',
            color: 'var(--text-secondary)',
          }}
        >
          Abriendo EduControl…
        </div>
      </div>
    ),
  }
)

export default function SectionPage() {
  const params = useParams()
  const slug = Array.isArray(params?.section) ? params.section[0] : params?.section

  const section = getSectionBySlug(slug)
  if (!section) {
    return <NotFound />
  }

  return <AcademicDashboard routeSlug={slug} />
}
