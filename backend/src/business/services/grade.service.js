import {
  gradeRepository,
  evaluationRepository,
} from '../../data_access/repositories/academic.repository.js'
import { requireSubject } from './course-access.js'

export class GradeService {
  async listGrades({ subjectId, studentId } = {}) {
    if (studentId && subjectId) {
      const evaluations = await evaluationRepository.findBySubject(subjectId)
      const ids = evaluations.map((e) => e._id)
      const grades = await gradeRepository.findByEvaluationIds(ids)
      return grades.filter((g) => String(g.studentId) === String(studentId))
    }
    if (subjectId) {
      const evaluations = await evaluationRepository.findBySubject(subjectId)
      const ids = evaluations.map((e) => e._id)
      return gradeRepository.findByEvaluationIds(ids)
    }
    if (studentId) return gradeRepository.findByStudent(studentId)
    return gradeRepository.findAll({}, 500, 0)
  }

  async registerGrade({ studentId, evaluationId, score, status, feedback, period }, user) {
    if (score === undefined || score < 0 || score > 20) {
      const error = new Error('La calificación debe estar comprendida entre 0 y 20 puntos')
      error.statusCode = 400
      throw error
    }

    const evaluation = await evaluationRepository.findById(evaluationId)
    if (!evaluation) {
      const error = new Error('La evaluación asociada no existe')
      error.statusCode = 404
      throw error
    }

    if (user) await requireSubject(user, evaluation.subjectId, { studentId, ...(period && { period }) })

    return gradeRepository.upsertByStudentAndEvaluation(studentId, evaluationId, {
      score,
      ...(status ? { status } : {}),
      ...(feedback !== undefined ? { feedback } : {}),
    })
  }

  calculateWeightedAverage(scores) {
    if (!scores || scores.length === 0) return 0
    let totalScore = 0
    let totalWeight = 0
    for (const item of scores) {
      totalScore += item.score * item.weight
      totalWeight += item.weight
    }
    return totalWeight === 0 ? 0 : Number((totalScore / totalWeight).toFixed(2))
  }

  /**
   * Resumen académico de una asignatura: promedio ponderado por estudiante
   * calculado íntegramente en la capa de negocio.
   */
  async getSubjectSummary(subjectId) {
    const evaluations = await evaluationRepository.findBySubject(subjectId)
    const evaluationMap = new Map(evaluations.map((e) => [String(e._id), e]))
    const grades = await gradeRepository.findByEvaluationIds(evaluations.map((e) => e._id))

    const byStudent = new Map()
    for (const grade of grades) {
      const key = String(grade.studentId)
      if (!byStudent.has(key)) byStudent.set(key, [])
      byStudent.get(key).push(grade)
    }

    const students = []
    for (const [studentId, studentGrades] of byStudent.entries()) {
      const weighted = studentGrades.map((g) => ({
        score: g.score,
        weight: evaluationMap.get(String(g.evaluationId))?.weight ?? 0,
      }))
      const average = this.calculateWeightedAverage(weighted)
      students.push({
        studentId,
        average,
        passed: average >= 10.5,
        breakdown: studentGrades.map((g) => ({
          evaluationId: g.evaluationId,
          score: g.score,
          status: g.status,
          feedback: g.feedback || null,
        })),
      })
    }

    return { evaluations, students }
  }
}

export const gradeService = new GradeService()
