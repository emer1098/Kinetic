import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const magicLoginTokenSchema = new Schema(
  {
    email: {
      type: String,
      required: [true, 'El correo electrónico es obligatorio'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Correo electrónico no válido'],
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
)

// Limpieza automática de tokens vencidos (Mongo borra los documentos al caducar expiresAt)
magicLoginTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const MagicLoginToken = models.MagicLoginToken || model('MagicLoginToken', magicLoginTokenSchema)
