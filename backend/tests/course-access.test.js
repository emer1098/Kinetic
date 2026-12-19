import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import express from 'express'
import { academicRouter } from '../src/presentation/routes/academic.routes.js'
import { gradeRouter } from '../src/presentation/routes/grade.routes.js'
import { studentAttendanceRouter } from '../src/presentation/routes/student-attendance.routes.js'
import { studentRouter } from '../src/presentation/routes/student.routes.js'
import { teacherRouter } from '../src/presentation/routes/teacher.routes.js'
import { globalErrorHandler } from '../src/cross_cutting/middlewares/error.middleware.js'
import { userRepository } from '../src/data_access/repositories/user.repository.js'
import { teacherRepository } from '../src/data_access/repositories/teacher.repository.js'
import { studentRepository } from '../src/data_access/repositories/student.repository.js'
import {
  courseRepository,
  enrollmentRepository,
  evaluationRepository,
  gradeRepository,
  studentAttendanceRepository,
  subjectRepository,
} from '../src/data_access/repositories/academic.repository.js'

test('el administrador gestiona cursos y consulta notas y el docente registra notas y asistencia de sus cursos', async (t) => {
  const accountId = '000000000000000000000001'
  const teacherId = '000000000000000000000002'
  const courseId = '000000000000000000000003'
  const otherCourseId = '000000000000000000000004'
  const directCourseId = '000000000000000000000009'
  const studentId = '000000000000000000000005'
  const otherStudentId = '000000000000000000000006'
  const evaluationId = '000000000000000000000007'
  const subjectId = '000000000000000000000008'
  const period = '2026-II'
  const jwtSecret = randomBytes(32).toString('hex')
  const originalSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = jwtSecret
  t.after(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  const course = { _id: courseId, name: 'Electrónica', teacherId }
  const otherCourse = { _id: otherCourseId, name: 'Matemática' }
  const directCourse = { _id: directCourseId, name: 'Inglés', teacherUserId: accountId }
  const subject = { _id: subjectId, courseId }
  const storedGrades = t.mock.method(gradeRepository, 'upsertByStudentAndEvaluation', async (_student, _evaluation, data) => data)
  let teacherActive = true
  t.mock.method(userRepository, 'findById', async (id) => (
    id === accountId ? { role: 'docente', status: teacherActive ? 'active' : 'inactive' } : null
  ))
  t.mock.method(teacherRepository, 'findAll', async ({ userId, status }) => {
    assert.deepEqual(status, { $ne: 'inactive' })
    return userId === accountId ? [{ _id: teacherId }] : []
  })
  const allCourses = [course, directCourse, otherCourse]
  function matchingCourses(filter) {
    if (!filter.$or) return allCourses
    return allCourses.filter((item) => filter.$or.some((condition) => (
      condition.teacherId
        ? !item.teacherUserId && condition.teacherId.$in.includes(item.teacherId)
        : item.teacherUserId === condition.teacherUserId
    )))
  }
  t.mock.method(courseRepository, 'findById', async (id) => allCourses.find(({ _id }) => _id === id))
  t.mock.method(courseRepository, 'findAll', async (filter) => matchingCourses(filter))
  t.mock.method(courseRepository, 'count', async (filter) => matchingCourses(filter).length)
  t.mock.method(courseRepository, 'findOne', async (filter) => matchingCourses(filter).find(({ _id }) => _id === filter._id))
  const createCourse = t.mock.method(courseRepository, 'create', async (data) => {
    const inserted = { _id: '000000000000000000000011', ...data }
    allCourses.push(inserted)
    return inserted
  })
  const updateCourse = t.mock.method(courseRepository, 'update', async (id, update) => {
    const stored = allCourses.find(({ _id }) => _id === id)
    if (!stored) return null
    Object.assign(stored, update.$set)
    if (update.$unset?.teacherId) delete stored.teacherId
    return stored
  })
  const evaluation = { _id: evaluationId, subjectId, weight: 1 }
  t.mock.method(evaluationRepository, 'findById', async () => evaluation)
  t.mock.method(evaluationRepository, 'findBySubjects', async () => [evaluation])
  t.mock.method(evaluationRepository, 'findBySubject', async () => [evaluation])
  t.mock.method(gradeRepository, 'findByEvaluationIds', async () => [{ studentId, evaluationId, score: 0 }])
  const attendance = t.mock.method(studentAttendanceRepository, 'findByCourse', async () => [{ studentId, status: 'present', date: '2026-12-18' }])
  const recordedSessions = t.mock.method(studentAttendanceRepository, 'upsertSession', async () => {})
  t.mock.method(subjectRepository, 'findById', async () => subject)
  t.mock.method(subjectRepository, 'findAll', async (filter) => (
    filter.courseId === courseId && (!filter._id || filter._id === subjectId) ? [subject] : []
  ))
  const preparedSubject = { _id: '000000000000000000000010', courseId: directCourseId, name: 'Inglés' }
  const prepareSubject = t.mock.method(subjectRepository, 'findOrCreateForCourse', async () => preparedSubject)
  const saveEvaluation = t.mock.method(evaluationRepository, 'findOrCreate', async (_id, data) => ({ _id, ...data }))
  t.mock.method(enrollmentRepository, 'findByCourse', async () => [{ studentId }])
  t.mock.method(studentRepository, 'findByIds', async () => [{ _id: studentId, code: '00042', name: 'Juana Pérez' }])
  t.mock.method(enrollmentRepository, 'findOne', async (filter) => (
    filter.courseId === courseId && filter.studentId === studentId && filter.period === period ? { studentId } : null
  ))

  const app = express()
  app.use(express.json())
  app.use('/api/academic', academicRouter)
  app.use('/api/grades', gradeRouter)
  app.use('/api/student-attendance', studentAttendanceRouter)
  app.use('/api/students', studentRouter)
  app.use('/api/teachers', teacherRouter)
  app.use(globalErrorHandler)
  const server = app.listen(0, '127.0.0.1')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject))
  const base = 'http://127.0.0.1:' + server.address().port
  const request = (role, path, method = 'GET', body) => fetch(base + '/api' + path, {
    method,
    headers: { Authorization: 'Bearer ' + jwt.sign({ role }, jwtSecret, { subject: accountId }), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })

  const adminCourses = await request('admin', '/academic/courses')
  assert.equal((await adminCourses.json()).total, 3)
  const teacherCourses = await request('docente', '/academic/courses')
  assert.deepEqual((await teacherCourses.json()).data, [course, directCourse])
  assert.equal((await request('docente', '/students')).status, 403)
  assert.equal((await request('docente', '/teachers')).status, 403)
  assert.equal((await request('admin', '/academic/enrollments', 'POST', { courseId, studentId, period })).status, 404)
  assert.equal((await request('admin', '/academic/evaluations', 'POST', { subjectId, title: 'Examen', weight: 1 })).status, 404)
  assert.equal((await request('estudiante', '/academic/courses')).status, 403)
  assert.equal((await request('docente', '/academic/courses/' + courseId + '/workspace?period=' + period)).status, 200)
  assert.equal((await request('docente', '/academic/courses/' + otherCourseId + '/report?period=' + period)).status, 403)
  const createEvaluationPath = (id) => '/academic/courses/' + id + '/evaluations'
  const firstEvaluation = { title: 'Examen oral', weight: 1 }
  assert.equal((await request('admin', createEvaluationPath(directCourseId), 'POST', firstEvaluation)).status, 403)
  assert.equal((await request('docente', createEvaluationPath(otherCourseId), 'POST', firstEvaluation)).status, 403)
  assert.equal((await request('docente', createEvaluationPath(directCourseId), 'POST', { ...firstEvaluation, subjectId })).status, 400)
  assert.equal(prepareSubject.mock.callCount(), 0)
  assert.equal(saveEvaluation.mock.callCount(), 0)
  const created = await request('docente', createEvaluationPath(directCourseId), 'POST', firstEvaluation)
  assert.equal(created.status, 201)
  assert.equal((await created.json()).data.subjectId, preparedSubject._id)
  assert.equal(prepareSubject.mock.calls[0].arguments[0]._id, directCourseId)
  const repeated = await request('docente', createEvaluationPath(directCourseId), 'POST', firstEvaluation)
  assert.equal(repeated.status, 201)
  assert.equal(saveEvaluation.mock.calls[0].arguments[0], saveEvaluation.mock.calls[1].arguments[0])
  const adminReport = await request('admin', '/academic/courses/' + courseId + '/report?period=' + period)
  assert.equal(adminReport.status, 200)
  const reportData = (await adminReport.json()).data
  assert.equal(reportData.grades[0].score, 0)
  assert.equal('attendance' in reportData, false)
  assert.equal(attendance.mock.callCount(), 0)
  const teacherReport = await request('docente', '/academic/courses/' + courseId + '/report?period=' + period)
  assert.equal((await teacherReport.json()).data.attendance.length, 1)
  assert.equal((await request('admin', '/grades/summary?subjectId=' + subjectId)).status, 200)
  const grade = { studentId, evaluationId, score: 0, period }
  assert.equal((await request('admin', '/grades', 'POST', grade)).status, 403)
  assert.equal((await request('docente', '/grades', 'POST', { ...grade, studentId: otherStudentId })).status, 403)
  assert.equal((await request('docente', '/grades', 'POST', grade)).status, 201)
  assert.equal(storedGrades.mock.callCount(), 1)
  assert.equal(storedGrades.mock.calls[0].arguments[2].score, 0)
  const session = { courseId, period, date: '2026-12-18', sessionNumber: 1, marks: [{ studentId, status: 'present' }] }
  assert.equal((await request('admin', '/student-attendance?courseId=' + courseId)).status, 403)
  assert.equal((await request('admin', '/student-attendance/session', 'POST', session)).status, 403)
  assert.equal((await request('docente', '/student-attendance/session', 'POST', { ...session, courseId: otherCourseId })).status, 403)
  assert.equal((await request('docente', '/student-attendance/session', 'POST', session)).status, 201)
  assert.equal(recordedSessions.mock.callCount(), 1)
  assert.equal((await request('docente', '/academic/courses/' + directCourseId + '/workspace?period=' + period)).status, 200)

  const newCourse = { name: 'Estadística', grade: '3.er semestre' }
  const editPath = '/academic/courses/' + courseId
  assert.equal((await request('docente', '/academic/courses', 'POST', newCourse)).status, 403)
  assert.equal((await request('estudiante', '/academic/courses', 'POST', newCourse)).status, 403)
  assert.equal((await request('docente', editPath, 'PATCH', newCourse)).status, 403)
  assert.equal((await request('admin', '/academic/courses', 'POST', { name: ' ' })).status, 400)
  assert.equal((await request('admin', '/academic/courses', 'POST', { ...newCourse, teacherUserId: otherStudentId })).status, 400)
  assert.equal(createCourse.mock.callCount(), 0)

  const newCourseResponse = await request('admin', '/academic/courses', 'POST', newCourse)
  assert.equal(newCourseResponse.status, 201)
  const { data: storedCourse } = await newCourseResponse.json()
  const newCoursePath = '/academic/courses/' + storedCourse._id
  assert.equal((await request('docente', newCoursePath + '/workspace?period=' + period)).status, 403)
  assert.equal((await request('admin', newCoursePath, 'PATCH', { teacherUserId: accountId })).status, 200)
  assert.equal((await request('docente', newCoursePath + '/workspace?period=' + period)).status, 200)

  const renamed = await request('admin', editPath, 'PATCH', { name: 'Electrónica aplicada' })
  assert.equal(renamed.status, 200)
  assert.equal((await renamed.json()).data.teacherId, teacherId)
  const unassigned = await request('admin', editPath, 'PATCH', { teacherUserId: null })
  assert.equal(unassigned.status, 200)
  const { data: unassignedCourse } = await unassigned.json()
  assert.equal(unassignedCourse._id, courseId)
  assert.equal(unassignedCourse.teacherId, undefined)
  assert.equal((await request('docente', editPath + '/workspace?period=' + period)).status, 403)
  assert.equal((await request('admin', '/academic/courses/' + otherStudentId, 'PATCH', newCourse)).status, 404)
  assert.equal(updateCourse.mock.callCount(), 4)

  teacherActive = false
  assert.equal((await request('admin', newCoursePath, 'PATCH', { teacherUserId: accountId })).status, 400)
  assert.equal((await request('docente', '/academic/courses')).status, 403)
})
