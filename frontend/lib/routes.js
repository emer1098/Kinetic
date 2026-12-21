export const SECTIONS = [
  { id: 'my-record', slug: 'mi-expediente', label: 'Mi expediente', roles: ['estudiante'] },
  { id: 'enrollment', slug: 'matricula', label: 'Matrícula', roles: ['estudiante'] },
  { id: 'dashboard', slug: 'panel', label: 'Panel', roles: ['admin', 'docente'] },
  { id: 'courses', slug: 'cursos', label: 'Cursos', roles: ['admin'] },
  { id: 'attendance', slug: 'asistencia', label: 'Asistencia', roles: ['docente'] },
  { id: 'grades', slug: 'calificaciones', label: 'Calificaciones', roles: ['admin', 'docente'] },
  { id: 'reports', slug: 'reportes', label: 'Reportes', roles: ['admin', 'docente'] },
  { id: 'user-management', slug: 'usuarios', label: 'Usuarios', roles: ['admin'] },
]

export const DEFAULT_SECTION = 'dashboard'
export const DEFAULT_PATH = '/panel'
export const STUDENT_DEFAULT_PATH = '/mi-expediente'

export const getSectionBySlug = (slug) => SECTIONS.find((section) => section.slug === slug) || null

export const getSectionById = (id) => SECTIONS.find((section) => section.id === id) || null

export const getSectionPath = (id, context = {}) => {
  const section = getSectionById(id)
  if (!section) return DEFAULT_PATH
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(context)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, value)
  }
  const query = params.toString()
  return `/${section.slug}${query ? `?${query}` : ''}`
}

export const COURSE_SECTIONS = ['attendance', 'grades', 'reports']

export const getSectionsForRole = (role) =>
  SECTIONS.filter((section) => !section.roles || section.roles.includes(role))

export const isSectionAllowed = (id, role) => {
  const section = getSectionById(id)
  return Boolean(section) && (!section.roles || section.roles.includes(role))
}

export const getDefaultPath = (role) =>
  role === 'estudiante' ? STUDENT_DEFAULT_PATH : DEFAULT_PATH
