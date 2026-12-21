import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import express from 'express'
import jwt from 'jsonwebtoken'
import { ACADEMIC_PERIOD } from '../src/cross_cutting/config/academic-period.js'
import { globalErrorHandler } from '../src/cross_cutting/middlewares/error.middleware.js'
import { courseRepository, enrollmentRepository, subjectRepository } from '../src/data_access/repositories/academic.repository.js'
import { studentRepository } from '../src/data_access/repositories/student.repository.js'
import { teacherRepository } from '../src/data_access/repositories/teacher.repository.js'
import { userRepository } from '../src/data_access/repositories/user.repository.js'
import { academicRouter } from '../src/presentation/routes/academic.routes.js'
import { meRouter } from '../src/presentation/routes/me.routes.js'

test('el estudiante confirma su matrícula vigente una sola vez y el docente ve al estudiante en el curso', async (t) => {
  const studentId = '000000000000000000000001'
  const accountId = '000000000000000000000002'
  const teacherId = '000000000000000000000003'
  const courseId = '000000000000000000000004'
  const unknownId = '000000000000000000000005'
  const otherStudentId = '000000000000000000000006'
  const course = { _id: courseId, name: 'Estadística', teacherUserId: teacherId }
  const student = { _id: studentId, name: 'Estudiante', status: 'active' }
  const previousPeriod = '2025-II'
  const enrollments = [
    { studentId, courseId, period: previousPeriod },
    { studentId: otherStudentId, courseId, period: ACADEMIC_PERIOD },
  ]
  const jwtSecret = randomBytes(32).toString('hex')
  const savedSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = jwtSecret
  t.after(() => {
    if (savedSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = savedSecret
  })

  let accountStatus = 'active'
  t.mock.method(userRepository, 'findById', async (id) => (
    id === teacherId ? { role: 'docente', status: 'active' } : { role: 'estudiante', status: accountStatus }
  ))
  t.mock.method(studentRepository, 'findByUserId', async (id) => {
    assert.equal(id, accountId)
    return student
  })
  t.mock.method(studentRepository, 'findByIds', async (ids) => [student].filter(({ _id }) => ids.includes(_id)))
  t.mock.method(teacherRepository, 'findAll', async () => [])
  t.mock.method(subjectRepository, 'findAll', async () => [])
  t.mock.method(courseRepository, 'findAll', async () => [course])
  t.mock.method(courseRepository, 'findById', async (id) => id === courseId ? course : null)
  t.mock.method(courseRepository, 'findByIds', async (ids) => ids.includes(courseId) ? [course] : [])
  t.mock.method(courseRepository, 'findOne', async ({ _id, $or }) => (
    _id === courseId && $or.some((filter) => filter.teacherUserId === teacherId) ? course : null
  ))
  const findEnrollment = (studentId, courseId, period) => enrollments.find((item) => (
    item.studentId === studentId && item.courseId === courseId && item.period === period
  ))
  t.mock.method(enrollmentRepository, 'findByStudentCoursePeriod', async (...fields) => findEnrollment(...fields))
  t.mock.method(enrollmentRepository, 'create', async (data) => {
    if (findEnrollment(data.studentId, data.courseId, data.period)) throw Object.assign(new Error('Duplicado'), { code: 11000 })
    enrollments.push(data)
    return data
  })
  t.mock.method(enrollmentRepository, 'findByStudent', async (id, period) => (
    enrollments.filter((item) => item.studentId === id && (!period || item.period === period))
  ))
  t.mock.method(enrollmentRepository, 'findByCourse', async (id, period) => (
    enrollments.filter((item) => item.courseId === id && item.period === period)
  ))

  const app = express()
  app.use(express.json())
  app.use('/me', meRouter)
  app.use('/academic', academicRouter)
  app.use(globalErrorHandler)
  const server = app.listen(0, '127.0.0.1')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject))

  const request = (path, role, payload) => fetch('http://127.0.0.1:' + server.address().port + path, {
    method: payload ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(role && { Authorization: 'Bearer ' + jwt.sign({ role }, jwtSecret, { subject: role === 'docente' ? teacherId : accountId }) }),
    },
    body: payload ? JSON.stringify(payload) : undefined,
  })
  const url = '/me/enrollments'
  const enrollment = { courseId, period: ACADEMIC_PERIOD }
  const catalog = await (await request(url, 'estudiante')).json()
  assert.equal(catalog.period, ACADEMIC_PERIOD)
  assert.deepEqual(catalog.courses, [{ id: courseId, name: 'Estadística', enrolled: false }])
  assert.equal((await request(url, null, enrollment)).status, 401)
  assert.equal((await request(url, 'admin', enrollment)).status, 403)
  assert.equal((await request(url, 'docente', enrollment)).status, 403)
  assert.equal((await request(url, 'estudiante', { ...enrollment, studentId: otherStudentId })).status, 400)
  assert.equal((await request(url, 'estudiante', { ...enrollment, period: previousPeriod })).status, 409)
  assert.equal((await request(url, 'estudiante', { ...enrollment, courseId: unknownId })).status, 404)

  student.status = 'inactive'
  assert.equal((await request(url, 'estudiante', enrollment)).status, 403)
  student.status = 'active'
  accountStatus = 'inactive'
  assert.equal((await request(url, 'estudiante', enrollment)).status, 403)
  accountStatus = 'active'
  assert.equal(enrollments.length, 2)

  const results = await Promise.all([request(url, 'estudiante', enrollment), request(url, 'estudiante', enrollment)])
  assert.deepEqual(results.map(({ status }) => status).sort(), [200, 201])
  assert.equal(enrollments.length, 3)
  assert.equal((await (await request(url, 'estudiante')).json()).courses[0].enrolled, true)

  const profile = await (await request('/me/profile', 'estudiante')).json()
  assert.deepEqual(profile.enrollments.map(({ period }) => period).sort(), [previousPeriod, ACADEMIC_PERIOD])
  assert.equal(profile.enrollments[1].course.name, course.name)
  const workspace = await (await request('/academic/courses/' + courseId + '/workspace', 'docente')).json()
  assert.equal(workspace.data.period, ACADEMIC_PERIOD)
  assert.deepEqual(workspace.data.roster.map(({ _id }) => _id), [studentId])
})
