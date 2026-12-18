import { teacherService } from '../../business/services/teacher.service.js'
import { teacherDto, mongoIdDto } from '../../cross_cutting/dtos/validation.schemas.js'

export class TeacherController {
  async getAll(req, res, next) {
    try {
      const limit = Math.min(Number(req.query.limit) || 50, 100)
      const skip = Number(req.query.skip) || 0
      const { data, total } = await teacherService.listTeachers(limit, skip)
      res.json({ resource: 'teachers', total, limit, skip, data })
    } catch (error) {
      next(error)
    }
  }

  async getById(req, res, next) {
    try {
      const id = mongoIdDto.parse(req.params.id)
      const teacher = await teacherService.getTeacherById(id)
      res.json({ data: teacher })
    } catch (error) {
      next(error)
    }
  }

  async create(req, res, next) {
    try {
      const payload = teacherDto.parse(req.body)
      const created = await teacherService.createTeacher(payload)
      res.status(201).json({ message: 'Docente registrado correctamente', data: created })
    } catch (error) {
      next(error)
    }
  }

  async update(req, res, next) {
    try {
      const id = mongoIdDto.parse(req.params.id)
      const payload = teacherDto.partial().parse(req.body)
      const updated = await teacherService.updateTeacher(id, payload)
      res.json({ message: 'Docente actualizado correctamente', data: updated })
    } catch (error) {
      next(error)
    }
  }

  async remove(req, res, next) {
    try {
      const id = mongoIdDto.parse(req.params.id)
      await teacherService.deleteTeacher(id)
      res.status(204).send()
    } catch (error) {
      next(error)
    }
  }
}

export const teacherController = new TeacherController()
