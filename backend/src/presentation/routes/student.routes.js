import { Router } from 'express'
import { studentController } from '../controllers/student.controller.js'
import { authenticate, authorize } from '../../cross_cutting/middlewares/auth.middleware.js'

export const studentRouter = Router()

studentRouter.get('/', authenticate, authorize('admin'), (req, res, next) => studentController.getAll(req, res, next))
studentRouter.get('/:id', authenticate, authorize('admin'), (req, res, next) => studentController.getById(req, res, next))
studentRouter.post('/', authenticate, authorize('admin'), (req, res, next) => studentController.create(req, res, next))
studentRouter.patch('/:id', authenticate, authorize('admin'), (req, res, next) => studentController.update(req, res, next))
studentRouter.delete('/:id', authenticate, authorize('admin'), (req, res, next) => studentController.remove(req, res, next))
