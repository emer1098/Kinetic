import { Router } from 'express'
import { meController } from '../controllers/me.controller.js'
import { authenticate, authorize } from '../../cross_cutting/middlewares/auth.middleware.js'

export const meRouter = Router()
meRouter.use(authenticate, authorize('estudiante'))

meRouter.get('/profile', (req, res, next) => meController.getProfile(req, res, next))
meRouter.get('/enrollments', (req, res, next) => meController.getEnrollmentCatalog(req, res, next))
meRouter.post('/enrollments', (req, res, next) => meController.enrollInCourse(req, res, next))
meRouter.get('/grades', (req, res, next) => meController.getGrades(req, res, next))
meRouter.get('/attendance', (req, res, next) => meController.getAttendance(req, res, next))
