import { useMemo } from 'react'
import { type BufferGeometry, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { COLORS } from '../colors'
import { SLOTS, pathPoint, rowDepth, rowHeight, slotLength, tierBack, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import { standLit, useCladding } from './architecture'
import { band, beamMatrix, boxMatrix, noRaycast, segPaths, whole } from './band'
import { panelTexture, ribTexture } from './canvasTextures'
import { ringGeometry } from './extrude'
import { DECK, FASCIA_DROP, STRIP, WALL, boxSlots, deckTop, deckUnderside, look, parapetTop, rear } from './layout'
import { IBEAM, Members } from './Members'
import { LampBank } from './Floodlights'

const ROOF_STEEL = { color: '#9aa3ad', emissive: '#202833', metalness: 0.35, roughness: 0.5, envMapIntensity: 0.6 }

const { roof, shape, blocks } = stadium
const { inner, outer, hInner, hOuter } = roof
const span = outer - inner
const postDepth = tierBack(rear) + 0.15
// the lamp rows hang behind the ribbon screen, so their top half shows above it
const LAMP_AT = 0.14
// rafter centre line under the deck, and the catwalk behind the lamp row with its floor level
const RAFTER = -0.48
const WALK = { at: 0.24, y: -1.9, width: 0.9, rail: 1.05 }
const DIVIDER = 2.5

/** tall glass screens up the aisle wherever one sector ends and the next begins */
function buildDividers() {
  // one terrace per boundary: the single deck of the neighbour, as the main stand's two decks stop short of it
  const ring = blocks.filter((b) => !boxSlots.includes(b.slot) || b.s0 === 0 || b.s1 === 1)
    .sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || a.s0 - b.s0)
  const panes: BufferGeometry[] = []
  const frame: Matrix4[] = []
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    if (a.standId === b.standId) return
    const [block, s] = boxSlots.includes(a.slot) ? [b, b.s0] : [a, a.s1]
    const t = block.profile
    const points = Array.from({ length: t.rows }, (_, r) => {
      const p = pathPoint(shape, block.slot, s, rowDepth(t, r))
      return new Vector3(p.x, rowHeight(t, r), p.z)
    })
    const path = points.map((p): [number, number, number] => [p.x, p.z, p.y])
    panes.push(band([{ paths: [path], y: 0.1 }, { paths: [path], y: DIVIDER }]))
    points.forEach((p, r) => {
      const up = new Vector3(0, DIVIDER, 0)
      if (r % 2 === 0 || r === t.rows - 1) frame.push(boxMatrix(p.x, p.y + DIVIDER / 2, p.z, 0, 0.1, DIVIDER, 0.1))
      if (r) frame.push(beamMatrix(points[r - 1].clone().add(up), p.clone().add(up), 0.06))
    })
  })
  return { panes: mergeGeometries(panes), frame }
}

