import { userService } from '../../business/services/user.service.js'
import { userDto, userUpdateDto, mongoIdDto } from '../../cross_cutting/dtos/validation.schemas.js'

export class UserController {
  async getAll(req, res, next) {
    try {
      const limit = Math.min(Number(req.query.limit) || 50, 100)
      const skip = Number(req.query.skip) || 0
      const { data, total } = await userService.listUsers(limit, skip)
      res.json({ resource: 'users', total, limit, skip, data })
    } catch (error) {
      next(error)
    }
  }

  async create(req, res, next) {
    try {
      const payload = userDto.parse(req.body)
      const created = await userService.createUser(payload)
      res.status(201).json({ message: 'Usuario registrado correctamente', data: created })
    } catch (error) {
      next(error)
    }
  }

  async update(req, res, next) {
    try {
      const id = mongoIdDto.parse(req.params.id)
      const payload = userUpdateDto.parse(req.body)
      const updated = await userService.updateUser(id, payload)
      res.json({ message: 'Usuario actualizado correctamente', data: updated })
    } catch (error) {
      next(error)
    }
  }

  async remove(req, res, next) {
    try {
      const id = mongoIdDto.parse(req.params.id)
      await userService.deleteUser(id)
      res.status(204).send()
    } catch (error) {
      next(error)
    }
  }
}

export const userController = new UserController()
