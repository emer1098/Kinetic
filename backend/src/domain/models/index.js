/**
 * Capa de Dominio (backend) — Fuente única de esquemas.
 *
 * Los esquemas Mongoose viven en `database/models` (capa de recursos de datos)
 * para evitar duplicación. Aquí solo se re-exportan con los alias que consumen
 * los repositorios del backend (UserModel, StudentModel, ...).
 */
export {
  User as UserModel,
  MagicLoginToken as MagicLoginTokenModel,
  Student as StudentModel,
  Teacher as TeacherModel,
  Course as CourseModel,
  Subject as SubjectModel,
  Enrollment as EnrollmentModel,
  Evaluation as EvaluationModel,
  Grade as GradeModel,
  Attendance as AttendanceModel,
  StudentAttendance as StudentAttendanceModel,
} from '../../../../database/models/index.js'
