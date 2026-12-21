import { CONNECTION_EVENT, connectionError } from '../lib/connection.js'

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
  const { token, headers, signal, ...rest } = options
  const localToken = typeof window !== 'undefined' && path !== '/health' ? localStorage.getItem('auth_token') : null
  const activeToken = token || localToken
  const reportConnectionError = (status, cause) => {
    if (path !== '/health' && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CONNECTION_EVENT, { detail: status }))
    }
    return connectionError(status, cause)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    signal,
    headers: {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      ...headers,
    },
  }).catch((cause) => {
    if (signal?.aborted) throw cause
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    throw reportConnectionError(offline ? 'offline' : 'backend', cause)
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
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

export const api = {
  // Verificación de estado del servidor y arquitectura N-Capas
  health: (signal) => request('/health', { signal, cache: 'no-store' }),

  // Autenticación
  auth: {
    login: (credentials) =>
      request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),

    forgotPassword: (payload) =>
      request('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    resetPassword: (payload) =>
      request('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    recoverByIdentity: (payload) =>
      request('/api/auth/recover-by-identity', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    google: (payload) =>
      request('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    magicRequest: (payload) =>
      request('/api/auth/magic-link/request', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    magicConsume: (payload) =>
      request('/api/auth/magic-link/consume', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    me: (token) => request('/api/auth/me', { token }),
  },

  // Expediente del estudiante autenticado
  me: {
    profile: (token) => request('/api/me/profile', { token, cache: 'no-store' }),
    enrollmentCatalog: () => request('/api/me/enrollments', { cache: 'no-store' }),
    enroll: ({ courseId, period }) => request('/api/me/enrollments', {
      method: 'POST',
      body: JSON.stringify({ courseId, period }),
    }),
    grades: (token) => request('/api/me/grades', { token }),
    attendance: (token) => request('/api/me/attendance', { token }),
  },

  // Operaciones CRUD de recursos
  resources: {
    listAll: async (resource) => {
      const items = []
      const limit = 100
      let skip = 0
      while (true) {
        const { data, total } = await api.resources.list(resource, undefined, { limit, skip })
        items.push(...data)
        skip += data.length
        if (data.length === 0 || skip >= total) return items
      }
    },

    list: (resource, token, params) => {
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

      return request(`${endpoint}${qs}`, { token })
    },

    getById: (resource, id, token) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      return request(`${endpoint}/${id}`, { token })
    },

    create: (resource, data, token) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      return request(endpoint, {
        method: 'POST',
        body: JSON.stringify(data),
        token,
      })
    },

    update: (resource, id, data, token) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      return request(`${endpoint}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
        token,
      })
    },

    remove: (resource, id, token) => {
      const endpoint = resourceEndpoints[resource] || `/api/${resource}`
      return request(`${endpoint}/${id}`, {
        method: 'DELETE',
        token,
      })
    },
  },

  // Consultas académicas especializadas
  academic: {
    courseWorkspace: (courseId, period) =>
      request(`/api/academic/courses/${encodeURIComponent(courseId)}/workspace?${new URLSearchParams({ period })}`),

    courseReport: (courseId, period) =>
      request(`/api/academic/courses/${encodeURIComponent(courseId)}/report?${new URLSearchParams({ period })}`),

    subjectSummary: (subjectId, token) =>
      request(`/api/grades/summary?subjectId=${encodeURIComponent(subjectId)}`, { token }),

    createCourseEvaluation: (courseId, payload) =>
      request('/api/academic/courses/' + encodeURIComponent(courseId) + '/evaluations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    recordGrade: (payload, token) =>
      request('/api/grades', {
        method: 'POST',
        body: JSON.stringify(payload),
        token,
      }),

    evaluationsBySubject: (subjectId, token) =>
      request(`/api/academic/evaluations?subjectId=${encodeURIComponent(subjectId)}`, { token }),

    saveAttendanceSession: (payload, token) =>
      request('/api/student-attendance/session', {
        method: 'POST',
        body: JSON.stringify(payload),
        token,
      }),

    attendanceByCourseDate: (courseId, date, token) => {
      const query = new URLSearchParams({ courseId })
      if (date) query.set('date', date)
      return request(`/api/student-attendance?${query.toString()}`, { token })
    },
  },
}
