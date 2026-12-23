import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Matrix4, PlaneGeometry, Vector3 } from 'three'
import { beamMatrix, boxMatrix } from './band'

export type V = [x: number, y: number, z: number]

/** pieces per material name, merged into one draw call each */
export function clubBag() {
  const pieces: Record<string, BufferGeometry[]> = {}
  const add = (name: string, g: BufferGeometry) => { (pieces[name] ??= []).push(g) }
  const box = (name: string, [x, y, z]: V, sx: number, sy: number, sz: number, rotY = 0) =>
    add(name, new BoxGeometry().applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz)))
  const beam = (name: string, a: V, b: V, w: number, h = w) =>
    add(name, new BoxGeometry().applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), w, h)))
  /** corners anticlockwise seen from the front, uv from bottom left */
  const quad = (name: string, a: V, b: V, c: V, d: V, [u0, v0, u1, v1] = [0, 0, 1, 1]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
    g.setAttribute('uv', new Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2))
    g.computeVertexNormals()
    add(name, g)
  }
  /** an upright picture `w` by `h` centred at p, turned so that it faces rotY from +z */
  const card = (name: string, [x, y, z]: V, w: number, h: number, rotY: number, [u0, v0, u1, v1]: number[]) => {
    const g = new PlaneGeometry(w, h)
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
    add(name, g.applyMatrix4(new Matrix4().makeRotationY(rotY).setPosition(x, y, z)))
  }
  return { pieces, add, box, beam, quad, card }
}
export type ClubBag = ReturnType<typeof clubBag>
