import assert from 'node:assert/strict'
import test from 'node:test'

test('producción bloquea la recuperación sin verificación y evita generar enlaces sin correo configurado', async (t) => {
  const keys = ['NODE_ENV', 'SMTP_USER', 'SMTP_PASS']
  const original = keys.map((key) => [key, process.env[key]])
  t.after(() => {
    for (const [key, value] of original) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
  process.env.NODE_ENV = 'production'
  delete process.env.SMTP_USER
  delete process.env.SMTP_PASS

  const { AuthService } = await import('../src/business/services/auth.service.js')
  const { userRepository } = await import('../src/data_access/repositories/user.repository.js')
  const { magicLoginTokenRepository } = await import('../src/data_access/repositories/magic-login-token.repository.js')
  const lookup = t.mock.method(userRepository, 'findByEmail')
  const createToken = t.mock.method(magicLoginTokenRepository, 'create')
  const auth = new AuthService()

  await assert.rejects(auth.recoverByIdentity(), { statusCode: 403 })
  await assert.rejects(auth.forgotPassword('demo@example.test'), { statusCode: 503 })
  await assert.rejects(auth.requestMagicLink('demo@example.test'), { statusCode: 503 })
  assert.equal(lookup.mock.callCount(), 0)
  assert.equal(createToken.mock.callCount(), 0)
})
