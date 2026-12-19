import { Router } from 'express'
import { academicController } from '../controllers/academic.controller.js'
import { authenticate, authorize } from '../../cross_cutting/middlewares/auth.middleware.js'

export const academicRouter = Router()

// Cursos
academicRouter.get('/courses', authenticate, authorize('admin', 'docente'), (req, res, next) => academicController.getCourses(req, res, next))
academicRouter.post('/courses', authenticate, authorize('admin'), (req, res, next) => academicController.createCourse(req, res, next))
academicRouter.patch('/courses/:courseId', authenticate, authorize('admin'), (req, res, next) => academicController.updateCourse(req, res, next))
academicRouter.get('/courses/:courseId/workspace', authenticate, authorize('admin', 'docente'), (req, res, next) => academicController.getCourseWorkspace(req, res, next))
academicRouter.get('/courses/:courseId/report', authenticate, authorize('admin', 'docente'), (req, res, next) => academicController.getCourseReport(req, res, next))

academicRouter.post('/courses/:courseId/evaluations', authenticate, authorize('docente'), (req, res, next) => academicController.createCourseEvaluation(req, res, next))

// Evaluaciones
academicRouter.get('/evaluations', authenticate, authorize('admin', 'docente'), (req, res, next) => academicController.getEvaluations(req, res, next))
