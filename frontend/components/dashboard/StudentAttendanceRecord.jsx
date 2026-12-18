import { EmptyState } from '@/components/ui/EmptyState.jsx'

export function StudentAttendanceRecord({ attendance }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <h2 style={{
        fontSize: '1.05rem',
        fontWeight: 700,
        fontFamily: 'var(--font-display)',
        color: 'var(--text-primary)',
        margin: 0,
        letterSpacing: '-0.01em',
      }}>
        Mi asistencia
      </h2>

      {(attendance?.courses || []).length === 0 ? (
        <EmptyState
          title="Sin registros de asistencia"
          description="Tus sesiones firmadas por el docente se reflejarán en este panel."
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '1rem' }}>
          {attendance.courses.map((course) => (
            <article key={course.courseId} style={{
              background: 'var(--bg-surface-2)',
              border: 'none',
              borderRadius: 'var(--radius-lg)',
              padding: '1.1rem 1.15rem',
              boxShadow: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {course.courseName}
                </h3>
                <strong style={{ fontSize: '1.25rem', fontWeight: 800, color: course.rate >= 85 ? 'var(--accent)' : 'var(--warn)', fontVariantNumeric: 'tabular-nums' }}>
                  {course.rate}%
                </strong>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {[
                  { key: 'present', label: 'Asistió', color: 'var(--accent)' },
                  { key: 'late', label: 'Tardanza', color: 'var(--warn)' },
                  { key: 'absent', label: 'Falta', color: 'var(--danger)' },
                  { key: 'excused', label: 'Justificada', color: 'var(--info)' },
                ].map((item) => (
                  <span key={item.key} style={{
                    fontSize: '0.68rem',
                    fontFamily: 'var(--font-sans)',
                    padding: '0.15rem 0.45rem',
                    borderRadius: 'var(--radius-xs, 4px)',

                    color: item.color,
                    background: 'var(--bg-surface-2)',
                  }}>
                    {item.label}: {course.counts[item.key]}
                  </span>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: '190px', overflowY: 'auto' }}>
                {course.records.map((record) => (
                  <div key={record._id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.35rem 0.5rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-surface-2)',
                    fontSize: '0.72rem',
                  }}>
                    <span style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-secondary)' }}>
                      {new Date(record.date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                      {record.sessionNumber ? ` · S${record.sessionNumber}` : ''}
                    </span>
                    <span style={{ color: 'var(--text-tertiary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      {record.topic || ''}
                    </span>
                    <span style={{
                      fontWeight: 600,
                      color: record.status === 'absent' ? 'var(--danger)' : record.status === 'late' ? 'var(--warn)' : record.status === 'excused' ? 'var(--info)' : 'var(--accent)',
                      flexShrink: 0,
                    }}>
                      {record.statusLabel}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
