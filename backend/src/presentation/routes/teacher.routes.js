import { Router } from 'express'
import { teacherController } from '../controllers/teacher.controller.js'
import { authenticate, authorize } from '../../cross_cutting/middlewares/auth.middleware.js'

export const teacherRouter = Router()

teacherRouter.get('/', authenticate, authorize('admin'), (req, res, next) => teacherController.getAll(req, res, next))
teacherRouter.get('/:id', authenticate, authorize('admin'), (req, res, next) => teacherController.getById(req, res, next))
teacherRouter.post('/', authenticate, authorize('admin'), (req, res, next) => teacherController.create(req, res, next))
teacherRouter.patch('/:id', authenticate, authorize('admin'), (req, res, next) => teacherController.update(req, res, next))
teacherRouter.delete('/:id', authenticate, authorize('admin'), (req, res, next) => teacherController.remove(req, res, next))
