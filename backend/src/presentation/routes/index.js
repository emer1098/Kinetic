import { Router } from 'express'
import { authRouter } from './auth.routes.js'
import { meRouter } from './me.routes.js'
import { studentRouter } from './student.routes.js'
import { teacherRouter } from './teacher.routes.js'
import { userRouter } from './user.routes.js'
import { academicRouter } from './academic.routes.js'
import { gradeRouter } from './grade.routes.js'
import { studentAttendanceRouter } from './student-attendance.routes.js'
import { healthRouter } from './health.routes.js'
import { checkDatabaseStatus } from '../../cross_cutting/config/database.js'

export const apiRouter = Router()

apiRouter.use('/health', healthRouter)
apiRouter.use('/api', (_req, res, next) => {
  if (checkDatabaseStatus().connected) return next()
  res.status(503).json({
    code: 'DATABASE_UNAVAILABLE',
    error: 'La base de datos está desconectada. Intenta de nuevo cuando se restablezca.',
  })
})
apiRouter.use('/api/auth', authRouter)
apiRouter.use('/api/me', meRouter)
apiRouter.use('/api/users', userRouter)
apiRouter.use('/api/students', studentRouter)
apiRouter.use('/api/teachers', teacherRouter)
apiRouter.use('/api/academic', academicRouter)
apiRouter.use('/api/grades', gradeRouter)
apiRouter.use('/api/student-attendance', studentAttendanceRouter)
