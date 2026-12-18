import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const studentAttendanceSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    date: { type: Date, required: true },
    sessionNumber: { type: Number, min: 1 },
    topic: { type: String, trim: true, maxlength: 200 },
    status: {
      type: String,
      enum: ['present', 'late', 'absent', 'excused'],
      default: 'present',
      required: true,
    },
    note: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
)

// Una sola marca de asistencia por estudiante, curso y fecha
studentAttendanceSchema.index({ studentId: 1, courseId: 1, date: 1 }, { unique: true })

export const StudentAttendance = models.StudentAttendance || model('StudentAttendance', studentAttendanceSchema)
