import { useMemo } from 'react'
import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { beamMatrix, boxMatrix } from './band'
import { FloodRig, LampBank } from './Floodlights'
import { Members } from './Members'

/** round steel poles, each on a concrete block; `foot` is how high the ground is there */
export interface PoleMast { x: number; z: number; foot: number; block?: number }
/** `bottom`: the only columns of the lowest row that carry a lamp */
export interface PoleHead { cols: number; rows: number; dx: number; dy: number; tilt: number; bottom?: number[] }
interface Props { masts: PoleMast[]; height: number; head: PoleHead }

// a pole narrowing upwards, one unit high from its foot
const POLE = new CylinderGeometry(0.34, 0.62, 1, 20).translate(0, 0.5, 0)

function build({ masts, height, head: rack }: Props) {
  const poles: Matrix4[] = [], blocks: Matrix4[] = [], steel: Matrix4[] = [], housings: Matrix4[] = [], lamps: Matrix4[] = []
  for (const { x, z, foot, block = 2.6 } of masts) {
    const base = new Matrix4().makeRotationY(Math.atan2(-x, -z)).setPosition(x, 0, z)
    const at = (px: number, py: number, pz: number) => new Vector3(px, py, pz).applyMatrix4(base)
    const box = (...m: Parameters<typeof boxMatrix>) => base.clone().multiply(boxMatrix(...m))
    blocks.push(box(0, foot / 2 + 0.3, 0, 0, block, foot + 0.6, block))
    poles.push(base.clone().multiply(new Matrix4().makeScale(1, height - foot - 1.6, 1).setPosition(0, foot + 0.6, 0)))
    // the ladder with its cage up the back of the pole
    for (const side of [-0.24, 0.24]) steel.push(beamMatrix(at(side, foot + 2.5, -0.95), at(side, height - 2, -0.62), 0.05))
    for (let y = foot + 2.7; y < height - 2; y += 0.6) steel.push(box(0, y, -0.95 + 0.33 * (y - foot) / height, 0, 0.48, 0.035, 0.035))
    const head = base.clone().multiply(new Matrix4().makeTranslation(0, height, 0.3)).multiply(new Matrix4().makeRotationX(rack.tilt))
    const [w, h] = [rack.cols * rack.dx, rack.rows * rack.dy]
    steel.push(box(0, height - h / 2 - 0.5, 0, 0, w + 0.6, 0.12, 1.5))
    for (const px of [-w / 2, -w / 6, w / 6, w / 2]) steel.push(head.clone().multiply(boxMatrix(px, 0, -0.3, 0, 0.09, h + 0.3, 0.09)))
    for (let r = 0; r < rack.rows; r++) {
      const y = (r - (rack.rows - 1) / 2) * rack.dy
      steel.push(head.clone().multiply(boxMatrix(0, y, -0.22, 0, w + 0.2, 0.08, 0.08)))
      for (let c = 0; c < rack.cols; c++) {
        if (r === 0 && rack.bottom && !rack.bottom.includes(c)) continue
        const px = (c - (rack.cols - 1) / 2) * rack.dx
        housings.push(head.clone().multiply(boxMatrix(px, y, 0, 0, 0.56, 0.5, 0.34)))
        lamps.push(head.clone().multiply(boxMatrix(px, y, 0.19, 0, 0.48, 0.42, 0.04)))
      }
    }
  }
  return { poles, blocks, steel, housings, lamps }
}

export function PoleMasts({ masts, height, head }: Props) {
  const g = useMemo(() => build({ masts, height, head }), [masts, height, head])
  return <>
    <Members matrices={g.poles} geometry={POLE} castShadow><meshStandardMaterial color="#aab2b8" emissive="#1c2026" roughness={0.62} metalness={0.25} /></Members>
    <Members matrices={g.blocks} receiveShadow><meshStandardMaterial color="#c9ccc8" roughness={0.95} /></Members>
    <Members matrices={g.steel}><meshStandardMaterial color="#8d969d" emissive="#171b20" roughness={0.7} /></Members>
    <Members matrices={g.housings}><meshStandardMaterial color="#5b626b" roughness={0.7} /></Members>
    <LampBank matrices={g.lamps} mast />
    <FloodRig positions={masts.map(({ x, z }) => [x, height, z])} />
  </>
}