function buildRoof() {
  const sheet = (d0: number, d1: number) => {
    const [a, b] = [d0, d1].map((d) => segPaths(shape, whole(SLOTS), d))
    return band([{ paths: a, y: deckTop(d0) }, { paths: b, y: deckTop(d1) }, { paths: b, y: deckTop(d1) - DECK }, { paths: a, y: deckTop(d0) - DECK }])
  }
  const [d0, d1] = [inner + STRIP, outer]
  const [a, b] = [d0, d1].map((d) => segPaths(shape, whole(SLOTS), d))
  const deck = band([{ paths: a, y: deckTop(d0) }, { paths: b, y: deckTop(d1) }, { paths: b, y: deckTop(d1) - DECK }])
  const underside = band([{ paths: b, y: deckTop(d1) - DECK }, { paths: a, y: deckTop(d0) - DECK }])
  const strip = sheet(inner, inner + STRIP)
  const fascia = ringGeometry(shape, [
    [inner + 0.35, hInner + 0.15], [inner - 0.12, hInner + 0.15],
    [inner - 0.12, hInner - FASCIA_DROP], [inner + 0.35, hInner - FASCIA_DROP],
  ], true)
  const steel: Matrix4[] = []
  const girders: Matrix4[] = []
  const tubes: Matrix4[] = []
  const ribs: Matrix4[] = []
  const housings: Matrix4[] = []
  const lamps: Matrix4[] = []

  const beam = (batch: Matrix4[], a: Vector3, b: Vector3, width: number, height = width) => batch.push(beamMatrix(a, b, width, height))

  for (const slot of SLOTS) {
    const bays = Math.round(slotLength(shape, slot, outer) / 11)
    const bayWidth = slotLength(shape, slot, inner) / bays
    const panels = Math.round(slotLength(shape, slot, outer) / bays)
    function point(bay: number, t: number, lift: number) {
      const { x, z } = pathPoint(shape, slot, bay / bays, inner + span * t)
      return new Vector3(x, hInner + (hOuter - hInner) * t + lift, z)
    }

    // a vertical gusset plate in a rafter's plane, `length` metres along it
    const plate = (i: number, t: number, y: number, length: number, height: number, thick = 0.1) =>
      beam(steel, point(i, t - length / 2 / span, y), point(i, t + length / 2 / span, y), thick, height)
    const flat = (p: Vector3, rotY: number, size: number, thick: number) => steel.push(boxMatrix(p.x, p.y, p.z, rotY, size, thick, size))
    const hanger = (i: number, t: number, y0: number, y1: number) => beam(tubes, point(i, t, y0), point(i, t, y1), 0.05)

    for (let i = 0; i < bays; i++) {
      for (let j = 1; j < panels; j++) {
        const s = i + j / panels
        beam(ribs, point(s, 0, 0.04), point(s, 1, 0.04), 0.085, 0.12)
      }

      // every member sits under the deck, behind the ribbon screen at the edge; only the deck's thin seams show from above
      const root = (postDepth - inner) / span
      const { nx, nz } = pathPoint(shape, slot, i / bays, inner + span * root)
      const heading = Math.atan2(nx, nz)
      const foot = point(i, root, 0)
      foot.y = tierTop(rear)
      const top = point(i, root, RAFTER - 0.2)
      beam(tubes, foot, top, 0.46)
      flat(new Vector3(foot.x, foot.y + 0.03, foot.z), heading, 0.9, 0.06)
      flat(new Vector3(top.x, top.y - 0.05, top.z), heading, 0.8, 0.08)
      flat(point(i, root, -4.6), heading, 0.8, 0.12)
      plate(i, root, RAFTER - 0.1, 1.8, 1.1, 0.12)
      beam(tubes, point(i, root, -4.6), point(i, 0.53, RAFTER - 0.1), 0.25)
      plate(i, 0.53, RAFTER, 1.2, 0.8)
      beam(girders, point(i, 0, RAFTER), point(i, 1, RAFTER), 0.3, 0.4)
      beam(steel, point(i, 0, 0.14), point(i, 1, 0.14), 0.26)
      beam(girders, point(i, root, RAFTER), point(i + 1, root, RAFTER), 0.16, 0.3)
      for (let k = 0; k < 8; k++) {
        const node = (n: number) => point(i, root * n / 8, n % 2 ? 0.14 : RAFTER)
        beam(tubes, node(k), node(k + 1), 0.14)
        if (k % 2 && k > 1) plate(i, root * (k + 1) / 8, RAFTER, 0.7, 0.55)
      }

      // purlins span between the rafters
      for (let j = 0; j <= 5; j++) {
        beam(girders, point(i, j / 5, -0.45), point(i + 1, j / 5, -0.45), 0.15, 0.26)
      }
      // crossed bracing between the rafters of every second bay, from purlin to purlin
      if (i % 2) {
        for (let j = 1; (j + 1) / 5 <= root; j++) {
          beam(tubes, point(i, j / 5, -0.45), point(i + 1, (j + 1) / 5, -0.45), 0.09)
          beam(tubes, point(i + 1, j / 5, -0.45), point(i, (j + 1) / 5, -0.45), 0.09)
        }
      }
      // cable trays hang along the ring under the purlins
      for (const [t, y] of [[root * 0.5, -1.05], [root * 0.74, -0.95]]) {
        beam(ribs, point(i, t, y), point(i + 1, t, y), 0.42, 0.07)
        hanger(i, t, -0.5, y)
      }
      // loudspeaker cluster hung mid-bay, tilted towards the pitch
      const { nx: sx, nz: sz } = pathPoint(shape, slot, (i + 0.5) / bays, inner)
      if (i % 2) {
        const speaker = new Matrix4().makeRotationY(Math.atan2(-sx, -sz)).multiply(new Matrix4().makeRotationX(0.5))
          .setPosition(point(i + 0.5, root * 0.86, -1.9)).scale(new Vector3(0.55, 0.75, 0.6))
        housings.push(speaker)
        hanger(i + 0.5, root * 0.86, -0.5, -1.6)
      }
      // maintenance catwalk behind the lamp row: grating, two rails, posts every half bay, hung from the purlins
      const side = WALK.width / 2 / span
      const walk = (a: number, c: number, y: number, width: number) => beam(steel, point(a, WALK.at, y), point(c, WALK.at, y), width, 0.05)
      walk(i, i + 1, WALK.y, WALK.width)
      for (const lateral of [-side, side]) {
        const t = WALK.at + lateral
        beam(tubes, point(i, t, WALK.y + WALK.rail), point(i + 1, t, WALK.y + WALK.rail), 0.05)
        beam(tubes, point(i, t, WALK.y + WALK.rail / 2), point(i + 1, t, WALK.y + WALK.rail / 2), 0.04)
        for (const at of [i, i + 0.5]) beam(tubes, point(at, t, WALK.y), point(at, t, WALK.y + WALK.rail), 0.05)
        hanger(i, t, -0.5, WALK.y)
      }

      // the local z axis faces inwards, pitched down towards the grass
      const fixture = new Matrix4().makeRotationY(Math.atan2(-sx, -sz))
        .multiply(new Matrix4().makeRotationX(0.55))
        .setPosition(point(i + 0.5, LAMP_AT, -0.75))
      const columns = Math.floor(bayWidth * 0.66 / 0.8)
      housings.push(fixture.clone().scale(new Vector3(columns * 0.8, 1.22, 0.64)))
      for (let col = 0; col < columns; col++) {
        for (const y of [-0.26, 0.26]) {
          const x = (col - (columns - 1) / 2) * 0.8
          lamps.push(fixture.clone().multiply(new Matrix4().makeTranslation(x, y, 0.35))
            .scale(new Vector3(0.68, 0.43, 0.09)))
        }
      }
    }
  }
  const { face, thick, plinth } = WALL
  const head = deckUnderside(face + thick) + 0.05
  const wall = ringGeometry(shape, [
    [face, tierTop(rear)], [face, parapetTop + plinth], [face + thick, parapetTop + plinth], [face + thick, tierTop(rear)],
  ], true)
  const cladding = ringGeometry(shape, [
    [face + 0.12, parapetTop + plinth], [face + 0.12, head], [face + thick, head], [face + thick, parapetTop + plinth],
  ], true)
  const ledge = ringGeometry(shape, [
    [face - 0.08, parapetTop + plinth - 0.02], [face - 0.08, parapetTop + plinth + 0.14],
    [face + 0.14, parapetTop + plinth + 0.14], [face + 0.14, parapetTop + plinth - 0.02],
  ], true)
  const mullions: Matrix4[] = []
  for (const slot of SLOTS) {
    const count = Math.round(slotLength(shape, slot, face) / 2.2)
    for (let i = 0; i < count; i++) {
      const { x, z, nx, nz } = pathPoint(shape, slot, (i + 0.5) / count, face + 0.08)
      const y0 = parapetTop + plinth + 0.14
      const y1 = deckUnderside(face)
      mullions.push(boxMatrix(x, (y0 + y1) / 2, z, Math.atan2(nx, nz), 0.09, y1 - y0, 0.09))
    }
  }
  for (const g of [underside, wall, cladding]) standLit(g)
  // the v of the two ring walls where their pitch face ends under the roof
  const eaves = { wall: parapetTop + plinth - tierTop(rear), cladding: head - parapetTop - plinth }
  return { deck, underside, strip, fascia, steel, girders, tubes, ribs, housings, lamps, wall, cladding, ledge, mullions, eaves }
}

