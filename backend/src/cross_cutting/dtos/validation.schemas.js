import { z } from 'zod'

export const registerDto = z.object({
  name: z.string().trim().min(2, 'El nombre debe contener al menos 2 caracteres').max(100),
  email: z.string().trim().toLowerCase().email('Formato de correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe contener al menos 6 caracteres').max(72),
  phone: z.string().trim().max(30, 'El teléfono no debe superar 30 caracteres').optional(),
})

export const loginDto = z.object({
  email: z.string().trim().toLowerCase().email('Formato de correo electrónico inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
})

export const mongoIdDto = z.string().regex(/^[a-f\d]{24}$/i, 'ID de MongoDB no válido')

export const studentDto = z.object({
  name: z.string().trim().min(2, 'El nombre es obligatorio'),
  code: z.string().trim().min(2, 'El código de estudiante es obligatorio'),
  grade: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  email: z.string().trim().email('Correo electrónico no válido').optional(),
})

export const teacherDto = z.object({
  userId: mongoIdDto.nullable().optional(),
  name: z.string().trim().min(2, 'El nombre es obligatorio'),
  code: z.string().trim().min(2, 'El código de docente es obligatorio'),
  specialty: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
})

export const userDto = z.object({
  name: z.string().trim().min(2, 'El nombre es obligatorio').max(100),
  email: z.string().trim().toLowerCase().email('Correo electrónico no válido'),
  password: z.string().min(6, 'La contraseña debe contener al menos 6 caracteres').max(72),
  role: z.enum(['admin', 'docente', 'estudiante']),
  status: z.enum(['active', 'inactive']).optional(),
  phone: z.string().trim().max(30, 'El teléfono no debe superar 30 caracteres').optional(),
})

export const userUpdateDto = userDto.partial()

export const courseDto = z.object({
  name: z.string().trim().min(2, 'El nombre del curso es obligatorio'),
  grade: z.string().optional(),
  teacherId: mongoIdDto.nullable().optional(),
})

export const subjectDto = z.object({
  name: z.string().trim().min(2, 'El nombre de la asignatura es obligatorio'),
  code: z.string().trim().min(1, 'El código de la asignatura es obligatorio'),
  courseId: mongoIdDto.optional(),
})

export const enrollmentDto = z.object({
  studentId: mongoIdDto,
  courseId: mongoIdDto,
  period: z.string().trim().min(1, 'El periodo académico es obligatorio'),
})

export const coursePeriodDto = z.object({
  courseId: mongoIdDto,
  period: z.string().trim().min(1, 'El periodo académico es obligatorio').max(32),
})

export const evaluationDto = z.object({
  subjectId: mongoIdDto,
  title: z.string().trim().min(2, 'El título de la evaluación es obligatorio'),
  weight: z.number().min(0).max(1),
  type: z.enum(['practice', 'task', 'exam', 'final']).optional(),
  order: z.number().int().optional(),
  date: z.coerce.date().optional(),
})

export const courseEvaluationDto = evaluationDto.pick({ subjectId: true, title: true, weight: true })
  .partial({ subjectId: true })
  .extend({ title: evaluationDto.shape.title.max(120) })

export const gradeDto = z.object({
  period: z.string().trim().min(1).max(32).optional(),
  studentId: mongoIdDto,
  evaluationId: mongoIdDto,
  score: z.number().min(0).max(20),
  status: z.enum(['on-time', 'late', 'missing']).optional(),
  feedback: z.string().max(500).optional(),
})

export const attendanceDto = z.object({
  teacherId: mongoIdDto,
  date: z.coerce.date(),
  status: z.enum(['present', 'late', 'absent']),
  note: z.string().max(500).optional(),
})

export const studentAttendanceDto = z.object({
  studentId: mongoIdDto,
  courseId: mongoIdDto,
  date: z.coerce.date(),
  sessionNumber: z.number().int().min(1).optional(),
  topic: z.string().max(200).optional(),
  status: z.enum(['present', 'late', 'absent', 'excused']),
  note: z.string().max(500).optional(),
})

export const attendanceSessionDto = coursePeriodDto.extend({
  date: z.iso.date(),
  sessionNumber: studentAttendanceDto.shape.sessionNumber,
  topic: studentAttendanceDto.shape.topic,
  marks: z.array(studentAttendanceDto.pick({ studentId: true, status: true })).min(1),
})

export const googleSignInDto = z.object({
  credential: z.string().min(20, 'El token de Google no es válido'),
})

export const magicLinkRequestDto = z.object({
  email: z.string().trim().toLowerCase().email('Formato de correo electrónico inválido'),
})

export const magicLinkConsumeDto = z.object({
  token: z.string().trim().min(16, 'El enlace no es válido'),
})

export const forgotPasswordDto = z.object({
  email: z.string().trim().toLowerCase().email('Formato de correo electrónico inválido'),
})

export const resetPasswordDto = z.object({
  token: z.string().trim().min(16, 'El token de recuperación no es válido'),
  password: z.string().min(6, 'La contraseña debe contener al menos 6 caracteres').max(72),
})

export const recoverByIdentityDto = z.object({
  email: z.string().trim().toLowerCase().email('Formato de correo electrónico inválido'),
  phone: z.string().trim().min(9, 'El celular debe tener 9 dígitos'),
  newPassword: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres').max(72),
})
