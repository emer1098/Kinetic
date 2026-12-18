import mongoose from 'mongoose'

const { Schema, model, models } = mongoose

const attendanceSchema = new Schema(
  {
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ['present', 'late', 'absent'], required: true },
    note: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
)

// Evitar registros duplicados de asistencia para el mismo docente en la misma fecha
attendanceSchema.index({ teacherId: 1, date: 1 }, { unique: true })

export const Attendance = models.Attendance || model('Attendance', attendanceSchema)
