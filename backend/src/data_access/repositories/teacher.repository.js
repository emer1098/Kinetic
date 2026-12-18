import { BaseRepository } from './base.repository.js'
import { TeacherModel } from '../../domain/models/index.js'

export class TeacherRepository extends BaseRepository {
  constructor() {
    super(TeacherModel)
  }

  async findByCode(code) {
    return this.model.findOne({ code }).lean()
  }
}

export const teacherRepository = new TeacherRepository()
