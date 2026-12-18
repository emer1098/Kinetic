import { BaseRepository } from './base.repository.js'
import { UserModel } from '../../domain/models/index.js'

export class UserRepository extends BaseRepository {
  constructor() {
    super(UserModel)
  }

  async findByEmail(email) {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : email
    return this.model.findOne({ email: cleanEmail }).lean()
  }

  async findByEmailWithPassword(email) {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : email
    return this.model.findOne({ email: cleanEmail }).select('+passwordHash')
  }
}

export const userRepository = new UserRepository()
