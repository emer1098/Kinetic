import { BaseRepository } from './base.repository.js'
import { MagicLoginTokenModel } from '../../domain/models/index.js'

export class MagicLoginTokenRepository extends BaseRepository {
  constructor() {
    super(MagicLoginTokenModel)
  }

  async consume(tokenHash) {
    // Consumo atómico de un solo uso: evita que dos clics simultáneos del mismo enlace
    // inicien sesión dos veces o creen la cuenta por duplicado.
    return this.model
      .findOneAndUpdate(
        { tokenHash, consumedAt: null },
        { $set: { consumedAt: new Date() } },
        { new: true }
      )
      .lean()
  }
}

export const magicLoginTokenRepository = new MagicLoginTokenRepository()
