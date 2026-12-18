import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const enrollmentSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    period: { type: String, required: true, trim: true },
  },
  { timestamps: true }
)

// Un estudiante no puede matricularse dos veces en el mismo curso y periodo.
enrollmentSchema.index({ studentId: 1, courseId: 1, period: 1 }, { unique: true })

export const Enrollment = models.Enrollment || model('Enrollment', enrollmentSchema)
