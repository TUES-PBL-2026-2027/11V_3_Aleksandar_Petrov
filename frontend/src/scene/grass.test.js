import assert from 'node:assert/strict'
import { test } from 'vitest'
import { noise, noiseRows } from './grass.ts'

test('the noise of a row is the noise of its points', () => {
  const at = Array.from({ length: 50 }, (_, i) => i * 0.31 - 7)
  const row = noiseRows(at), out = new Float64Array(at.length)
  for (const z of [-3.2, -3.1, 0, 4.7]) {
    row(z, out)
    at.forEach((x, i) => assert.equal(out[i], noise(x, z)))
  }
})
