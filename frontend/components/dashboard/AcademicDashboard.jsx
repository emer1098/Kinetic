'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Header } from './Header.jsx'
import { useAcademicPeriod, useConnectionStatus } from '../ConnectionProvider.jsx'
import { VerticalSidebar } from './VerticalSidebar.jsx'
import { ExecutiveDashboardView } from './ExecutiveDashboardView.jsx'
import { GradesModule } from './GradesModule.jsx'
import { CourseManagementModule } from './CourseManagementModule.jsx'
import { AttendanceModule } from './AttendanceModule.jsx'
import { ReportsModule } from './ReportsModule.jsx'
import { UserManagementModule } from './UserManagementModule.jsx'
import { StudentRecordModule } from './StudentRecordModule.jsx'
import { StudentEnrollmentModule } from './StudentEnrollmentModule.jsx'
import { ResourceState } from './AcademicControls.jsx'
import { KineticLogin } from '../auth/KineticLogin.jsx'
import { api } from '@/services/api.js'
import { useAcademicResource } from '@/lib/use-academic-resource.js'
import { COURSE_SECTIONS, DEFAULT_PATH, getDefaultPath, getSectionBySlug, getSectionPath, isSectionAllowed } from '@/lib/routes.js'

const loadCourses = () => api.resources.listAll('courses')
const previousAccountSections = { docentes: 'teachers', estudiantes: 'students' }

export function AcademicDashboard({ routeSlug }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [session, setSession] = useState({ loading: true, user: null, error: '' })
  const [sessionAttempt, setSessionAttempt] = useState(0)
  const connection = useConnectionStatus()
  const period = useAcademicPeriod()
  const activeSection = getSectionBySlug(routeSlug)?.id
  const user = session.user
  const allowed = user && isSectionAllowed(activeSection, user.role)
  const requestedCourse = searchParams.get('curso') || ''
  const courseSections = (activeSection === 'dashboard' && user?.role === 'docente') || COURSE_SECTIONS.includes(activeSection)

  useEffect(() => {
    if (user) return
    let active = true
    const token = localStorage.getItem('auth_token')
    if (!token) {
      setSession({ loading: false, user: null, error: '' })
      return
    }
    if (connection !== 'ready') return

    api.auth.me(token).then(({ user: restoredUser }) => {
      if (!active) return
      localStorage.setItem('auth_user', JSON.stringify(restoredUser))
      setSession({ loading: false, user: restoredUser, error: '' })
    }).catch((error) => {
      if (!active) return
      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        setSession({ loading: false, user: null, error: '' })
      } else {
        setSession({ loading: false, user: null, error: error.message || 'No pudimos comprobar tu sesión. Intenta de nuevo.' })
      }
    })
    return () => { active = false }
  }, [connection, sessionAttempt, user])

  useEffect(() => {
    if (!user || allowed) return
    if (user.role === 'admin' && Object.hasOwn(previousAccountSections, routeSlug)) {
      router.replace(getSectionPath('user-management', { tipo: previousAccountSections[routeSlug] }))
    } else {
      router.replace(getDefaultPath(user.role))
    }
  }, [allowed, routeSlug, router, user])

  const courses = useAcademicResource(user && courseSections && allowed ? user._id || user.email || 'staff' : '', loadCourses)
  const courseList = courses.data || []
  const courseId = courseList.some((course) => course._id === requestedCourse) ? requestedCourse : ''
  const changeContext = (options) => router.push(getSectionPath(activeSection, options), { scroll: false })

  function logout() {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    setSession({ loading: false, user: null, error: '' })
    router.replace(DEFAULT_PATH)
  }

  if (session.loading || (user && !allowed)) {
    const waiting = connection !== 'checking' && connection !== 'ready'
    return <div className="workspace-opening" role="status">{waiting ? 'Esperando conexión para recuperar tu sesión…' : 'Abriendo Kinetic…'}</div>
  }
  if (session.error) {
    return (
      <div className="workspace-opening">
        <ResourceState resource={{ error: session.error, retry: () => {
          setSession({ loading: true, user: null, error: '' })
          setSessionAttempt((attempt) => attempt + 1)
        } }} />
      </div>
    )
  }
  if (!user) {
    return <KineticLogin onLoginSuccess={(account) => setSession({ loading: false, user: account, error: '' })} />
  }

  const courseProps = { courses: courseList, courseId, onContextChange: changeContext, role: user.role, period }

  return (
    <div className="workspace-shell">
      <a className="workspace-skip" href="#workspace-main">Saltar al contenido</a>
      <Header user={user} onLogout={logout} />
      <div className="workspace-layout">
        <VerticalSidebar activeSection={activeSection} role={user.role} courseId={courseId} />
        <main className="workspace-main" id="workspace-main">
          {courseSections && !courses.data ? (
            <ResourceState resource={courses} loadingLabel="Cargando cursos…" />
          ) : (
            <>
              {courseSections && requestedCourse && !courseId && !courses.loading && (
                <p role="status" className="workspace-panel workspace-notice">El curso del enlace ya no está disponible. Puedes elegir otro curso.</p>
              )}
              {activeSection === 'dashboard' && <ExecutiveDashboardView courses={courseList} user={user} />}
              {activeSection === 'attendance' && <AttendanceModule {...courseProps} view={searchParams.get('vista')} date={searchParams.get('fecha')} />}
              {activeSection === 'grades' && <GradesModule {...courseProps} requestedSubject={searchParams.get('asignatura')} studentId={searchParams.get('estudiante')} />}
              {activeSection === 'reports' && <ReportsModule {...courseProps} requestedSubject={searchParams.get('asignatura')} requestedKind={searchParams.get('tipo')} from={searchParams.get('desde') || ''} to={searchParams.get('hasta') || ''} />}
            </>
          )}
          {activeSection === 'courses' && <CourseManagementModule />}
          {activeSection === 'user-management' && <UserManagementModule category={searchParams.get('tipo')} search={searchParams.get('buscar') || ''} />}
          {activeSection === 'my-record' && <StudentRecordModule />}
          {activeSection === 'enrollment' && <StudentEnrollmentModule />}
        </main>
      </div>
    </div>
  )
}

export default AcademicDashboard
