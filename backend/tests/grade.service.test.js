import test from 'node:test'
import assert from 'node:assert/strict'

import { gradeService } from '../src/business/services/grade.service.js'

test('calculateWeightedAverage devuelve 0 sin datos', () => {
  assert.equal(gradeService.calculateWeightedAverage([]), 0)
  assert.equal(gradeService.calculateWeightedAverage([{ score: 10, weight: 0 }]), 0)
})

test('calculateWeightedAverage pondera correctamente por peso de evaluación', () => {
  const result = gradeService.calculateWeightedAverage([
    { score: 10, weight: 0.3 },
    { score: 20, weight: 0.7 },
  ])
  assert.equal(result, 17)
})

test('calculateWeightedAverage redondea a dos decimales', () => {
  const result = gradeService.calculateWeightedAverage([
    { score: 13, weight: 1 / 3 },
    { score: 14, weight: 1 / 3 },
    { score: 15, weight: 1 / 3 },
  ])
  assert.equal(result, 14)
})
