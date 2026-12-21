import { courseFilter, requireCourse, requireSubject } from '../../business/services/course-access.js'
import { academicService } from '../../business/services/academic.service.js'
import { ACADEMIC_PERIOD } from '../../cross_cutting/config/academic-period.js'
import { courseDto, courseEvaluationDto, coursePeriodDto, courseUpdateDto, mongoIdDto } from '../../cross_cutting/dtos/validation.schemas.js'

export class AcademicController {
  async getCourses(req, res, next) {
    try {
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100)
      const skip = Math.max(parseInt(req.query.skip, 10) || 0, 0)
      const { data, total } = await academicService.listCourses(limit, skip, await courseFilter(req.user))
      res.json({ resource: 'courses', total, data })
    } catch (error) {
      next(error)
    }
  }

  async createCourse(req, res, next) {
    try {
      const course = courseDto.parse(req.body)
      res.status(201).json({ data: await academicService.createCourse(course) })
    } catch (error) {
      next(error)
    }
  }

  async updateCourse(req, res, next) {
    try {
      const courseId = mongoIdDto.parse(req.params.courseId)
      const changes = courseUpdateDto.parse(req.body)
      res.json({ data: await academicService.updateCourse(courseId, changes) })
    } catch (error) {
      next(error)
    }
  }

  async getCourseWorkspace(req, res, next) {
    try {
      const { courseId, period } = coursePeriodDto.parse({ period: ACADEMIC_PERIOD, ...req.query, ...req.params })
      await requireCourse(req.user, courseId)
      res.json({ data: await academicService.getCourseWorkspace(courseId, period) })
    } catch (error) {
      next(error)
    }
  }

  async getCourseReport(req, res, next) {
    try {
      const { courseId, period } = coursePeriodDto.parse({ period: ACADEMIC_PERIOD, ...req.query, ...req.params })
      await requireCourse(req.user, courseId)
      res.json({ data: await academicService.getCourseReport(courseId, period, { includeAttendance: req.user.role === 'docente' }) })
    } catch (error) {
      next(error)
    }
  }

  async createCourseEvaluation(req, res, next) {
    try {
      const courseId = mongoIdDto.parse(req.params.courseId)
      await requireCourse(req.user, courseId)
      const evaluation = courseEvaluationDto.parse(req.body)
      res.status(201).json({ data: await academicService.createCourseEvaluation(courseId, evaluation) })
    } catch (error) {
      next(error)
    }
  }

  async getEvaluations(req, res, next) {
    try {
      const subjectId = req.query.subjectId ? mongoIdDto.parse(req.query.subjectId) : undefined
      await requireSubject(req.user, subjectId)
      const data = await academicService.listEvaluations(subjectId)
      res.json({ resource: 'evaluations', total: data.length, data })
    } catch (error) {
      next(error)
    }
  }

}

export const academicController = new AcademicController()
