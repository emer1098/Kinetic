import { requireSubject } from '../../business/services/course-access.js'
import { gradeService } from '../../business/services/grade.service.js'
import { gradeDto, mongoIdDto } from '../../cross_cutting/dtos/validation.schemas.js'

export class GradeController {
  async getAll(req, res, next) {
    try {
      const subjectId = req.query.subjectId ? mongoIdDto.parse(req.query.subjectId) : undefined
      const studentId = req.query.studentId ? mongoIdDto.parse(req.query.studentId) : undefined
      const data = await gradeService.listGrades({ subjectId, studentId })
      res.json({ resource: 'grades', total: data.length, data })
    } catch (error) {
      next(error)
    }
  }

  async register(req, res, next) {
    try {
      const payload = gradeDto.parse(req.body)
      const data = await gradeService.registerGrade(payload, req.user)
      res.status(201).json({ message: 'Calificación registrada', data })
    } catch (error) {
      next(error)
    }
  }

  async summary(req, res, next) {
    try {
      const subjectId = mongoIdDto.parse(req.query.subjectId)
      await requireSubject(req.user, subjectId)
      const data = await gradeService.getSubjectSummary(subjectId)
      res.json({ resource: 'grades-summary', data })
    } catch (error) {
      next(error)
    }
  }
}

export const gradeController = new GradeController()
