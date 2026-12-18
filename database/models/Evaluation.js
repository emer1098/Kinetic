import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const evaluationSchema = new Schema(
  {
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    title: { type: String, required: true, trim: true },
    weight: { type: Number, required: true, min: 0, max: 1 },
    type: {
      type: String,
      enum: ['practice', 'task', 'exam', 'final'],
      default: 'practice',
    },
    order: { type: Number, default: 0 },
    date: { type: Date },
  },
  { timestamps: true }
)

evaluationSchema.index({ subjectId: 1, order: 1 })

export const Evaluation = models.Evaluation || model('Evaluation', evaluationSchema)
