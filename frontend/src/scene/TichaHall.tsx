import { useEffect, useMemo } from 'react'
import { useGrain } from './grain'
import { noRaycast } from './band'
import { paint } from './canvasTextures'
import { signFont } from './signFont'
import { FOOT } from './tichaMainKit'
import { useCrest } from './useCrest'

/** the club's sports hall behind the open end: its long front faces the pitch */
const HALL = { x: -87, deep: 42, from: -19.5, to: 55.5, height: 14 }
const WIDTH = HALL.to - HALL.from
const MIDDLE = (HALL.from + HALL.to) / 2
/** the yard between the fence at -79 and the hall */
const YARD = { from: -79, y: -0.05 }
/** where the brown strip of panes starts and ends above the ground */
const STRIP = [5.6, 9.8]
const PX = 26

/** white sheets, the strip of brown panes and, on the front, the club's name and panel */
function wall(length: number, front: boolean, crest: HTMLImageElement | null) {
  return paint(length * PX, HALL.height * PX, (g) => {
    g.scale(PX, PX)
    g.fillStyle = '#dcd8ce'
    g.fillRect(0, 0, length, HALL.height)
    g.fillStyle = 'rgba(70,64,52,0.16)'
    for (let x = 0; x < length; x += 0.75) g.fillRect(x, 0, 0.06, HALL.height)
    const top = HALL.height - STRIP[1]
    g.fillStyle = '#6b5836'
    g.fillRect(0, top, length, STRIP[1] - STRIP[0])
    for (let i = 0; i < length / 1.5; i++) {
      g.fillStyle = `rgba(20,14,6,${(0.1 + 0.25 * ((i * 7) % 5) / 5).toFixed(2)})`
      g.fillRect(i * 1.5, top, 1.38, STRIP[1] - STRIP[0])
    }
    g.fillStyle = '#2f281a'
    for (let x = 0; x < length; x += 1.5) g.fillRect(x - 0.06, top, 0.12, STRIP[1] - STRIP[0])
    if (!front) return
    g.fillStyle = '#2d6f8c'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = signFont(800, 2.9, false, 'plain')
    g.fillText('ПФК • ЧЕРНО МОРЕ •', length * 0.42, 2.2)
    const [x, y, w, h] = [length * 0.3, HALL.height - 5, 27, 4.6]
    const sky = g.createLinearGradient(x, 0, x + w, 0)
    sky.addColorStop(0, '#1d7fae')
    sky.addColorStop(1, '#7fc6d8')
    g.fillStyle = sky
    g.fillRect(x, y, w, h)
    g.fillStyle = '#f2f5f4'
    g.font = signFont(800, 2.3, false, 'plain')
    g.fillText('ВАРНА 1913', x + w * 0.58, y + h / 2 + 0.1)
    if (crest) g.drawImage(crest, x + 1.6, y + 0.4, 3.8 * crest.width / crest.height, 3.8)
  })
}

export function TichaHall() {
  const grain = useGrain()
  const crest = useCrest()
  const front = useMemo(() => wall(WIDTH, true, crest), [crest])
  const side = useMemo(() => wall(HALL.deep, false, null), [])
  useEffect(() => () => front.dispose(), [front])
  useEffect(() => () => side.dispose(), [side])
  const y = FOOT + HALL.height / 2
  const back = HALL.x - HALL.deep
  const yard = YARD.from - HALL.x
  return <>
    <mesh position={[HALL.x, y, MIDDLE]} rotation-y={Math.PI / 2} raycast={noRaycast}>
      <planeGeometry args={[WIDTH, HALL.height]} />
      <meshStandardMaterial map={front} roughness={0.85} {...grain('plaster')} emissive="#ffffff" emissiveMap={front} emissiveIntensity={0.16} />
    </mesh>
    {([[HALL.x - HALL.deep / 2, HALL.to, 0, HALL.deep], [HALL.x - HALL.deep / 2, HALL.from, Math.PI, HALL.deep], [back, MIDDLE, -Math.PI / 2, WIDTH]] as const).map(([x, z, turn, length]) => (
      <mesh key={turn} position={[x, y, z]} rotation-y={turn} raycast={noRaycast}>
        <planeGeometry args={[length, HALL.height]} />
        <meshStandardMaterial map={side} roughness={0.85} {...grain('plaster')} emissive="#ffffff" emissiveMap={side} emissiveIntensity={0.14} />
      </mesh>
    ))}
    <mesh position={[HALL.x - HALL.deep / 2, FOOT + HALL.height - 0.4, MIDDLE]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
      <planeGeometry args={[HALL.deep, WIDTH]} />
      <meshStandardMaterial color="#8d8c88" roughness={0.85} {...grain('plaster')} emissive="#8d8c88" emissiveIntensity={0.1} />
    </mesh>
    <mesh position={[HALL.x + yard / 2, (YARD.y + FOOT) / 2, MIDDLE]} raycast={noRaycast}>
      <boxGeometry args={[yard, YARD.y - FOOT, WIDTH]} />
      <meshStandardMaterial color="#7a7e82" roughness={0.85} {...grain('plaster')} emissive="#7a7e82" emissiveIntensity={0.09} />
    </mesh>
  </>
}
