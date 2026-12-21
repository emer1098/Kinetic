import assert from 'node:assert/strict'
import test from 'node:test'
import { clearLegacySharedSession, clearTabSessionId, getTabSessionId } from '../lib/tab-session.js'
import { api } from '../services/api.js'

function storage(entries) {
  const contents = new Map(entries)
  return {
    getItem: (key) => contents.get(key) ?? null,
    setItem: (key, value) => contents.set(key, value),
    removeItem: (key) => contents.delete(key),
  }
}

test('cada inicio de sesión y cierre usa una ruta de cookie propia y deja el token fuera del almacenamiento web', async (t) => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  t.after(() => {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow)
    else delete globalThis.window
  })

  const shared = storage([['auth_token', 'sesion-anterior'], ['auth_user', '{}'], ['theme', 'dark']])
  const teacherTab = { localStorage: shared, sessionStorage: storage([['kinetic.authToken', 'anterior']]) }
  const studentTab = { localStorage: shared, sessionStorage: storage() }
  const openTab = (tab) => Object.defineProperty(globalThis, 'window', { configurable: true, value: tab })
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, options })
    return new Response(JSON.stringify({ user: { role: 'estudiante' } }), { status: 200 })
  })

  openTab(teacherTab)
  await assert.rejects(api.auth.me(), { status: 401 })
  clearLegacySharedSession()
  assert.equal(shared.getItem('auth_token'), null)
  assert.equal(shared.getItem('auth_user'), null)
  assert.equal(shared.getItem('theme'), 'dark')
  assert.equal(teacherTab.sessionStorage.getItem('kinetic.authToken'), null)
  await api.auth.login({ email: 'docente@example.test', password: 'solo-prueba' })
  const teacher = getTabSessionId()
  assert.match(teacher, /^[a-f0-9]{32}$/)

  openTab(studentTab)
  await api.auth.google({ credential: 'solo-prueba' })
  const student = getTabSessionId()
  assert.notEqual(teacher, student)
  await api.me.profile()

  openTab(teacherTab)
  await api.academic.courseWorkspace('curso', '2026-II')
  await api.auth.logout()
  clearTabSessionId()
  await assert.rejects(api.auth.me(), { status: 401 })

  openTab(studentTab)
  await api.me.enrollmentCatalog()
  assert.equal(getTabSessionId(), student)
  assert.deepEqual(requests.map(({ url }) => url), [
    `/api/session/${teacher}/auth/login`,
    `/api/session/${teacher}/auth/me`,
    `/api/session/${student}/auth/google`,
    `/api/session/${student}/auth/me`,
    `/api/session/${student}/me/profile`,
    `/api/session/${teacher}/academic/courses/curso/workspace?period=2026-II`,
    `/api/session/${teacher}/auth/logout`,
    `/api/session/${student}/me/enrollments`,
  ])
  for (const { options } of requests) {
    assert.equal(options.headers.Authorization, undefined)
    if (options.method === 'POST') assert.equal(options.headers['X-Kinetic-Request'], '1')
  }

  t.mock.method(globalThis, 'fetch', async (url) => url.endsWith('/auth/me')
    ? new Response('{}', { status: 401 })
    : new Response('{}', { status: 200 }))
  await assert.rejects(api.auth.magicConsume({ token: 'solo-prueba' }), /Permite las cookies/)
  assert.equal(getTabSessionId(), student)
})
