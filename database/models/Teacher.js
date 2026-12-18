import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const teacherSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    specialty: { type: String, trim: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
)

export const Teacher = models.Teacher || model('Teacher', teacherSchema)
