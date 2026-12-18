import { z } from 'zod'
import { requireCourse } from '../../business/services/course-access.js'
import { studentAttendanceService } from '../../business/services/student-attendance.service.js'
import { attendanceSessionDto, mongoIdDto } from '../../cross_cutting/dtos/validation.schemas.js'

export class StudentAttendanceController {
  async getAll(req, res, next) {
    try {
      const courseId = req.query.courseId ? mongoIdDto.parse(req.query.courseId) : undefined
      const date = req.query.date ? z.coerce.date().parse(req.query.date) : undefined
      await requireCourse(req.user, courseId)
      const data = await studentAttendanceService.list({ courseId, date })
      res.json({ resource: 'student-attendance', total: data.length, data })
    } catch (error) {
      next(error)
    }
  }

  async recordSession(req, res, next) {
    try {
      const session = attendanceSessionDto.parse(req.body)
      await requireCourse(req.user, session.courseId)
      const data = await studentAttendanceService.recordSession(session)
      res.status(201).json({ data })
    } catch (error) {
      next(error)
    }
  }

}

export const studentAttendanceController = new StudentAttendanceController()
