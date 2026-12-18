import { existsSync } from 'node:fs'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'
import bcrypt from 'bcryptjs'
import { connectDB, disconnectDB } from '../connection.js'
import { User } from '../models/User.js'
import { Student } from '../models/Student.js'
import { Teacher } from '../models/Teacher.js'
import { Course } from '../models/Course.js'
import { Subject } from '../models/Subject.js'
import { Enrollment } from '../models/Enrollment.js'
import { Evaluation } from '../models/Evaluation.js'
import { Grade } from '../models/Grade.js'
import { Attendance } from '../models/Attendance.js'
import { StudentAttendance } from '../models/StudentAttendance.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const envFile = resolve(__dirname, '../../backend/.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)

const ACADEMIC_PERIOD = '2026-II'

async function runSeed() {
  try {
    console.log('[Seed] Conectando a MongoDB...')
    await connectDB('mongodb://127.0.0.1:27017/kinetic_demo')

    // 1. Usuarios (admin + docente titular)
    const accounts = [
      { name: 'Administrador del Sistema', email: 'admin@educontrol.edu', role: 'admin', passwordVariable: 'SEED_ADMIN_PASSWORD' },
      { name: 'Ing. Emerson Alvarado', email: 'docente@educontrol.edu', role: 'docente', passwordVariable: 'SEED_DEFAULT_PASSWORD' },
    ]
    const existing = await Promise.all(accounts.map(({ email }) => User.findOne({ email })))
    const passwordsNeeded = accounts.filter((acc, index) => !existing[index] && !process.env[acc.passwordVariable])
    if (passwordsNeeded.length) {
      throw new Error('Define ' + passwordsNeeded.map(({ passwordVariable }) => passwordVariable).join(' y ') + ' para crear las cuentas de ejemplo.')
    }
    for (const [index, acc] of accounts.entries()) {
      const exists = existing[index]
      if (!exists) {
        await User.create({
          name: acc.name,
          email: acc.email,
          passwordHash: await bcrypt.hash(process.env[acc.passwordVariable], 12),
          role: acc.role,
          status: 'active',
        })
        console.log(`[Seed] Usuario creado: ${acc.email}`)
      } else if (!exists.status) {
        exists.status = 'active'
        await exists.save()
        console.log(`[Seed] Estado normalizado: ${acc.email}`)
      }
    }

    // 2. Docentes
    const teachersData = [
      { code: 'DOC-001', name: 'Ing. Emerson Alvarado', specialty: 'Comercio Electrónico & Web' },
      { code: 'DOC-002', name: 'Mg. Roberto Gómez', specialty: 'Bases de Datos & Arquitectura' },
      { code: 'DOC-003', name: 'Dra. Elena Ramos', specialty: 'Ingeniería de Software' },
      { code: 'DOC-004', name: 'Lic. Patricia Silva', specialty: 'Sistemas Distribuidos' },
    ]
    for (const t of teachersData) {
      await Teacher.findOneAndUpdate({ code: t.code }, t, { upsert: true, returnDocument: 'after' })
    }
    const demoTeacherAccount = await User.findOne({ email: 'docente@educontrol.edu', role: 'docente' })
    if (demoTeacherAccount) {
      await Teacher.updateOne({ code: 'DOC-001', userId: null }, { $set: { userId: demoTeacherAccount._id } })
    }
    const teachers = await Teacher.find().sort({ code: 1 })
    console.log(`[Seed] Docentes registrados: ${teachers.length}`)

    // 3. Cursos
    const coursesData = [
      { name: 'Comercio Electrónico', grade: '8vo Semestre', teacher: 'DOC-001' },
      { name: 'Desarrollo de Aplicaciones Web', grade: '8vo Semestre', teacher: 'DOC-001' },
      { name: 'Bases de Datos Distribuidas', grade: '7mo Semestre', teacher: 'DOC-002' },
      { name: 'Arquitectura de Software', grade: '8vo Semestre', teacher: 'DOC-003' },
    ]
    for (const c of coursesData) {
      const teacher = teachers.find((t) => t.code === c.teacher)
      await Course.findOneAndUpdate(
        { name: c.name },
        { name: c.name, grade: c.grade, teacherId: teacher?._id },
        { upsert: true, returnDocument: 'after' }
      )
    }
    const courses = await Course.find()
    console.log(`[Seed] Cursos registrados: ${courses.length}`)

    // 4. Asignaturas por curso
    const subjectsData = [
      { code: 'CE-801', name: 'Fundamentos de Comercio Electrónico', course: 'Comercio Electrónico' },
      { code: 'CE-802', name: 'Pasarelas de Pago y Seguridad', course: 'Comercio Electrónico' },
      { code: 'WEB-801', name: 'Desarrollo Fullstack MERN', course: 'Desarrollo de Aplicaciones Web' },
      { code: 'BD-701', name: 'Bases de Datos NoSQL', course: 'Bases de Datos Distribuidas' },
      { code: 'ARQ-801', name: 'Arquitectura de Software', course: 'Arquitectura de Software' },
    ]
    for (const s of subjectsData) {
      const course = courses.find((c) => c.name === s.course)
      await Subject.findOneAndUpdate(
        { code: s.code },
        { code: s.code, name: s.name, courseId: course?._id },
        { upsert: true, returnDocument: 'after' }
      )
    }
    const subjects = await Subject.find()
    console.log(`[Seed] Asignaturas registradas: ${subjects.length}`)

    // 5. Evaluaciones ponderadas (20% prácticas + 20% tareas + 30% parcial + 30% final)
    const evaluationTemplate = [
      { title: 'PC1: Arquitectura N-Capas y Especificación REST', weight: 0.05, type: 'practice', order: 1 },
      { title: 'PC2: Modelado de Datos y CRUD MongoDB', weight: 0.05, type: 'practice', order: 2 },
      { title: 'PC3: Autenticación JWT y Middlewares de Roles', weight: 0.05, type: 'practice', order: 3 },
      { title: 'PC4: Pasarelas de Pago y Seguridad Transaccional', weight: 0.05, type: 'practice', order: 4 },
      { title: 'Tarea 1: Wireframes y Modelo Entidad-Relación', weight: 0.05, type: 'task', order: 5 },
      { title: 'Tarea 2: Componentes UI/UX y Cyber Dashboard', weight: 0.05, type: 'task', order: 6 },
      { title: 'Tarea 3: Conexión Frontend-Backend y Seeders', weight: 0.05, type: 'task', order: 7 },
      { title: 'Tarea 4: Reporte de Pruebas Unitarias y Despliegue', weight: 0.05, type: 'task', order: 8 },
      { title: 'Examen Parcial Teórico-Práctico (Unidad I)', weight: 0.3, type: 'exam', order: 9 },
      { title: 'Evaluación Final y Sustentación (Unidad II)', weight: 0.3, type: 'final', order: 10 },
    ]

    let evaluationsCreated = 0
    for (const subject of subjects) {
      const existing = await Evaluation.countDocuments({ subjectId: subject._id })
      if (existing > 0) continue
      const docs = evaluationTemplate.map((e) => ({ ...e, subjectId: subject._id }))
      await Evaluation.insertMany(docs)
      evaluationsCreated += docs.length
    }
    console.log(`[Seed] Evaluaciones creadas: ${evaluationsCreated}`)

    // 6. Estudiantes
    const studentsData = [
      { code: 'EST-2022-001', name: 'Alvarado Gómez, Carlos Alberto' },
      { code: 'EST-2022-002', name: 'Benítez Ramos, Lucía Fernanda' },
      { code: 'EST-2022-003', name: 'Castro Morales, Diego Alejandro' },
      { code: 'EST-2022-004', name: 'Díaz Fernández, Valeria Nicole' },
      { code: 'EST-2022-005', name: 'Espinoza Silva, Mateo Sebastián' },
      { code: 'EST-2022-006', name: 'Flores Vargas, Andrea Carolina' },
      { code: 'EST-2022-007', name: 'Gutiérrez Mendoza, Javier Alonso' },
      { code: 'EST-2022-008', name: 'Hernández Paredes, Mariana Sofía' },
      { code: 'EST-2022-009', name: 'Ibañez Rojas, Gabriel Eduardo' },
      { code: 'EST-2022-010', name: 'Jiménez Torres, Camila Belén' },
    ]
    for (const s of studentsData) {
      await Student.findOneAndUpdate(
        { code: s.code },
        { code: s.code, name: s.name, grade: '8vo Semestre', status: 'active', email: `${s.code.toLowerCase()}@educontrol.edu` },
        { upsert: true, returnDocument: 'after' }
      )
    }
    const students = await Student.find().sort({ code: 1 })
    console.log(`[Seed] Estudiantes registrados: ${students.length}`)

    // 7. Matrículas reales por curso (base para asistencia y calificaciones)
    const enrollmentPlan = {
      'Comercio Electrónico': students,
      'Desarrollo de Aplicaciones Web': students.slice(0, 6),
      'Bases de Datos Distribuidas': students.slice(3, 9),
      'Arquitectura de Software': students.slice(2, 8),
    }
    let enrollmentsCreated = 0
    for (const course of courses) {
      const enrolled = enrollmentPlan[course.name] || []
      for (const student of enrolled) {
        const exists = await Enrollment.findOne({
          studentId: student._id,
          courseId: course._id,
          period: ACADEMIC_PERIOD,
        })
        if (exists) continue
        await Enrollment.create({
          studentId: student._id,
          courseId: course._id,
          period: ACADEMIC_PERIOD,
        })
        enrollmentsCreated++
      }
    }
    console.log(`[Seed] Matrículas creadas: ${enrollmentsCreated}`)

    // 8. Calificaciones de muestra para la primera asignatura
    const leadSubject = subjects[0]
    if (leadSubject) {
      const evaluations = await Evaluation.find({ subjectId: leadSubject._id }).sort({ order: 1 })
      const baseRows = [
        { pc: [16, 17, 16, 18], tasks: [18, 17, 19, 18], ep: 16, ef: 17 },
        { pc: [18, 19, 18, 19], tasks: [19, 20, 19, 19], ep: 18, ef: 19 },
        { pc: [9, 10, 8, 9], tasks: [11, 10, 12, 10], ep: 8, ef: 9 },
        { pc: [15, 16, 15, 17], tasks: [17, 16, 16, 18], ep: 15, ef: 16 },
        { pc: [12, 13, 11, 14], tasks: [14, 13, 15, 13], ep: 12, ef: 13 },
        { pc: [17, 18, 17, 19], tasks: [18, 19, 18, 20], ep: 17, ef: 18 },
        { pc: [10, 9, 11, 10], tasks: [12, 11, 10, 13], ep: 9, ef: 10 },
        { pc: [14, 15, 14, 16], tasks: [16, 15, 17, 16], ep: 14, ef: 15 },
        { pc: [16, 15, 17, 16], tasks: [17, 18, 16, 17], ep: 16, ef: 16 },
        { pc: [19, 18, 20, 19], tasks: [20, 19, 20, 20], ep: 19, ef: 19 },
      ]

      let gradesCreated = 0
      for (let idx = 0; idx < students.length; idx++) {
        const student = students[idx]
        const row = baseRows[idx % baseRows.length]
        for (const evaluation of evaluations) {
          let score
          if (evaluation.type === 'practice') score = row.pc[evaluation.order - 1]
          else if (evaluation.type === 'task') score = row.tasks[evaluation.order - 5]
          else if (evaluation.type === 'exam') score = row.ep
          else score = row.ef

          const exists = await Grade.findOne({ studentId: student._id, evaluationId: evaluation._id })
          if (exists) continue
          await Grade.create({
            studentId: student._id,
            evaluationId: evaluation._id,
            score,
            status: 'on-time',
          })
          gradesCreated++
        }
      }
      console.log(`[Seed] Calificaciones creadas: ${gradesCreated}`)
    }

    // 9. Asistencia docente de ejemplo
    const leadTeacher = teachers.find((t) => t.code === 'DOC-001')
    if (leadTeacher) {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      await Attendance.findOneAndUpdate(
        { teacherId: leadTeacher._id, date: today },
        {
          teacherId: leadTeacher._id,
          date: today,
          status: 'present',
          note: 'Sesión 16: Comercio Electrónico - Pasarelas de Pago y Seguridad',
        },
        { upsert: true }
      )
    }

    // 10. Asistencia de estudiantes de ejemplo (primera sesión)
    if (leadSubject) {
      const firstCourse = courses.find((c) => c.name === 'Comercio Electrónico')
      const date = new Date('2026-08-18')
      date.setHours(0, 0, 0, 0)
      for (let idx = 0; idx < students.length; idx++) {
        const status = idx === 2 ? 'absent' : idx % 4 === 0 ? 'late' : 'present'
        await StudentAttendance.findOneAndUpdate(
          { studentId: students[idx]._id, courseId: firstCourse?._id, date },
          {
            studentId: students[idx]._id,
            courseId: firstCourse?._id,
            date,
            sessionNumber: 1,
            topic: 'Intro al Comercio Electrónico y Arquitectura N-Capas',
            status,
          },
          { upsert: true }
        )
      }
      console.log('[Seed] Asistencia de estudiantes de ejemplo registrada.')
    }

    console.log('[Seed] Estadísticas finales:')
    console.log(`  - Usuarios: ${await User.countDocuments()}`)
    console.log(`  - Docentes: ${await Teacher.countDocuments()}`)
    console.log(`  - Cursos: ${await Course.countDocuments()}`)
    console.log(`  - Asignaturas: ${await Subject.countDocuments()}`)
    console.log(`  - Evaluaciones: ${await Evaluation.countDocuments()}`)
    console.log(`  - Estudiantes: ${await Student.countDocuments()}`)
    console.log(`  - Matrículas: ${await Enrollment.countDocuments()}`)
    console.log(`  - Calificaciones: ${await Grade.countDocuments()}`)
    console.log(`  - Asistencia estudiantes: ${await StudentAttendance.countDocuments()}`)
    console.log('[Seed] Proceso completado.')
  } catch (error) {
    console.error('[Seed] Error durante el proceso:', error)
    process.exitCode = 1
  } finally {
    await disconnectDB()
  }
}

if (process.argv.includes('--demo')) {
  runSeed()
} else {
  console.error('[Seed] La carga de ejemplo solo está disponible con --demo y usa la base local kinetic_demo.')
  process.exitCode = 1
}
