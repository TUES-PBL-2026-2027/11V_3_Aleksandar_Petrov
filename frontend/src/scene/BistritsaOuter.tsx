import { useEffect, useMemo } from 'react'
import { noRaycast } from './band'
import { paint } from './canvasTextures'
import { useGrain } from './grain'

/** read from the satellite grid; the far edge of the small pitch is estimated from the drone photo */
const PITCH = { x: [-13.5, 38], z: [-92, -62.5] }
const PARKING = { x: [61.5, 101], z: [-52, 38] }
const GROUND = -0.55
const PX = 16

type Area = typeof PITCH
const size = ({ x, z }: Area) => [x[1] - x[0], z[1] - z[0]] as const

/** the striped artificial pitch behind the main stand */
const pitchTexture = () => paint(size(PITCH)[0] * PX, size(PITCH)[1] * PX, (g) => {
  const [w, h] = size(PITCH)
  g.scale(PX, PX)
  const stripes = 18
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? '#2c6b3a' : '#3f8a4b'
    g.fillRect(w * i / stripes, 0, w / stripes + 0.05, h)
  }
  g.strokeStyle = '#e6ebe4'
  g.lineWidth = 0.14
  g.strokeRect(1.5, 1.5, w - 3, h - 3)
  g.beginPath()
  g.moveTo(w / 2, 1.5)
  g.lineTo(w / 2, h - 1.5)
  g.moveTo(w / 2 + 3, h / 2)
  g.arc(w / 2, h / 2, 3, 0, Math.PI * 2)
  g.stroke()
  for (const x of [1.5, w - 7.5]) g.strokeRect(x, h / 2 - 6, 6, 12)
})

/** pale asphalt with the grass-paver bays of the car park, in plan metres */
const BAYS = [[62, -42, 4.5, 82], [73, -42, 17, 9], [73, -26, 14.5, 9], [73, -10, 9, 33]]
const parkingTexture = () => paint(size(PARKING)[0] * PX, size(PARKING)[1] * PX, (g) => {
  const [w, h] = size(PARKING)
  g.scale(PX, PX)
  g.fillStyle = '#8f8b84'
  g.fillRect(0, 0, w, h)
  g.translate(-PARKING.x[0], -PARKING.z[0])
  for (const [x, z, bw, bh] of BAYS) {
    g.fillStyle = '#5f645c'
    g.fillRect(x, z, bw, bh)
    g.fillStyle = '#c9c7c0'
    const across = bh > 20
    for (let t = 0; t <= (across ? bh : bw); t += 2.5) {
      if (across) g.fillRect(x, z + t, bw, 0.12)
      else g.fillRect(x + t, z, 0.12, bh)
    }
    if (!across) g.fillRect(x, z + bh / 2 - 0.06, bw, 0.12)
  }
})

/** the small training pitch behind the main stand and the car park behind the curve */
export function BistritsaOuter() {
  const grain = useGrain()
  const maps = useMemo(() => [pitchTexture(), parkingTexture()], [])
  useEffect(() => () => maps.forEach((t) => t.dispose()), [maps])
  return <>
    {[PITCH, PARKING].map((area, i) => (
      <mesh key={i} position={[(area.x[0] + area.x[1]) / 2, GROUND, (area.z[0] + area.z[1]) / 2]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
        <planeGeometry args={[...size(area)]} />
        <meshLambertMaterial map={maps[i]} emissive="#ffffff" emissiveMap={maps[i]} emissiveIntensity={0.16} {...grain(i ? 'asphalt' : 'grass')} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-8} />
      </mesh>
    ))}
  </>
}
