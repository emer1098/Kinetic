import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const gradeSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    evaluationId: { type: Schema.Types.ObjectId, ref: 'Evaluation', required: true },
    score: { type: Number, required: true, min: 0, max: 20 },
    status: {
      type: String,
      enum: ['on-time', 'late', 'missing'],
      default: 'on-time',
    },
    feedback: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
)

// Una calificación por estudiante y evaluación
gradeSchema.index({ studentId: 1, evaluationId: 1 }, { unique: true })

export const Grade = models.Grade || model('Grade', gradeSchema)
