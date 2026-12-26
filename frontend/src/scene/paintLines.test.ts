import { BufferGeometry, Float32BufferAttribute } from 'three'
import { expect, it } from 'vitest'
import { centred, clearOfBend, stripe } from './paintLines'

it('puts a line on its centre and keeps the way back to every corner', () => {
  const line = stripe([0, 0], [10, 0], 0.06, 0.01)
  const thin = centred(line)
  const [at, side, was] = [thin.getAttribute('position'), thin.getAttribute('aSide'), line.getAttribute('position')]
  for (let i = 0; i < at.count; i++) {
    expect(at.getZ(i)).toBeCloseTo(0)
    expect(Math.abs(side.getY(i))).toBeCloseTo(0.03)
    expect(at.getX(i) + side.getX(i)).toBeCloseTo(was.getX(i))
    expect(at.getZ(i) + side.getY(i)).toBeCloseTo(was.getZ(i))
  }
})

it('leaves painted areas alone', () => {
  const wide = centred(stripe([0, 0], [10, 0], 3, 0.01))
  const triangle = centred(new BufferGeometry().setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0.1, 0, 0, 0, 0, 5], 3)))
  for (const g of [wide, triangle]) expect(Array.from(g.getAttribute('aSide').array).every((v) => v === 0)).toBe(true)
})

it('starts a straight lane line where it leaves the outermost lane of the bend', () => {
  expect(clearOfBend(3, 5)).toBe(4)
  expect(clearOfBend(5, 5)).toBe(0)
})