export function Roof() {
  const clad = useCladding()
  const ribTex = useMemo(ribTexture, [])
  const panelTex = useMemo(panelTexture, [])
  const dividers = useMemo(buildDividers, [])
  const { deck, underside, strip, fascia, steel, girders, tubes, ribs, housings, lamps, wall, cladding, ledge, mullions, eaves } = useMemo(buildRoof, [])
  return (
    <group>
      <mesh geometry={deck} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial map={ribTex} color={COLORS.roof} roughness={0.62} metalness={0.25} envMapIntensity={0.5} side={2} {...clad({ bay: [5.5, 6], dark: [0] })} />
      </mesh>
      <mesh geometry={underside} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial map={ribTex} color={COLORS.underside} roughness={0.62} metalness={0.25} envMapIntensity={0.5} side={2} vertexColors {...clad({ bay: [5.5, 4.5], rib: 1.1, dark: [0] })} />
      </mesh>
      <mesh geometry={strip} castShadow raycast={noRaycast}>
        <meshStandardMaterial map={panelTex} color="#c3ccd6" emissive="#7d8a98" emissiveMap={panelTex} emissiveIntensity={0.16} roughness={0.35} metalness={0.1} side={2} />
      </mesh>
      <mesh geometry={fascia} raycast={noRaycast}>
        <meshStandardMaterial color="#a6b3be" roughness={0.42} metalness={0.35} side={2} {...clad({ bay: [3.4, 40], edge: 0.52, dark: [1.9] })} />
      </mesh>
      <Members matrices={steel}>
        <meshStandardMaterial {...ROOF_STEEL} />
      </Members>
      <Members matrices={girders} geometry={IBEAM}>
        <meshStandardMaterial color="#8a939e" emissive="#1e252e" metalness={0.4} roughness={0.55} envMapIntensity={0.6} />
      </Members>
      <Members matrices={tubes} tube>
        <meshStandardMaterial {...ROOF_STEEL} />
      </Members>
      <Members matrices={ribs}>
        <meshStandardMaterial color="#626c78" metalness={0.4} roughness={0.6} envMapIntensity={0.6} />
      </Members>
      <Members matrices={housings}>
        <meshStandardMaterial color="#3b4551" roughness={0.6} metalness={0.3} />
      </Members>
      <mesh geometry={wall} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color={look.concrete} roughness={0.95} envMapIntensity={0.4} side={2} vertexColors {...clad({ bay: [3.2, 1.2], dark: [0, eaves.wall], scan: 0.6 })} />
      </mesh>
      <mesh geometry={cladding} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#3a414c" roughness={0.6} metalness={0.3} side={2} vertexColors {...clad({ bay: [2.2, 2.6], rib: 0.55, dark: [0, eaves.cladding] })} />
      </mesh>
      <mesh geometry={ledge} raycast={noRaycast}>
        <meshStandardMaterial color="#89939e" roughness={0.5} metalness={0.35} side={2} {...clad({ bay: [4.4, 40], edge: 0.18 })} />
      </mesh>
      <Members matrices={mullions}>
        <meshStandardMaterial color="#59626e" roughness={0.5} metalness={0.4} />
      </Members>
      <LampBank matrices={lamps} />
      <mesh geometry={dividers.panes} raycast={noRaycast}>
        <meshStandardMaterial color="#cfe4ea" roughness={0.08} metalness={0.2} transparent opacity={0.22} depthWrite={false} side={2} />
      </mesh>
      <Members matrices={dividers.frame}>
        <meshStandardMaterial color="#c3cad1" metalness={0.3} roughness={0.45} />
      </Members>
    </group>
  )
}
