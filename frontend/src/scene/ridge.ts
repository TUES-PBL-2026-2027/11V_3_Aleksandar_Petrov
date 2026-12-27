import { HORIZON_MAX_DEG, horizons } from '../demo/horizons'
import { currentVenue } from '../venues'

export const horizonBytes = (skyline: string) => Uint8Array.from(atob(skyline), (c) => c.charCodeAt(0))

function sampleRing(data: Uint8Array, u: number) {
  const n = data.length
  const f = (((u % 1) + 1) % 1) * n - 0.5
  const i0 = ((Math.floor(f) % n) + n) % n
  const t = f - Math.floor(f)
  return (data[i0] * (1 - t) + data[(i0 + 1) % n] * t) / 255 * HORIZON_MAX_DEG
}

/** elevation in radians of the drawn skyline ridge in world direction (x, z) for the current venue */
export function ridgeAngle(x: number, z: number) {
  const { near, far } = horizons[currentVenue!.horizon]
  const u = currentVenue!.bearing / 360 + Math.atan2(z, x) / (2 * Math.PI)
  return Math.max(sampleRing(horizonBytes(near), u), sampleRing(horizonBytes(far), u)) * Math.PI / 180
}
