'use client'

import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog.jsx'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { useAcademicResource } from '@/lib/use-academic-resource.js'
import { api } from '@/services/api.js'
import { useAcademicPeriod } from '../ConnectionProvider.jsx'
import { ResourceState } from './AcademicControls.jsx'

const loadCatalog = () => api.me.enrollmentCatalog()

export function StudentEnrollmentModule() {
  const period = useAcademicPeriod()
  const catalog = useAcademicResource(period, loadCatalog)
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [catalogError, setCatalogError] = useState('')
  const data = catalog.data
  const available = data?.courses.filter(({ enrolled }) => !enrolled) ?? []
  const enrolled = data?.courses.filter(({ enrolled }) => enrolled) ?? []

  function select(course) {
    setError('')
    setCatalogError('')
    setNotice('')
    setSelected({ course, period: data.period })
  }

  async function confirm(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const result = await api.me.enroll({ courseId: selected.course.id, period: selected.period })
      setNotice(result.created
        ? `Matrícula confirmada en ${result.course.name} para ${result.period}.`
        : `Tu matrícula en ${result.course.name} ya está registrada para ${result.period}.`)
      setSelected(null)
      catalog.retry()
    } catch (error) {
      if (error.status === 404 || error.status === 409) {
        setCatalogError(error.message)
        setSelected(null)
        catalog.retry()
      } else {
        setError(error.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="workspace-stack">
      <PageHeader title="Matrícula" subtitle={data ? `Periodo ${data.period}` : undefined} />
      <ResourceState resource={catalog} loadingLabel="Cargando cursos para la matrícula…" />
      {catalogError && <p className="workspace-field-error" role="alert">{catalogError}</p>}
      <div role="status">
        {notice && <p className="workspace-panel workspace-notice">{notice}</p>}
      </div>
      {data && (
        <>
          <section className="workspace-panel workspace-pad workspace-stack" aria-labelledby="enrollment-available">
            <h2 id="enrollment-available">Cursos disponibles</h2>
            {available.length ? (
              <ul className="workspace-course-list">
                {available.map((course) => (
                  <li key={course.id}>
                    <div>
                      <strong>{course.name}</strong>
                      {course.grade && <p className="workspace-muted">{course.grade}</p>}
                    </div>
                    <button className="workspace-button workspace-primary" type="button"
                      aria-label={'Matricularme en ' + course.name} onClick={() => select(course)}>Matricularme</button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="workspace-muted">{enrolled.length
                ? 'Ya estás matriculado en todos los cursos disponibles.'
                : 'Todavía no hay cursos publicados para la matrícula.'}</p>
            )}
          </section>
          <section className="workspace-panel workspace-pad workspace-stack" aria-labelledby="enrollment-registered">
            <h2 id="enrollment-registered">Mis cursos matriculados</h2>
            {enrolled.length ? (
              <ul className="workspace-course-list">
                {enrolled.map((course) => <li key={course.id}><strong>{course.name}</strong></li>)}
              </ul>
            ) : (
              <p className="workspace-muted">Todavía no tienes matrículas en este periodo.</p>
            )}
          </section>
        </>
      )}
      {selected && (
        <Dialog title="Confirmar matrícula" busy={saving} onClose={() => setSelected(null)}>
          <form className="workspace-stack" onSubmit={confirm}>
            <p>Vas a matricularte en <strong>{selected.course.name}</strong> para el periodo <strong>{selected.period}</strong>.</p>
            {error && <p className="workspace-field-error" role="alert">{error}</p>}
            <div className="workspace-actions">
              <button className="workspace-button" type="button" disabled={saving} onClick={() => setSelected(null)}>Cancelar</button>
              <button className="workspace-button workspace-primary" type="submit" disabled={saving}>
                {saving ? 'Confirmando…' : 'Confirmar matrícula'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}
