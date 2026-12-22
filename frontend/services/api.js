import { CONNECTION_EVENT, connectionError } from '../lib/connection.js'
import { createTabSessionId, getTabSessionId, saveTabSessionId } from '../lib/tab-session.js'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

const resourceEndpoints = {
  students: '/api/students',
  teachers: '/api/teachers',
  users: '/api/users',
  courses: '/api/academic/courses',
  evaluations: '/api/academic/evaluations',
  grades: '/api/grades',
  studentAttendance: '/api/student-attendance',
}

async function request(path, options = {}) {
  const { direct = false, sessionId = getTabSessionId(), signal, ...rest } = options
  if (!direct && !sessionId) {
    throw Object.assign(new Error('Inicia sesión para continuar.'), { status: 401 })
  }
  const url = direct ? API_BASE_URL + path : '/api/session/' + sessionId + path.slice('/api'.length)
  const reportConnectionError = (status, cause) => {
    if (path !== '/health' && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CONNECTION_EVENT, { detail: status }))
    }
    return connectionError(status, cause)
  }

  const response = await fetch(url, {
    ...rest,
    signal,
    headers: {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(!direct && rest.method && rest.method !== 'GET' ? { 'X-Kinetic-Request': '1' } : {}),
    },
  }).catch((cause) => {
    if (signal?.aborted) throw cause
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    throw reportConnectionError(offline ? 'offline' : 'backend', cause)
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 502 && data?.code === 'BACKEND_UNAVAILABLE') {
      throw reportConnectionError('backend')
    }
    if (response.status === 503 && data?.code === 'DATABASE_UNAVAILABLE') {
      throw reportConnectionError('database')
    }
    const error = new Error(data?.error || 'El servidor no pudo completar la solicitud.')
    error.status = response.status
    error.field = data?.field
    error.details = data?.details
    throw error
  }

  return data
}

async function signIn(path, payload) {
  const sessionId = createTabSessionId()
  await request(path, { method: 'POST', body: JSON.stringify(payload), sessionId })
  try {
    const { user } = await request('/api/auth/me', { sessionId, cache: 'no-store' })
    saveTabSessionId(sessionId)
    return { user }
  } catch (error) {
    if (error.status === 401) throw new Error('Permite las cookies de Kinetic para iniciar sesión.')
    throw error
  }
}

export const api = {
  // Verificación de estado del servidor y arquitectura N-Capas
  health: (signal) => request('/health', { direct: true, signal, cache: 'no-store' }),

  // Autenticación
  auth: {
    login: (credentials) => signIn('/api/auth/login', credentials),

    forgotPassword: (payload) =>
      request('/api/auth/forgot-password', {
        direct: true,
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    resetPassword: (payload) =>
      request('/api/auth/reset-password', {
        direct: true,
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    recoverByIdentity: (payload) =>
      request('/api/auth/recover-by-identity', {
        direct: true,
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    google: (payload) => signIn('/api/auth/google', payload),

    magicRequest: (payload) =>
      request('/api/auth/magic-link/request', {
        direct: true,
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    magicConsume: (payload) => signIn('/api/auth/magic-link/consume', payload),

    me: (signal) => request('/api/auth/me', { signal, cache: 'no-store' }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
  },

  // Expediente del estudiante autenticado
  me: {
    profile: () => request('/api/me/profile', { cache: 'no-store' }),
    enrollmentCatalog: () => request('/api/me/enrollments', { cache: 'no-store' }),
    enroll: ({ courseId, period }) => request('/api/me/enrollments', {
      method: 'POST',
      body: JSON.stringify({ courseId, period }),
    }),
    grades: () => request('/api/me/grades'),
    attendance: () => request('/api/me/attendance'),
  },

  // Operaciones CRUD de recursos
  resources: {
    listAll: async (resource) => {
      const items = []
      const limit = 100
      let skip = 0
      while (true) {
        const { data, total } = await api.resources.list(resource, { limit, skip })
        items.push(...data)
        skip += data.length
        if (data.length === 0 || skip >= total) return items
      }
    },

    list: (resource, params) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      const query = new URLSearchParams()
      if (params) {
        for (const [key, value] of Object.entries(params)) {
          if (value !== undefined && value !== null && value !== '') {
            query.set(key, String(value))
          }
        }
      }
      const qs = query.toString() ? `?${query.toString()}` : ''

      return request(`${endpoint}${qs}`)
    },

    getById: (resource, id) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      return request(`${endpoint}/${id}`)
    },

    create: (resource, data) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      return request(endpoint, {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },

    update: (resource, id, data) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      return request(`${endpoint}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      })
    },

    remove: (resource, id) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      return request(`${endpoint}/${id}`, {
        method: 'DELETE',
      })
    },
  },

  // Consultas académicas especializadas
  academic: {
    courseWorkspace: (courseId, period) =>
      request(`/api/academic/courses/${encodeURIComponent(courseId)}/workspace?${new URLSearchParams({ period })}`),

    courseReport: (courseId, period) =>
      request(`/api/academic/courses/${encodeURIComponent(courseId)}/report?${new URLSearchParams({ period })}`),

    subjectSummary: (subjectId) =>
      request(`/api/grades/summary?subjectId=${encodeURIComponent(subjectId)}`),

    createCourseEvaluation: (courseId, payload) =>
      request('/api/academic/courses/' + encodeURIComponent(courseId) + '/evaluations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    recordGrade: (payload) =>
      request('/api/grades', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    evaluationsBySubject: (subjectId) =>
      request(`/api/academic/evaluations?subjectId=${encodeURIComponent(subjectId)}`),

    saveAttendanceSession: (payload) =>
      request('/api/student-attendance/session', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    attendanceByCourseDate: (courseId, date) => {
      const query = new URLSearchParams({ courseId })
      if (date) query.set('date', date)
      return request(`/api/student-attendance?${query.toString()}`)
    },
  },
}
