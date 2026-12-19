import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import jwt from 'jsonwebtoken'
import { OAuth2Client } from 'google-auth-library'
import express from 'express'
import { authRouter } from '../src/presentation/routes/auth.routes.js'
import { userRouter } from '../src/presentation/routes/user.routes.js'
import { globalErrorHandler } from '../src/cross_cutting/middlewares/error.middleware.js'
import { userRepository } from '../src/data_access/repositories/user.repository.js'
import { magicLoginTokenRepository } from '../src/data_access/repositories/magic-login-token.repository.js'

test('solo el administrador crea cuentas, y los accesos externos requieren una cuenta existente', async (t) => {
  const env = {
    NODE_ENV: 'test',
    JWT_SECRET: randomBytes(32).toString('hex'),
    GOOGLE_CLIENT_ID: 'prueba.apps.googleusercontent.com',
  }
  const original = Object.entries(env).map(([key]) => [key, process.env[key]])
  t.after(() => {
    for (const [key, value] of original) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
  Object.assign(process.env, env)

  const accounts = new Map()
  t.mock.method(userRepository, 'findByEmail', async (email) => accounts.get(email))
  const createAccount = t.mock.method(userRepository, 'create', async (data) => {
    const account = { _id: String(accounts.size + 1).padStart(24, '0'), ...data }
    accounts.set(data.email, account)
    return account
  })
  const createToken = t.mock.method(magicLoginTokenRepository, 'create')
  let externalEmail = 'pendiente@example.test'
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({ email: externalEmail, email_verified: true }),
  }))
  t.mock.method(magicLoginTokenRepository, 'consume', async () => ({
    email: externalEmail,
    expiresAt: new Date(Date.now() + 60_000),
  }))

  const app = express()
  app.use(express.json())
  app.use('/api/auth', authRouter)
  app.use('/api/users', userRouter)
  app.use(globalErrorHandler)
  const server = app.listen(0, '127.0.0.1')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject))
  const base = 'http://127.0.0.1:' + server.address().port + '/api'
  const post = (path, payload, role) => fetch(base + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(role && { Authorization: 'Bearer ' + jwt.sign({ role }, env.JWT_SECRET, { subject: '000000000000000000000101' }) }),
    },
    body: JSON.stringify(payload),
  })

  const pending = { name: 'Cuenta de prueba', email: externalEmail, password: randomBytes(12).toString('hex'), role: 'admin' }
  const google = { credential: 'credencial-de-google-de-prueba' }
  const link = { token: 'test'.repeat(16) }
  const registration = await post('/auth/register', pending)
  assert.equal(registration.status, 403)
  assert.equal((await registration.json()).error, 'Solicita una cuenta al administrador.')
  assert.equal((await post('/auth/google', google)).status, 403)
  assert.equal((await post('/auth/magic-link/request', { email: externalEmail })).status, 200)
  assert.equal((await post('/auth/magic-link/consume', link)).status, 403)
  assert.equal((await post('/users', pending)).status, 401)
  assert.equal((await post('/users', pending, 'docente')).status, 403)
  assert.equal((await post('/users', pending, 'estudiante')).status, 403)
  assert.equal(createToken.mock.callCount(), 0)
  assert.equal(createAccount.mock.callCount(), 0)

  for (const role of ['docente', 'estudiante']) {
    externalEmail = role + '@example.test'
    const response = await post('/users', { ...pending, email: externalEmail, role }, 'admin')
    assert.equal(response.status, 201)
    const { data } = await response.json()
    assert.equal(data.role, role)
    assert.equal('passwordHash' in data, false)
    for (const [path, payload] of [['/auth/google', google], ['/auth/magic-link/consume', link]]) {
      const login = await post(path, payload)
      assert.equal(login.status, 200)
      const { user } = await login.json()
      assert.equal(user.id, data._id)
      assert.equal(user.role, role)
    }
  }
  assert.equal(createAccount.mock.callCount(), 2)
})
