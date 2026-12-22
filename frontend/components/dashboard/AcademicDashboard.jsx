'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Header } from './Header.jsx'
import { useAcademicPeriod, useConnectionStatus } from '../ConnectionProvider.jsx'
import { VerticalSidebar } from './VerticalSidebar.jsx'
import { ResourceState } from './AcademicControls.jsx'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { api } from '@/services/api.js'
import { ROLE_LABELS } from '@/lib/constants.js'
import { clearLegacySharedSession, clearTabSessionId, getTabSessionId } from '@/lib/tab-session.js'
import { useAcademicResource } from '@/lib/use-academic-resource.js'
import { COURSE_SECTIONS, DEFAULT_PATH, getDefaultPath, getSectionBySlug, getSectionPath, isSectionAllowed } from '@/lib/routes.js'

const loadCourses = () => api.resources.listAll('courses')
const previousAccountSections = { docentes: 'teachers', estudiantes: 'students' }
const loading = () => <p className="workspace-panel workspace-notice" role="status">Cargando sección…</p>
const courseModules = {
  attendance: () => import('./AttendanceModule.jsx').then((module) => module.AttendanceModule),
  grades: () => import('./GradesModule.jsx').then((module) => module.GradesModule),
  reports: () => import('./ReportsModule.jsx').then((module) => module.ReportsModule),
}
const KineticLogin = dynamic(() => import('../auth/KineticLogin.jsx').then((module) => module.KineticLogin), {
  loading: () => <div className="workspace-opening" role="status">Abriendo Kinetic…</div>,
})
const ExecutiveDashboardView = dynamic(() => import('./ExecutiveDashboardView.jsx').then((module) => module.ExecutiveDashboardView), { loading })
const GradesModule = dynamic(courseModules.grades, { loading })
const CourseManagementModule = dynamic(() => import('./CourseManagementModule.jsx').then((module) => module.CourseManagementModule), { loading })
const AttendanceModule = dynamic(courseModules.attendance, { loading })
const ReportsModule = dynamic(courseModules.reports, { loading })
const UserManagementModule = dynamic(() => import('./UserManagementModule.jsx').then((module) => module.UserManagementModule), { loading })
const StudentRecordModule = dynamic(() => import('./StudentRecordModule.jsx').then((module) => module.StudentRecordModule), { loading })
const StudentEnrollmentModule = dynamic(() => import('./StudentEnrollmentModule.jsx').then((module) => module.StudentEnrollmentModule), { loading })

export function AcademicDashboard({ routeSlug }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [session, setSession] = useState({ loading: true, user: null, error: '' })
  const [sessionAttempt, setSessionAttempt] = useState(0)
  const connection = useConnectionStatus()
  const period = useAcademicPeriod()
  const section = getSectionBySlug(routeSlug)
  const activeSection = section?.id
  const user = session.user
  const allowed = user && isSectionAllowed(activeSection, user.role)
  const requestedCourse = searchParams.get('curso') || ''
  const courseSections = (activeSection === 'dashboard' && user?.role === 'docente') || COURSE_SECTIONS.includes(activeSection)

  useEffect(() => {
    clearLegacySharedSession()
  }, [])

  useEffect(() => {
    if (user) return
    if (!getTabSessionId()) {
      setSession({ loading: false, user: null, error: '' })
      return
    }
    const controller = new AbortController()

    api.auth.me(controller.signal).then(({ user: restoredUser }) => {
      if (controller.signal.aborted) return
      setSession({ loading: false, user: restoredUser, error: '' })
    }).catch((error) => {
      if (controller.signal.aborted) return
      if (error.status === 401 || error.status === 403 || error.status === 404) {
        clearTabSessionId()
        setSession({ loading: false, user: null, error: '' })
      } else if (error.connectionStatus) {
        setSession({ loading: true, user: null, error: '', retryOnConnection: true })
      } else {
        setSession({ loading: false, user: null, error: error.message || 'No pudimos comprobar tu sesión. Intenta de nuevo.' })
      }
    })
    return () => controller.abort()
  }, [sessionAttempt, user])

  useEffect(() => {
    if (session.retryOnConnection && connection === 'ready') {
      setSession({ loading: true, user: null, error: '' })
      setSessionAttempt((attempt) => attempt + 1)
    }
  }, [connection, session.retryOnConnection])

  let redirectPath = ''
  if (user?.role === 'admin' && Object.hasOwn(previousAccountSections, routeSlug)) {
    redirectPath = getSectionPath('user-management', { tipo: previousAccountSections[routeSlug] })
  } else if (user?.role === 'estudiante' && activeSection === 'dashboard') {
    // /panel también es la entrada común desde la página principal.
    redirectPath = getDefaultPath(user.role)
  }
  useEffect(() => {
    if (redirectPath) router.replace(redirectPath)
  }, [redirectPath, router])

  const courses = useAcademicResource(user && courseSections && allowed ? user._id || user.email || 'staff' : '', loadCourses)
  useEffect(() => {
    if (allowed && courseModules[activeSection]) {
      // El módulo puede descargarse mientras se consulta la lista de cursos.
      void courseModules[activeSection]().catch(() => {})
    }
  }, [activeSection, allowed])
  const courseList = courses.data || []
  const courseId = courseList.some((course) => course._id === requestedCourse) ? requestedCourse : ''
  const changeContext = (options) => router.push(getSectionPath(activeSection, options), { scroll: false })

  function logout() {
    const request = api.auth.logout()
    clearTabSessionId()
    setSession({ loading: false, user: null, error: '' })
    router.replace(DEFAULT_PATH)
    request.catch(() => {})
  }

  if (session.loading || redirectPath) {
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
    return <KineticLogin onLoginSuccess={(account) => {
      setSession({ loading: false, user: account, error: '' })
      if (!isSectionAllowed(activeSection, account.role)) router.replace(getDefaultPath(account.role))
    }} />
  }

  const courseProps = { courses: courseList, courseId, onContextChange: changeContext, role: user.role, period }

  return (
    <div className="workspace-shell">
      <a className="workspace-skip" href="#workspace-main">Saltar al contenido</a>
      <Header user={user} onLogout={logout} />
      <div className="workspace-layout">
        <VerticalSidebar activeSection={activeSection} role={user.role} courseId={courseId} />
        <main className="workspace-main" id="workspace-main">
          {allowed ? (
            <>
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
            </>
          ) : (
            <section className="workspace-panel workspace-pad workspace-stack">
              <PageHeader title="Sección no disponible" />
              <p>El rol {ROLE_LABELS[user.role]} de tu sesión no tiene acceso a {section?.label ?? 'esta sección'}.</p>
              <div className="workspace-actions">
                <Link className="workspace-button workspace-primary" href={getDefaultPath(user.role)}>Volver a mi inicio</Link>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

export default AcademicDashboard
