import { studentProfileService } from '../../business/services/student-profile.service.js'
import { enrollmentDto } from '../../cross_cutting/dtos/validation.schemas.js'

export class MeController {
  async getProfile(req, res, next) {
    try {
      const profile = await studentProfileService.getProfile(req.user.id)
      res.json(profile)
    } catch (error) {
      next(error)
    }
  }

  async getEnrollmentCatalog(req, res, next) {
    try {
      res.json(await studentProfileService.getEnrollmentCatalog(req.user.id))
    } catch (error) {
      next(error)
    }
  }

  async enrollInCourse(req, res, next) {
    try {
      const selection = enrollmentDto.parse(req.body)
      const result = await studentProfileService.enrollInCourse(req.user.id, selection)
      res.status(result.created ? 201 : 200).json(result)
    } catch (error) {
      next(error)
    }
  }

  async getGrades(req, res, next) {
    try {
      const grades = await studentProfileService.getGrades(req.user.id)
      res.json(grades)
    } catch (error) {
      next(error)
    }
  }

  async getAttendance(req, res, next) {
    try {
      const attendance = await studentProfileService.getAttendance(req.user.id)
      res.json(attendance)
    } catch (error) {
      next(error)
    }
  }
}

export const meController = new MeController()
