import { TUNNEL } from '../demo/druzhba'
import { block, C, type MainPiles, v, WEST_EDGE } from './druzhbaMainKit'

export function buildTunnel({ solid, plaster }: MainPiles) {
  const { x, height, rampWidth } = TUNNEL
  const [rear, front] = TUNNEL.z
  const half = rampWidth / 2
  const joint = WEST_EDGE.front + 0.28
  const archHalf = half - 0.03
  const archSpring = height * 0.46
  const floorAt = (z: number) => 0.055 + 1.05 * (front - z) / (front - rear)
  const crown = (angle: number, z: number) =>
    v(x + archHalf * Math.cos(angle), floorAt(z) + archSpring + (height - archSpring) * Math.sin(angle), z)
  const ribs = 8
  for (let i = 0; i < ribs; i++) {
    const a = rear + (joint - rear) * i / ribs
    const b = rear + (joint - rear) * (i + 1) / ribs
    for (let j = 0; j < 16; j++) {
      const t0 = Math.PI * j / 16
      const t1 = Math.PI * (j + 1) / 16
      solid.quad(crown(t0, a), crown(t1, a), crown(t1, b), crown(t0, b), i % 2 ? C.green : '#23533d')
      if (i === 0) solid.beam(crown(t0, a), crown(t1, a), 0.042, 0.042, C.steel)
      solid.beam(crown(t0, b), crown(t1, b), 0.042, 0.042, C.steel)
    }
    for (const sign of [-1, 1]) {
      const sx = x + sign * archHalf
      solid.quad(v(sx, floorAt(a), a), v(sx, floorAt(b), b),
        v(sx, floorAt(b) + archSpring, b), v(sx, floorAt(a) + archSpring, a), C.green)
    }
  }
  const deck = (sx: number, z: number) => v(sx, floorAt(z), z)
  const side = (sx: number, z: number) => v(sx, floorAt(z) + height - 0.28, z)
  const ridge = (z: number) => v(x, floorAt(z) + height, z)
  solid.quad(deck(x - half, front), deck(x + half, front), deck(x + half, rear), deck(x - half, rear), '#5a6356')
  block(solid, x - half + 0.04, x + half - 0.04, floorAt(rear), floorAt(rear) + height - 0.12, rear - 0.2, rear - 0.03, C.shadow)
  const panels = 5
  for (let i = 0; i <= panels; i++) {
    const z = joint + (front - joint) * i / panels
    for (const sign of [-1, 1]) {
      const sx = x + sign * half
      solid.beam(deck(sx, z), side(sx, z), 0.068, 0.068, C.white)
      solid.beam(side(sx, z), ridge(z), 0.068, 0.068, C.white)
      if (i === panels) continue
      const next = z + (front - joint) / panels
      const paint = (i + (sign > 0 ? 1 : 0)) % 2 ? C.paintGreen : C.yellow
      solid.quad(side(sx, z), ridge(z), ridge(next), side(sx, next), paint)
      solid.quad(v(sx, floorAt(z) + 0.13, z), v(sx, floorAt(next) + 0.13, next),
        side(sx, next), side(sx, z), paint)
    }
  }
  for (const sign of [-1, 1]) {
    const sx = x + sign * half
    solid.beam(side(sx, joint), side(sx, front), 0.062, 0.062, C.white)
    const outer = x + sign * (half + 0.44)
    plaster.quad(v(outer, 0, front), v(outer, 0, joint),
      v(outer, floorAt(joint) + 0.12, joint), v(outer, floorAt(front) + 0.12, front), C.cream)
    plaster.quad(v(sx, floorAt(front) + 0.12, front), v(outer, floorAt(front) + 0.12, front),
      v(outer, floorAt(joint) + 0.12, joint), v(sx, floorAt(joint) + 0.12, joint), C.white)
  }
  solid.beam(ridge(joint), ridge(front), 0.068, 0.068, C.white)
}
