import test from 'node:test'
import assert from 'node:assert/strict'
import { healthConnectionStatus } from '../lib/connection.js'
import { api } from '../services/api.js'

test('el estado de salud distingue una API operativa de una base desconectada', () => {
  assert.equal(healthConnectionStatus({ status: 'ok', database: { connected: true } }), 'ready')
  assert.equal(healthConnectionStatus({ status: 'degraded', database: { connected: false } }), 'database')
  assert.equal(healthConnectionStatus({ status: 'ok' }), 'backend')
  assert.equal(healthConnectionStatus(null), 'backend')
})

test('una API inaccesible con la red activa se identifica como backend no disponible', async (context) => {
  context.mock.method(globalThis, 'fetch', async () => { throw new TypeError('fetch failed') })
  await assert.rejects(api.auth.me(), { connectionStatus: 'backend' })
})

test('una respuesta 503 de MongoDB se identifica como desconexión de base de datos', async (context) => {
  context.mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify({ code: 'DATABASE_UNAVAILABLE' }), { status: 503 })
  )
  await assert.rejects(api.auth.me(), { connectionStatus: 'database' })
})

test('la lectura de salud evita la caché y las cabeceras de autenticación', async (context) => {
  let options
  context.mock.method(globalThis, 'fetch', async (_url, requestOptions) => {
    options = requestOptions
    return new Response(JSON.stringify({ status: 'ok', database: { connected: true } }))
  })
  const controller = new AbortController()
  assert.equal(healthConnectionStatus(await api.health(controller.signal)), 'ready')
  assert.equal(options.cache, 'no-store')
  assert.equal(options.signal, controller.signal)
  assert.deepEqual(options.headers, {})
})
