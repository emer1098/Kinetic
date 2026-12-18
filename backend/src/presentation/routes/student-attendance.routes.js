import { Router } from 'express'
import { studentAttendanceController } from '../controllers/student-attendance.controller.js'
import { authenticate, authorize } from '../../cross_cutting/middlewares/auth.middleware.js'

export const studentAttendanceRouter = Router()

studentAttendanceRouter.get('/', authenticate, authorize('docente'), (req, res, next) => studentAttendanceController.getAll(req, res, next))
studentAttendanceRouter.post('/session', authenticate, authorize('docente'), (req, res, next) => studentAttendanceController.recordSession(req, res, next))
