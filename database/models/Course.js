import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const courseSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    grade: { type: String, trim: true },
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher' },
    teacherUserId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
)

export const Course = models.Course || model('Course', courseSchema)
