import { studentProfileService } from '../../business/services/student-profile.service.js'

export class MeController {
  async getProfile(req, res, next) {
    try {
      const profile = await studentProfileService.getProfile(req.user.id)
      res.json(profile)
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
