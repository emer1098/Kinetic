import { Router } from 'express'
import { userController } from '../controllers/user.controller.js'
import { authenticate, authorize } from '../../cross_cutting/middlewares/auth.middleware.js'

export const userRouter = Router()

userRouter.get('/', authenticate, authorize('admin'), (req, res, next) => userController.getAll(req, res, next))
userRouter.post('/', authenticate, authorize('admin'), (req, res, next) => userController.create(req, res, next))
userRouter.patch('/:id', authenticate, authorize('admin'), (req, res, next) => userController.update(req, res, next))
userRouter.delete('/:id', authenticate, authorize('admin'), (req, res, next) => userController.remove(req, res, next))
