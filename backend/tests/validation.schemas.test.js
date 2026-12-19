import test from 'node:test'
import assert from 'node:assert/strict'

import {
  userDto,
  loginDto,
  gradeDto,
  studentAttendanceDto,
  mongoIdDto,
} from '../src/cross_cutting/dtos/validation.schemas.js'

const VALID_ID = '507f1f77bcf86cd799439011'
const MOCK_PASSWORD = process.env.MOCK_PASSWORD || '123456'

test('userDto valida correo y longitud de contraseña', () => {
  assert.equal(userDto.safeParse({ name: 'Ana', role: 'docente', email: 'ana@edu.com', password: MOCK_PASSWORD }).success, true)
  assert.equal(userDto.safeParse({ name: 'Ana', role: 'docente', email: 'no-es-correo', password: MOCK_PASSWORD }).success, false)
  assert.equal(userDto.safeParse({ name: 'Ana', role: 'docente', email: 'ana@edu.com', password: '123' }).success, false)
})

test('loginDto exige credenciales válidas', () => {
  assert.equal(loginDto.safeParse({ email: 'ana@edu.com', password: 'x' }).success, true)
  assert.equal(loginDto.safeParse({ email: '', password: 'x' }).success, false)
})

test('gradeDto restringe la calificación al rango 0-20', () => {
  const base = { studentId: VALID_ID, evaluationId: VALID_ID }
  assert.equal(gradeDto.safeParse({ ...base, score: 15 }).success, true)
  assert.equal(gradeDto.safeParse({ ...base, score: 21 }).success, false)
  assert.equal(gradeDto.safeParse({ ...base, score: -1 }).success, false)
})

test('studentAttendanceDto admite los cuatro estados de asistencia', () => {
  const base = { studentId: VALID_ID, courseId: VALID_ID, date: '2026-08-18' }
  for (const status of ['present', 'late', 'absent', 'excused']) {
    assert.equal(studentAttendanceDto.safeParse({ ...base, status }).success, true)
  }
  assert.equal(studentAttendanceDto.safeParse({ ...base, status: 'desconocido' }).success, false)
})

test('mongoIdDto rechaza identificadores con formato inválido', () => {
  assert.equal(mongoIdDto.safeParse(VALID_ID).success, true)
  assert.equal(mongoIdDto.safeParse('123').success, false)
})
