/**
 * Constantes académicas compartidas del frontend.
 * Fuente única de verdad para periodo, umbrales, pesos y catálogos de etiquetas.
 */

export const ACADEMIC_PERIOD = '2026-II'

export const PASS_THRESHOLD = 10.5

export const MAX_SCORE = 20

export const GRADE_WEIGHTS = {
  practice: 0.2,
  task: 0.2,
  exam: 0.3,
  final: 0.3,
}

export const EVALUATION_TYPE_LABELS = {
  practice: 'Prácticas',
  task: 'Tareas',
  exam: 'Examen Parcial',
  final: 'Examen Final',
}

export const ROLES = ['admin', 'docente', 'estudiante']

export const ROLE_LABELS = {
  admin: 'Administrador',
  docente: 'Docente',
  estudiante: 'Estudiante',
}

export const USER_STATUS_LABELS = {
  active: 'Activo',
  inactive: 'Inactivo',
}

export const STUDENT_STATUS_LABELS = {
  active: 'Matriculado',
  inactive: 'Inactivo',
}

export const ATTENDANCE_STATUS = {
  present: { label: 'Presente', short: 'P', color: 'var(--accent-emerald)' },
  late: { label: 'Tarde', short: 'T', color: 'var(--accent-amber)' },
  absent: { label: 'Falta', short: 'F', color: 'var(--danger)' },
  excused: { label: 'Justificado', short: 'J', color: 'var(--info)' },
}

export const ATTENDANCE_STATUS_ORDER = ['present', 'late', 'absent', 'excused']

export const DEFAULT_STUDENT_GRADE = '8vo Semestre'
