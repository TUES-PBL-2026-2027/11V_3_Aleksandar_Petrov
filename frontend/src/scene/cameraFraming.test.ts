import { describe, expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { spartakVarna } from '../demo/spartakVarna'
import { ticha } from '../demo/ticha'
import { buildStadium } from '../stadium/build'
import { frameSector } from './cameraFraming'

describe('sector framing', () => {
  for (const [spec, standId] of [[ticha, 'B'], [spartakVarna, 'A'], [spartakVarna, 'VIP']] as const) {
    for (const aspect of [390 / 844, 1440 / 900]) {
      it(`frames ${spec.id}/${standId} at ${aspect} inside the bowl`, () => {
        const venue = buildStadium(spec)
        const blocks = venue.blocks.filter((block) => block.standId === standId)
        const { target, pos, fov } = frameSector(blocks, aspect, venue)
        const { x, z } = spec.dressing!.sectorCameraBounds!
        expect(pos.x).toBeGreaterThanOrEqual(x[0])
        expect(pos.x).toBeLessThanOrEqual(x[1])
        expect(pos.z).toBeGreaterThanOrEqual(z[0])
        expect(pos.z).toBeLessThanOrEqual(z[1])
        const camera = new PerspectiveCamera(fov, aspect)
        camera.position.copy(pos)
        camera.lookAt(target)
        camera.updateMatrixWorld()
        for (const { seats } of blocks) {
          expect(seats.every((seat) => {
            const p = new Vector3(seat.x, seat.y, seat.z).project(camera)
            return Math.abs(p.x) < 1 && p.y < 0.71 && p.y > -0.73 && p.z < 1
          })).toBe(true)
        }
      })
    }
  }
})
