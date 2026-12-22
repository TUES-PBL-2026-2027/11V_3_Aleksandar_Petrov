import { CylinderGeometry, Matrix4, PlaneGeometry, Vector3 } from 'three'
import { beamMatrix } from './band'

export type Point = [x: number, y: number, z: number]

/** local +z faces the pitch centre, +x is to the right of someone looking at it from there */
export const facing = (x: number, z: number) => new Matrix4().makeRotationY(Math.atan2(-x, -z)).setPosition(x, 0, z)
export const WORLD = new Matrix4()

/** one bucket per material and shape, so everything on the grounds shares its draw calls */
export function makeKit() {
  const bucket = () => [] as Matrix4[]
  return {
    galv: bucket(), rails: bucket(), mast: bucket(), concrete: bucket(), chamfer: bucket(), white: bucket(),
    dark: bucket(), steel: bucket(), grate: bucket(), housing: bucket(), lens: bucket(), glass: bucket(),
  }
}
export type Kit = ReturnType<typeof makeKit>

/** a unit shape of the given size at (x, y, z) of a frame, tipped by rx about its own x axis */
export const box = (frame: Matrix4, [x, y, z]: Point, [sx, sy, sz]: Point, rx = 0, ry = 0) =>
  frame.clone()
    .multiply(new Matrix4().makeTranslation(x, y, z))
    .multiply(new Matrix4().makeRotationY(ry))
    .multiply(new Matrix4().makeRotationX(rx))
    .scale(new Vector3(sx, sy, sz))

export const beam = (frame: Matrix4, a: Point, b: Point, width: number, height = width) =>
  frame.clone().multiply(beamMatrix(new Vector3(...a), new Vector3(...b), width, height))

/** a flat disc lying level, for the tube geometry */
export const disc = (frame: Matrix4, at: Point, diameter: number, thick: number) => box(frame, at, [diameter, diameter, thick], Math.PI / 2)

/** a picture facing +z of the frame; `uv` is [u0, v0, u1, v1] of the texture, v up */
export function quad(frame: Matrix4, [x, y, z]: Point, w: number, h: number, [u0, v0, u1, v1] = [0, 0, 1, 1], ry = 0) {
  const g = new PlaneGeometry(w, h)
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
  return g.rotateY(ry).translate(x, y, z).applyMatrix4(frame)
}

/** unit shapes: a truncated pyramid on a 1 x 1 foot, and the mast's taper from 1 at the bottom to 0.45 at the top */
export const chamferGeometry = () => {
  const g = new CylinderGeometry(0.46, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).toNonIndexed()
  g.computeVertexNormals()
  return g
}
export const mastGeometry = () => new CylinderGeometry(0.225, 0.5, 1, 14)
