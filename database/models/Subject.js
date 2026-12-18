import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const subjectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
  },
  { timestamps: true }
)

export const Subject = models.Subject || model('Subject', subjectSchema)
