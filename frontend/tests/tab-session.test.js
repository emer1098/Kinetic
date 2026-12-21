import assert from 'node:assert/strict'
import test from 'node:test'
import { clearLegacySharedSession, clearTabSessionToken, saveTabSessionToken } from '../lib/tab-session.js'
import { api } from '../services/api.js'

function storage(entries) {
  const contents = new Map(entries)
  return {
    getItem: (key) => contents.get(key) ?? null,
    setItem: (key, value) => contents.set(key, value),
    removeItem: (key) => contents.delete(key),
  }
}

test('los inicios de sesión y los cierres en pestañas distintas usan solo el token de cada pestaña', async (t) => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  t.after(() => {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow)
    else delete globalThis.window
  })

  const shared = storage([['auth_token', 'sesion-anterior'], ['auth_user', '{}'], ['theme', 'dark']])
  const teacherTab = { localStorage: shared, sessionStorage: storage() }
  const studentTab = { localStorage: shared, sessionStorage: storage() }
  const openTab = (tab) => Object.defineProperty(globalThis, 'window', { configurable: true, value: tab })
  const usedTokens = []
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    usedTokens.push(options.headers.Authorization)
    return new Response('{}', { status: 200 })
  })

  openTab(teacherTab)
  await api.auth.me()
  clearLegacySharedSession()
  assert.equal(shared.getItem('auth_token'), null)
  assert.equal(shared.getItem('auth_user'), null)
  assert.equal(shared.getItem('theme'), 'dark')
  saveTabSessionToken('sesion-docente')
  await api.academic.courseWorkspace('curso', '2026-II')

  openTab(studentTab)
  saveTabSessionToken('sesion-estudiante')
  await api.me.profile()

  openTab(teacherTab)
  await api.auth.me()
  clearTabSessionToken()
  await api.auth.me()

  openTab(studentTab)
  await api.me.enrollmentCatalog()

  assert.deepEqual(usedTokens, [
    undefined,
    'Bearer sesion-docente',
    'Bearer sesion-estudiante',
    'Bearer sesion-docente',
    undefined,
    'Bearer sesion-estudiante',
  ])
})
