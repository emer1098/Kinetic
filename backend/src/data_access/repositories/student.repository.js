import { BaseRepository } from './base.repository.js'
import { StudentModel } from '../../domain/models/index.js'

export class StudentRepository extends BaseRepository {
  constructor() {
    super(StudentModel)
  }

  async findByCode(code) {
    return this.model.findOne({ code }).lean()
  }

  async findByUserId(userId) {
    return this.model.findOne({ userId }).lean()
  }
}

export const studentRepository = new StudentRepository()
