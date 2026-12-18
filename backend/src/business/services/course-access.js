import { userRepository } from '../../data_access/repositories/user.repository.js'
import { teacherRepository } from '../../data_access/repositories/teacher.repository.js'
import { courseRepository, subjectRepository, enrollmentRepository } from '../../data_access/repositories/academic.repository.js'

function denied() {
  return Object.assign(new Error('El docente solo puede trabajar con sus cursos asignados y estudiantes matriculados.'), { statusCode: 403 })
}

export async function courseFilter(user) {
  if (user.role === 'admin') return {}
  const account = await userRepository.findById(user.id)
  if (account?.role !== 'docente' || account.status === 'inactive') throw denied()
  const profiles = await teacherRepository.findAll({ userId: user.id, status: { $ne: 'inactive' } }, 0)
  return {
    $or: [
      { teacherUserId: user.id },
      { teacherUserId: null, teacherId: { $in: profiles.map(({ _id }) => _id) } },
    ],
  }
}

export async function requireCourse(user, courseId) {
  if (user.role === 'admin') return
  const filter = await courseFilter(user)
  if (!courseId || !(await courseRepository.findOne({ _id: courseId, ...filter }))) throw denied()
}

export async function requireSubject(user, subjectId, enrollment) {
  if (user.role === 'admin') return
  const subject = subjectId && await subjectRepository.findById(subjectId)
  await requireCourse(user, subject?.courseId)
  if (enrollment && !(await enrollmentRepository.findOne({ courseId: subject.courseId, ...enrollment }))) throw denied()
}
