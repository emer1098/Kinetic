'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { api } from '@/services/api.js'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { EmptyState } from '@/components/ui/EmptyState.jsx'
import { StudentAttendanceRecord } from './StudentAttendanceRecord.jsx'
import { formatGrade, formatPersonName } from '@/lib/formatters.js'
import { EVALUATION_TYPE_LABELS, PASS_THRESHOLD } from '@/lib/constants.js'
import { getSectionPath } from '@/lib/routes.js'
import { useAcademicPeriod } from '../ConnectionProvider.jsx'

const scoreColor = (score) =>
  Number(score) >= PASS_THRESHOLD ? 'var(--accent)' : 'var(--danger)'

function StatCard({ label, value, hint, color = 'var(--text-primary)' }) {
  return (
    <div style={{
      flex: '1 1 180px',
      minWidth: '160px',
      padding: '1rem 1.15rem',
      borderRadius: 'var(--radius-lg, 14px)',
      background: 'var(--bg-surface-1)',
      border: '1px solid var(--border-subtle)',
      boxShadow: 'var(--shadow-card)',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.2rem',
    }}>
      <span style={{ fontSize: '0.68rem', fontFamily: 'var(--font-sans)', letterSpacing: '0.06em', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>
        {label}
      </span>
      <strong style={{ fontSize: '1.65rem', lineHeight: 1.1, fontWeight: 800, color, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </strong>
      {hint && (
        <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{hint}</span>
      )}
    </div>
  )
}

export function StudentRecordModule() {
  const period = useAcademicPeriod()
  const [profile, setProfile] = useState(null)
  const [grades, setGrades] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      const [profileRes, gradesRes, attendanceRes] = await Promise.allSettled([
        api.me.profile(),
        api.me.grades(),
        api.me.attendance(),
      ])

      if (cancelled) return

      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value)
      } else {
        setError(profileRes.reason?.message || 'No pudimos cargar tu expediente. Intenta otra vez.')
      }
      setGrades(gradesRes.status === 'fulfilled' ? gradesRes.value : null)
      setAttendance(attendanceRes.status === 'fulfilled' ? attendanceRes.value : null)
      setLoading(false)
    }

    load()
    return () => { cancelled = true }
  }, [])

  const student = profile?.student || grades?.student || attendance?.student || null
  const enrollments = profile?.enrollments || []
  const subjects = useMemo(() => grades?.subjects || [], [grades])
  const evaluationCount = useMemo(
    () => subjects.reduce((sum, subject) => sum + subject.evaluations.length, 0),
    [subjects],
  )

  if (loading) {
    return (
      <div className="page-enter" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <PageHeader title="Mi expediente" subtitle="Cargando tu información…" />
        <div style={{
          padding: '1.25rem',
          borderRadius: 'var(--radius-lg)',
          border: 'none',
          background: 'var(--bg-surface-2)',
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-sans)',
          fontSize: '0.8rem',
        }}>
          Sincronizando tus notas…
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-enter">
        <PageHeader title="Mi expediente" subtitle="Tu cuenta no tiene un expediente asociado." />
        <EmptyState
          title="Expediente no disponible"
          description={error}
        />
      </div>
    )
  }

  return (
    <div className="page-enter" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>

      <PageHeader
        title="Mi expediente"
        subtitle={`${formatPersonName(student?.name)} · ${student?.code || 'Sin código'} · Periodo ${period}`}
      />
      <div className="workspace-actions">
        <Link className="workspace-button workspace-primary" href={getSectionPath('enrollment')}>Ir a matrícula</Link>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
        <StatCard
          label="Promedio general"
          value={grades?.overallAverage == null ? '–' : formatGrade(grades.overallAverage)}
          hint={`Escala vigesimal · aprueba desde ${PASS_THRESHOLD}`}
          color={grades?.overallAverage != null && grades.overallAverage >= PASS_THRESHOLD ? 'var(--accent)' : 'var(--danger)'}
        />
        <StatCard
          label="Asignaturas"
          value={subjects.length}
          hint={`${evaluationCount} evaluaciones registradas`}
        />
        <StatCard
          label="Asistencia"
          value={`${attendance?.summary?.rate ?? 0}%`}
          hint={`${attendance?.summary?.attended ?? 0} de ${attendance?.summary?.total ?? 0} sesiones`}
          color={attendance?.summary?.rate >= 85 ? 'var(--accent)' : 'var(--warn)'}
        />
        <StatCard
          label="Matrículas registradas"
          value={enrollments.length}
          hint={enrollments.map((item) => item.course?.name).filter(Boolean).join(' · ') || 'Sin cursos'}
        />
      </div>

      <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <h2 style={{
          fontSize: '1.05rem',
          fontWeight: 700,
          fontFamily: 'var(--font-display)',
          color: 'var(--text-primary)',
          margin: 0,
          letterSpacing: '-0.01em',
        }}>
          Calificaciones por asignatura
        </h2>

        {subjects.length === 0 ? (
          <EmptyState
            title="Aún no tienes calificaciones"
            description="Cuando tus docentes registren evaluaciones, aparecerán aquí."
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '1rem' }}>
            {subjects.map((subject) => (
              <article key={subject.subjectId} style={{
                background: 'var(--bg-surface-2)',
                border: 'none',
                borderRadius: 'var(--radius-lg)',
                padding: '1.1rem 1.15rem',
                boxShadow: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {subject.subjectName}
                    </h3>
                    <p style={{ margin: '0.15rem 0 0', fontSize: '0.74rem', color: 'var(--text-tertiary)', fontFamily: 'var(--font-sans)' }}>
                      {subject.subjectCode || 'S/C'} · {subject.courseName}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <strong style={{ display: 'block', fontSize: '1.35rem', fontWeight: 800, color: scoreColor(subject.average), fontVariantNumeric: 'tabular-nums' }}>
                      {formatGrade(subject.average)}
                    </strong>
                    <span style={{ fontSize: '0.65rem', fontFamily: 'var(--font-sans)', color: subject.passed ? 'var(--accent)' : 'var(--danger)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {subject.passed ? 'Aprobado' : 'En riesgo'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {subject.evaluations.map((evaluation) => (
                    <div key={evaluation.evaluationId} style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr auto auto',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.4rem 0.5rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-2)',
                    }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {evaluation.title}
                        </div>
                        <div style={{ fontSize: '0.64rem', fontFamily: 'var(--font-sans)', color: 'var(--text-tertiary)' }}>
                          {EVALUATION_TYPE_LABELS[evaluation.type] || evaluation.type} · {Math.round((evaluation.weight || 0) * 100)}%
                        </div>
                      </div>
                      <span style={{ fontSize: '0.68rem', fontFamily: 'var(--font-sans)', color: 'var(--text-tertiary)' }}>
                        {evaluation.status === 'late' ? 'Tardía' : evaluation.status === 'missing' ? 'Faltó' : ''}
                      </span>
                      <strong style={{ fontSize: '0.85rem', color: scoreColor(evaluation.score), fontVariantNumeric: 'tabular-nums', minWidth: '2.2rem', textAlign: 'right' }}>
                        {formatGrade(evaluation.score)}
                      </strong>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <StudentAttendanceRecord attendance={attendance} />
    </div>
  )
}

export default StudentRecordModule
