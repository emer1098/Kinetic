import { Router } from 'express'
import { gradeController } from '../controllers/grade.controller.js'
import { authenticate, authorize } from '../../cross_cutting/middlewares/auth.middleware.js'

export const gradeRouter = Router()

gradeRouter.get('/', authenticate, authorize('admin'), (req, res, next) => gradeController.getAll(req, res, next))
gradeRouter.get('/summary', authenticate, authorize('admin', 'docente'), (req, res, next) => gradeController.summary(req, res, next))
gradeRouter.post('/', authenticate, authorize('docente'), (req, res, next) => gradeController.register(req, res, next))
