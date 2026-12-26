import { describe, expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { spartakVarna } from '../demo/spartakVarna'
import { ticha } from '../demo/ticha'
import { buildStadium } from '../stadium/build'
import { frameSector } from './cameraFraming'

describe('sector framing', () => {
  for (const [spec, standId] of [[ticha, 'B'], [spartakVarna, 'A']] as const) {
    for (const aspect of [390 / 844, 1440 / 900]) {
      it(`frames ${spec.id}/${standId} at ${aspect} without stretching it`, () => {
        const venue = buildStadium(spec)
        const blocks = venue.blocks.filter((block) => block.standId === standId)
        const { target, pos, fov } = frameSector(blocks, aspect, venue)
        const { x, z } = spec.dressing!.sectorCameraBounds!
        const inside = pos.x >= x[0] && pos.x <= x[1] && pos.z >= z[0] && pos.z <= z[1]
        // from outside it has to look down over the opposite stand
        expect(inside || pos.y > 60).toBe(true)
        expect(fov).toBeLessThanOrEqual(aspect < 1 ? 134 : 80)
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
