import { studentService } from '../../business/services/student.service.js'
import { studentDto, mongoIdDto } from '../../cross_cutting/dtos/validation.schemas.js'

export class StudentController {
  async getAll(req, res, next) {
    try {
      const limit = Math.min(Number(req.query.limit) || 50, 100)
      const skip = Number(req.query.skip) || 0
      const { data, total } = await studentService.listStudents(limit, skip)
      res.json({ resource: 'students', total, limit, skip, data })
    } catch (error) {
      next(error)
    }
  }

  async getById(req, res, next) {
    try {
      const id = mongoIdDto.parse(req.params.id)
      const student = await studentService.getStudentById(id)
      res.json({ data: student })
    } catch (error) {
      next(error)
    }
  }

  async create(req, res, next) {
    try {
      const payload = studentDto.parse(req.body)
      const created = await studentService.createStudent(payload)
      res.status(201).json({ message: 'Estudiante registrado correctamente', data: created })
    } catch (error) {
      next(error)
    }
  }

  async update(req, res, next) {
    try {
      const id = mongoIdDto.parse(req.params.id)
      const payload = studentDto.partial().parse(req.body)
      const updated = await studentService.updateStudent(id, payload)
      res.json({ message: 'Estudiante actualizado correctamente', data: updated })
    } catch (error) {
      next(error)
    }
  }

  async remove(req, res, next) {
    try {
      const id = mongoIdDto.parse(req.params.id)
      await studentService.deleteStudent(id)
      res.status(204).send()
    } catch (error) {
      next(error)
    }
  }
}

export const studentController = new StudentController()
