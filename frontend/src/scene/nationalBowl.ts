import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { SLOTS, nextSlot, pathPoint, rowDepth, rowHeight, tierBack, tierTop, vomitoryBehind, vomitoryRow, VOMITORY } from '../stadium/geometry'
import { stadium } from '../store'
import { band, beamMatrix, segPaths, whole } from './band'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

/** the main stand canopy: a thin concrete shell of vaults running front to back between curved ribs */
export const SHELL = { width: 94.2, centre: -1, bays: 23 }
const BAY = SHELL.width / SHELL.bays
export const ribX = (i: number) => SHELL.centre - SHELL.width / 2 + i * BAY

const depthAt = (t: number) => stadium.roof.inner + (stadium.roof.outer - stadium.roof.inner) * t
// the shell leaves the rear wall low and rises to its thin front lip
export const ribY = (t: number) => 18.8 + 3.3 * (1 - t ** 2.2)
const vaultY = (t: number, u: number) => ribY(t) + (0.22 + 1.2 * t) * Math.sin(Math.PI * u) ** 0.7
// ridged over every rib, thickening towards the rear wall
const crownY = (t: number, u: number) => ribY(t) + 0.55 + 1.6 * t + 0.14 * Math.cos(Math.PI * u) ** 8

export function canopyShell(): { under: BufferGeometry, top: BufferGeometry } {
  const across = 8
  const back = 12
  const quad = (into: number[], a: number[], b: number[], c: number[], d: number[]) => into.push(...a, ...b, ...c, ...a, ...c, ...d)
  const under: number[] = []
  const top: number[] = []
  const at = (i: number, u: number, t: number, y: (t: number, u: number) => number) =>
    [ribX(i) + u * BAY, y(t, u), -stadium.shape.r0 - depthAt(t)]
  for (let i = 0; i < SHELL.bays; i++) {
    for (let a = 0; a < across; a++) {
      const [u0, u1] = [a / across, (a + 1) / across]
      for (let k = 0; k < back; k++) {
        const [t0, t1] = [k / back, (k + 1) / back]
        quad(under, at(i, u0, t0, vaultY), at(i, u1, t0, vaultY), at(i, u1, t1, vaultY), at(i, u0, t1, vaultY))
        quad(top, at(i, u0, t0, crownY), at(i, u0, t1, crownY), at(i, u1, t1, crownY), at(i, u1, t0, crownY))
      }
      for (const t of [0, 1]) quad(under, at(i, u0, t, vaultY), at(i, u1, t, vaultY), at(i, u1, t, crownY), at(i, u0, t, crownY))
    }
  }
  for (const [i, u] of [[0, 0], [SHELL.bays - 1, 1]]) {
    for (let k = 0; k < back; k++) {
      const [t0, t1] = [k / back, (k + 1) / back]
      quad(under, at(i, u, t0, vaultY), at(i, u, t1, vaultY), at(i, u, t1, crownY), at(i, u, t0, crownY))
    }
  }
  const geometry = (positions: number[]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(positions, 3))
    g.computeVertexNormals()
    return g
  }
  return { under: geometry(under), top: geometry(top) }
}

/** white railings climbing the aisle wherever two sectors meet, broken where an entrance box stands */
export function sectorFences() {
  const fences: Matrix4[] = []
  const open = stadium.blocks.filter((b) => b.tier === 0 && b.slot !== 'N')
  for (const b of open) {
    const [slot, s] = b.s1 > 0.9999 ? [nextSlot(stadium.shape, b.slot), 0] : [b.slot, b.s1]
    const next = open.find((o) => o.slot === slot && Math.abs(o.s0 - s) < 1e-6)
    if (!next || next.standId === b.standId) continue
    const t = b.profile
    const boxed = next.vomitory === true
    const at = (r: number, lift: number) => {
      const p = pathPoint(stadium.shape, slot, s, rowDepth(t, r + 1) - t.rowDepth / 4)
      return new Vector3(p.x, rowHeight(t, r) + t.rise / 2 + lift, p.z)
    }
    for (let r = 0; r < t.rows - 1; r++) {
      if (boxed && r >= vomitoryRow(t) - VOMITORY.flank - 2 && r <= vomitoryRow(t) + vomitoryBehind(t)) continue
      for (const lift of [0.3, 1.3]) fences.push(beamMatrix(at(r, lift), at(r + 1, lift), 0.06))
      for (let k = 0; k < 4; k++) {
        const foot = at(r, 0).lerp(at(r + 1, 0), k / 4)
        fences.push(beamMatrix(foot, foot.clone().setY(foot.y + 1.3), k ? 0.035 : 0.09))
      }
    }
  }
  return fences
}

const BAND = { tile: 24, height: 1.35 }

/** the blue band along the top wall of the open bowl; its plain back stands `behind` it */
export function topBand(behind = 0) {
  const { profile } = stadium.blocks.find((b) => b.tier === 0 && b.slot === 'S')!
  const paths = segPaths(stadium.shape, whole(SLOTS.filter((slot) => !['N', 'E', 'W'].includes(slot))), tierBack(profile) - 0.08 + behind)
  const y = tierTop(profile) + 0.3
  return band([{ paths, y }, { paths, y: y + BAND.height }])
}

export function topBandTexture(crest: HTMLImageElement | null) {
  const t = paint(2048, Math.round(2048 * BAND.height / BAND.tile), (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#1f55b4'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffffff'
    g.font = signFont(500, h * 0.8, false, 'round')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fillFit(g, 'СЕПТЕМВРИ СОФИЯ', w * 0.45, h * 0.54, w * 0.72)
    if (crest) g.drawImage(crest, w * 0.9, h * 0.08, h * 0.84 * crest.naturalWidth / crest.naturalHeight, h * 0.84)
  })
  t.repeat.set(1 / BAND.tile, 1 / BAND.height)
  return t
}
