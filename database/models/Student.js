import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const studentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    grade: { type: String, trim: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
)

// La cuenta de acceso (User) y el expediente académico (Student) son 1:1.
studentSchema.index({ userId: 1 }, { unique: true, sparse: true })

export const Student = models.Student || model('Student', studentSchema)
