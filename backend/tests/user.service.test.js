import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { UserService } from '../src/business/services/user.service.js'
import { userRepository } from '../src/data_access/repositories/user.repository.js'

const service = new UserService()
const conflict = { statusCode: 409, field: 'email' }

test('crear una cuenta con un correo de otro rol devuelve el conflicto de correo', async (context) => {
  context.mock.method(userRepository, 'findByEmail', async () => ({ _id: 'student', role: 'estudiante' }))
  const create = context.mock.method(userRepository, 'create', async () => {})
  await assert.rejects(service.createUser({
    name: 'Cuenta nueva', email: 'alumno@example.test', password: randomUUID(), role: 'admin',
  }), conflict)
  assert.equal(create.mock.callCount(), 0)
})

test('editar una cuenta permite conservar su correo y evita tomar el de otra cuenta', async (context) => {
  context.mock.method(userRepository, 'findByEmail', async () => ({ _id: 'owner' }))
  const update = context.mock.method(userRepository, 'update', async (_id, changes) => changes)

  assert.equal((await service.updateUser('owner', { email: 'propio@example.test' })).email, 'propio@example.test')
  await assert.rejects(service.updateUser('other', { email: 'propio@example.test' }), conflict)
  assert.equal(update.mock.callCount(), 1)
})

test('una colisión de correo al escribir conserva el mismo contrato de conflicto', async (context) => {
  context.mock.method(userRepository, 'findByEmail', async () => null)
  context.mock.method(userRepository, 'update', async () => {
    throw Object.assign(new Error('duplicate key'), { code: 11000, keyPattern: { email: 1 } })
  })
  await assert.rejects(service.updateUser('account', { email: 'ocupado@example.test' }), conflict)
})
