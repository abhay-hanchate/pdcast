import { expect, test } from 'vitest'
import { restingPoint, tuningAt } from './tuning'

const spans = [{ top: 0, height: 2000 }, { top: 2000, height: 2000 }, { top: 4000, height: 1000 }]

test('rests on the first stop at the top of the page', () => {
  expect(tuningAt(0, 1000, spans)).toEqual({ a: 0, b: 1, mix: 0, pa: 0, pb: 0 })
})
test('the boundary follows the edge between sections', () => {
  expect(tuningAt(1500, 1000, spans)).toMatchObject({ a: 0, b: 1, mix: 0.5, pa: 1, pb: 0 })
})
test('crossing an edge is seamless', () => {
  expect(tuningAt(1999.999, 1000, spans).mix).toBeCloseTo(1, 4)
  expect(tuningAt(2000, 1000, spans)).toMatchObject({ a: 1, b: 2, mix: 0 })
})
test('the last stop has nowhere further to go', () => {
  expect(tuningAt(4000, 1000, spans)).toMatchObject({ a: 2, b: 2, mix: 0 })
})
test('resting points sit inside a fully formed stop', () => {
  const at = restingPoint(spans[1], 1000)
  expect(tuningAt(at, 1000, spans)).toMatchObject({ a: 1, mix: 0 })
})
